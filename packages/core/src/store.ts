/*
 * Persistance des écrans (ADR 0003).
 *
 * `Store<T>` est le port : ce dont un écran a besoin pour lire, modifier et suivre une valeur, quelle que soit sa
 * source. La maquette l'implémente avec le navigateur (`createLocalStore`) ; pour brancher une vraie API, on remplace
 * l'adaptateur dans le dossier `infrastructure/` de l'écran, sans toucher au domaine ni aux composants.
 *
 * Pas de React ici : le hook `useStore` (@casier/ui/hooks/use-store) relie un Store à un composant.
 */

/** Valeur observable et modifiable. */
export interface Store<T> {
  /** Valeur courante. Renvoie toujours la même référence tant que la valeur n'a pas changé. */
  get(): T;
  /** Remplace la valeur (ou la calcule à partir de la précédente) et prévient les abonnés. */
  set(next: T | ((prev: T) => T)): void;
  /** Revient à la valeur de départ. */
  reset(): void;
  /** S'abonne aux changements ; renvoie la fonction de désabonnement. */
  subscribe(listener: () => void): () => void;
  /** Valeur rendue côté serveur et au premier rendu, avant toute lecture du navigateur. */
  readonly initial: T;
}

type Updater<T> = T | ((prev: T) => T);
const apply = <T>(next: Updater<T>, prev: T) => (typeof next === "function" ? (next as (p: T) => T)(prev) : next);

/** Store en mémoire (tests, valeurs non persistées). */
export function createMemoryStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  const set = (next: Updater<T>) => {
    value = apply(next, value);
    listeners.forEach((l) => l());
  };
  return {
    initial,
    get: () => value,
    set,
    reset: () => set(initial),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

type LocalStoreOptions<T> = {
  /** Clé localStorage (préfixe `casier.`). */
  key: string;
  /** Valeur côté serveur, et quand rien n'est enregistré (sauf si `seed` est fourni). */
  initial: T;
  /**
   * Valeur de départ créée au premier accès dans le navigateur, puis enregistrée tout de suite
   * (utile pour des données de démo aux dates relatives ou aux identifiants aléatoires, qui doivent rester stables).
   */
  seed?: () => T;
  /** Convertit ce qui est enregistré (JSON) en valeur : compléter avec des valeurs par défaut, trier, migrer… */
  parse?: (stored: unknown) => T;
  /** Suivre les modifications faites dans les autres onglets (événement `storage`). Oui par défaut. */
  crossTab?: boolean;
  /**
   * Format d'enregistrement, JSON par défaut. `TEXT` pour une chaîne enregistrée telle quelle (valeurs déjà écrites en
   * texte brut, comme `icons` plutôt que `"icons"`).
   */
  codec?: Codec<T>;
};

/** Conversion entre la valeur et le texte enregistré. `decode` peut lever une erreur si le texte est illisible. */
type Codec<T> = { encode: (value: T) => string; decode: (raw: string) => unknown };

const JSON_CODEC: Codec<unknown> = { encode: (v) => JSON.stringify(v), decode: (raw) => JSON.parse(raw) };

const storage = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

/**
 * Store enregistré dans le localStorage du navigateur (adaptateur de la maquette).
 * Les erreurs retombent silencieusement : stockage inaccessible → `initial` ; valeur illisible → nouvelle valeur de
 * départ (`seed`) s'il y en a une, sinon `initial` ; stockage plein → la valeur reste en mémoire.
 */
export function createLocalStore<T>({
  key,
  initial,
  seed,
  parse,
  crossTab = true,
  codec = JSON_CODEC as Codec<T>,
}: LocalStoreOptions<T>): Store<T> {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cached = initial;

  const notify = () => listeners.forEach((l) => l());

  const write = (value: T) => {
    const raw = codec.encode(value);
    cachedRaw = raw;
    cached = value;
    const s = storage();
    try {
      s?.setItem(key, raw);
    } catch {
      // Refusé (stockage plein…) : on garde la valeur en mémoire tant que ce qui est enregistré ne change pas.
      try {
        cachedRaw = s?.getItem(key) ?? null;
      } catch {}
    }
  };

  const get = (): T => {
    const s = storage();
    if (!s) return initial;
    let raw: string | null = null;
    try {
      raw = s.getItem(key);
    } catch {}
    if (raw === cachedRaw) return cached;
    if (raw === null) {
      cachedRaw = null;
      cached = initial;
      if (seed) write(seed());
      return cached;
    }
    cachedRaw = raw;
    try {
      const stored = codec.decode(raw);
      cached = parse ? parse(stored) : (stored as T);
    } catch {
      cached = initial;
      if (seed) write(seed());
    }
    return cached;
  };

  return {
    initial,
    get,
    set(next) {
      write(apply(next, get()));
      notify();
    },
    reset() {
      try {
        storage()?.removeItem(key);
      } catch {}
      cachedRaw = undefined;
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      if (crossTab && typeof window !== "undefined") window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        if (crossTab && typeof window !== "undefined") window.removeEventListener("storage", listener);
      };
    },
  };
}

type CookieStoreOptions<T> = {
  /** Nom du cookie (préfixe `casier-`, comme `casier-session`). */
  key: string;
  /** Valeur côté serveur, et quand le cookie est absent ou illisible. */
  initial: T;
  /** Durée de conservation : le navigateur supprime le cookie au-delà. */
  maxAgeDays: number;
  /** Convertit ce qui est enregistré (JSON) en valeur : compléter, migrer, refuser une ancienne version… */
  parse?: (stored: unknown) => T;
};

/** Valeur brute d'un cookie du document, ou `null` (absent, ou hors navigateur). */
function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const found = document.cookie.split("; ").find((c) => c.startsWith(prefix));
  if (found === undefined) return null;
  try {
    return decodeURIComponent(found.slice(prefix.length));
  } catch {
    return null;
  }
}

function writeCookie(name: string, raw: string | null, maxAgeDays: number) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie =
    raw === null
      ? `${name}=; path=/; max-age=0; samesite=lax${secure}`
      : `${name}=${encodeURIComponent(raw)}; path=/; max-age=${Math.round(maxAgeDays * 86400)}; samesite=lax${secure}`;
}

/**
 * Store enregistré dans un cookie (JSON), pour une valeur que le serveur doit aussi pouvoir lire (consentement aux
 * cookies, session…) ou qui doit expirer d'elle-même (`maxAgeDays`). Le reste va dans `createLocalStore` : un cookie
 * part avec chaque requête et sa taille est limitée (~4 Ko).
 * Autres onglets : suivis par l'API `cookieStore` quand le navigateur l'a, sinon au retour sur l'onglet.
 */
export function createCookieStore<T>({ key, initial, maxAgeDays, parse }: CookieStoreOptions<T>): Store<T> {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cached = initial;
  const notify = () => listeners.forEach((l) => l());

  const get = (): T => {
    const raw = readCookie(key);
    if (raw === cachedRaw) return cached;
    cachedRaw = raw;
    if (raw === null) return (cached = initial);
    try {
      const stored: unknown = JSON.parse(raw);
      cached = parse ? parse(stored) : (stored as T);
    } catch {
      cached = initial;
    }
    return cached;
  };

  /** Changements faits ailleurs (autre onglet) : `get` relit le cookie et ne change de valeur que s'il a changé. */
  type CookieChangeTarget = {
    addEventListener(t: "change", l: () => void): void;
    removeEventListener(t: "change", l: () => void): void;
  };
  const cookieStore = (): CookieChangeTarget | undefined =>
    typeof window === "undefined" ? undefined : (window as unknown as { cookieStore?: CookieChangeTarget }).cookieStore;

  return {
    initial,
    get,
    set(next) {
      writeCookie(key, JSON.stringify(apply(next, get())), maxAgeDays);
      notify();
    },
    reset() {
      writeCookie(key, null, maxAgeDays);
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      if (typeof window === "undefined") return () => listeners.delete(listener);
      const onVisible = () => document.visibilityState === "visible" && listener();
      cookieStore()?.addEventListener("change", listener);
      window.addEventListener("focus", listener);
      document.addEventListener("visibilitychange", onVisible);
      return () => {
        listeners.delete(listener);
        cookieStore()?.removeEventListener("change", listener);
        window.removeEventListener("focus", listener);
        document.removeEventListener("visibilitychange", onVisible);
      };
    },
  };
}

/**
 * Un store par clé (par compte, par entreprise…), créé au premier appel puis réutilisé. Le premier argument sert de
 * clé ; les suivants ne servent qu'à la création (ex. le nom du compte pour sa boîte de départ) :
 * `const mailboxOf = storeFamily((accountId: string, me: Person) => createLocalStore({ … }))`.
 */
export function storeFamily<A extends [key: string, ...rest: unknown[]], T>(
  make: (...args: A) => Store<T>,
): (...args: A) => Store<T> {
  const stores = new Map<string, Store<T>>();
  return (...args) => {
    let store = stores.get(args[0]);
    if (!store) stores.set(args[0], (store = make(...args)));
    return store;
  };
}
