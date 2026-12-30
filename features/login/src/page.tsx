"use client";

import { ArrowLeft, ArrowRight, Check, TimerOff } from "lucide-react";
import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { type DemoAccount, findAccount, rolesOf } from "@casier/core/demo-accounts";
import type { EnvironmentId } from "@casier/core/environments";
import type { Role } from "@casier/core/roles";
import { isValidPassword } from "@casier/core/password";
import { SignInLoader } from "@casier/session-loader/ui/sign-in-loader";
import { Button } from "@casier/ui/components/button";
import { Input } from "@casier/ui/components/input";
import { Label } from "@casier/ui/components/label";
import { useTranslation } from "@casier/ui/hooks/use-i18n";
import { cn } from "@casier/ui/lib/utils";

import { CookieConsentLauncher } from "@casier/informations/ui/cookie-consent-launcher";

import { useLoadLoginOptions } from "./application/use-login-options";
import { isValidIdentifier, type LoginStep, loginSteps } from "./domain/login";
import type { LoginOptions, LoginRole } from "./domain/login-options";
import { BrandPanel, CasierLogo } from "./ui/brand-panel";
import { EnvironmentField } from "./ui/environment-field";
import { ForgotPassword } from "./ui/forgot-password";
import { IdentifierField } from "./ui/identifier-field";
import { RoleField } from "./ui/role-field";

export default function LoginPage() {
  const { t } = useTranslation(["login", "common"]);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [email, setEmail] = useState("");
  const [env, setEnv] = useState<EnvironmentId | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [password, setPassword] = useState("");
  /** Compte reconnu : l'écran de transition prend le relais (ouverture de session, préchargement, accueil). */
  const [entering, setEntering] = useState<DemoAccount | null>(null);
  const loading = entering !== null;
  const [identifierTouched, setIdentifierTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  // Identifiant ou mot de passe ne correspondant à aucun compte de démonstration (voir le README).
  const [authError, setAuthError] = useState(false);
  const [view, setView] = useState<"login" | "forgot">("login");
  const fieldRef = useRef<HTMLInputElement>(null);

  /* ---------- options de l'identifiant (API) : environnements et rôles ---------- */
  const loadOptions = useLoadLoginOptions();
  /** Options en cours de chargement, entre l'identifiant et l'étape suivante. */
  const [checking, setChecking] = useState(false);
  /** Rôles de la personne (plusieurs : étape « rôle », avant le mot de passe). */
  const [roles, setRoles] = useState<LoginRole[]>([]);
  /** Un seul environnement possible : choisi d'office, l'étape est sautée (et sa pastille n'est pas cliquable). */
  const [singleEnvironment, setSingleEnvironment] = useState(false);

  const STEPS = loginSteps(roles.length > 1);
  const current = STEPS[step]!;
  /** Étapes réellement montrées : l'environnement est sauté s'il n'y en a qu'un. */
  const shown = (s: LoginStep) => !(s === "environment" && singleEnvironment);
  const nextIndex = (from: number) => {
    let i = from + 1;
    while (i < STEPS.length - 1 && !shown(STEPS[i]!)) i++;
    return i;
  };
  const previousIndex = (from: number) => {
    let i = from - 1;
    while (i > 0 && !shown(STEPS[i]!)) i--;
    return i;
  };
  const indexOf = (s: LoginStep) => STEPS.indexOf(s);
  /** Étapes parcourues jusqu'à l'étape en cours (les étapes sautées n'y figurent pas). */
  const path = STEPS.slice(0, step + 1).filter((s, i) => i === step || shown(s));

  /** Arrivée après une session expirée (`/login?session=expiree`) : on l'explique en haut du formulaire. */
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    setExpired(new URLSearchParams(window.location.search).get("session") === "expiree");
  }, []);

  useEffect(() => {
    fieldRef.current?.focus();
  }, [step, view]);

  const openForgot = () => {
    setDirection(1);
    setView("forgot");
  };

  const backToLogin = () => {
    setDirection(-1);
    setView("login");
  };

  /** Fin du parcours « mot de passe oublié » : on repart d’un formulaire de connexion vierge. */
  const finishReset = () => {
    setEmail("");
    setEnv(null);
    setRole(null);
    setRoles([]);
    setSingleEnvironment(false);
    setPassword("");
    setIdentifierTouched(false);
    setPasswordTouched(false);
    setStep(0);
    backToLogin();
  };

  const goTo = (next: number) => {
    setDirection(next > step ? 1 : -1);
    setAuthError(false);
    setStep(next);
  };

  /**
   * Après l'identifiant : environnements et rôles de la personne (API). Un seul environnement : choisi d'office.
   * Plusieurs rôles : étape « rôle », celui de sa première entreprise présélectionné. En cas d'erreur, l'étape
   * environnement l'affiche avec « Réessayer ».
   */
  const afterIdentifier = async () => {
    setChecking(true);
    let options: LoginOptions | null = null;
    try {
      options = await loadOptions(email);
    } catch {
      options = null;
    } finally {
      setChecking(false);
    }
    const environments = options?.environments ?? [];
    const only = environments.length === 1 ? environments[0]!.id : null;
    setSingleEnvironment(only !== null);
    // Environnement choisi pour un autre identifiant : gardé seulement s'il est encore proposé.
    setEnv(only ?? (env && environments.some((e) => e.id === env) ? env : null));
    const nextRoles = options?.roles ?? [];
    setRoles(nextRoles);
    setRole(nextRoles.length > 1 ? (role && nextRoles.some((r) => r.id === role) ? role : nextRoles[0]!.id) : null);
    // Étape suivante, d'après les étapes de cette personne (pas encore recalculées dans ce rendu).
    const steps = loginSteps(nextRoles.length > 1);
    goTo(only ? steps.indexOf(steps.includes("role") ? "role" : "password") : steps.indexOf("environment"));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (current === "identifier") {
      if (!identifierValid) {
        setIdentifierTouched(true);
        fieldRef.current?.focus();
        return;
      }
      void afterIdentifier();
      return;
    }
    if (current !== "password") {
      goTo(nextIndex(step));
      return;
    }
    if (!passwordValid) {
      setPasswordTouched(true);
      fieldRef.current?.focus();
      return;
    }
    const account = findAccount(email, password);
    // Environnement ou rôle hors de ceux de la personne (requête trafiquée) : même refus qu'un mauvais mot de passe.
    const roleOk = !role || (account !== undefined && rolesOf(account).includes(role));
    if (!account || !env || !account.environments.includes(env) || !roleOk) {
      setAuthError(true);
      // Message volontairement vague : on ne dit pas si c'est l'identifiant ou le mot de passe qui est faux,
      // pour ne pas révéler quels comptes existent.
      toast.error(t("error.title"), { id: "login-error", description: t("error.description") });
      fieldRef.current?.focus();
      return;
    }
    setEntering(account);
  };

  const identifierValid = isValidIdentifier(email.trim());
  const showIdentifierError = identifierTouched && !identifierValid;

  const passwordValid = isValidPassword(password);
  const showPasswordError = passwordTouched && !passwordValid;

  const canContinue = {
    identifier: email.trim() !== "",
    environment: env !== null,
    role: role !== null,
    password: password !== "",
  }[current];

  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <BrandPanel />

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <CasierLogo className="mb-8 justify-center md:hidden" />

          {view === "login" ? (
            <div
              key="login"
              className={cn("animate-in fade-in-0 duration-300", direction < 0 && "slide-in-from-left-8")}
            >
              {expired && (
                <div
                  role="status"
                  className="animate-in fade-in-0 slide-in-from-top-2 mb-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm duration-500"
                >
                  <TimerOff className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <p>
                    <span className="font-medium">{t("expired.title")}</span>{" "}
                    <span className="text-muted-foreground">{t("expired.text")}</span>
                  </p>
                </div>
              )}

              {/* Étapes parcourues : une de plus à chaque avancée, la dernière retirée par « Précédent ». */}
              <ol
                className="mb-6 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2"
                aria-label={t("progress", { current: path.length, step: t(`stepper.${current}`) })}
              >
                {path.map((s, i) => {
                  const active = s === current;
                  return (
                    <li
                      key={s}
                      aria-current={active ? "step" : undefined}
                      className="animate-in fade-in-0 zoom-in-95 flex items-center gap-1.5 duration-300"
                    >
                      {i > 0 && <span aria-hidden className="bg-primary/40 h-px w-3" />}
                      <span
                        className={cn(
                          "flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors",
                          { "bg-primary text-primary-foreground": active, "bg-primary/10 text-primary": !active },
                        )}
                      >
                        {active ? (
                          <span className="tabular-nums">{i + 1}</span>
                        ) : (
                          <Check className="size-3" aria-hidden />
                        )}
                        {t(`stepper.${s}`)}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <div
                key={`title-${step}`}
                className="animate-in fade-in-0 slide-in-from-bottom-1 text-center duration-300"
              >
                <h2 className="text-2xl font-bold tracking-tight">{t(`steps.${current}.title`)}</h2>
                <p className="text-muted-foreground mt-1 text-sm">{t(`steps.${current}.subtitle`)}</p>
              </div>

              {step > 0 && (
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => goTo(0)}
                    className="bg-muted hover:bg-muted/70 animate-in fade-in-0 zoom-in-95 max-w-full truncate rounded-full px-3 py-1 text-xs transition-colors"
                    title={t("editIdentifier")}
                  >
                    {email}
                  </button>
                  {step > indexOf("environment") && env && (
                    <button
                      type="button"
                      onClick={() => goTo(indexOf("environment"))}
                      disabled={singleEnvironment}
                      className="bg-muted hover:bg-muted/70 animate-in fade-in-0 zoom-in-95 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors disabled:pointer-events-none"
                      title={t("changeEnvironment")}
                    >
                      {t(`common:environments.${env}`)}
                    </button>
                  )}
                  {current === "password" && role && (
                    <button
                      type="button"
                      onClick={() => goTo(indexOf("role"))}
                      className="bg-muted hover:bg-muted/70 animate-in fade-in-0 zoom-in-95 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors"
                      title={t("changeRole")}
                    >
                      {t(`common:roles.${role}`)}
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={onSubmit} className="mt-6 space-y-4">
                <div
                  key={step}
                  className={cn("animate-in fade-in-0 space-y-1.5 duration-300 ease-out", {
                    "slide-in-from-right-8": direction > 0,
                    "slide-in-from-left-8": direction <= 0,
                  })}
                >
                  {current === "identifier" && (
                    <IdentifierField
                      id="email"
                      inputRef={fieldRef}
                      value={email}
                      onChange={setEmail}
                      showError={showIdentifierError}
                      onBlur={() => email.trim() !== "" && setIdentifierTouched(true)}
                    />
                  )}

                  {current === "environment" && <EnvironmentField identifier={email} value={env} onChange={setEnv} />}

                  {current === "role" && role && <RoleField roles={roles} value={role} onChange={setRole} />}

                  {current === "password" && (
                    <>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password">{t("password.label")}</Label>
                        <button
                          type="button"
                          onClick={openForgot}
                          className="text-muted-foreground text-xs hover:text-foreground hover:underline"
                        >
                          {t("password.forgot")}
                        </button>
                      </div>
                      <Input
                        ref={fieldRef}
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        placeholder="••••••••"
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setAuthError(false);
                        }}
                        onBlur={() => password !== "" && setPasswordTouched(true)}
                        aria-invalid={showPasswordError || authError || undefined}
                        aria-describedby={showPasswordError || authError ? "password-error" : undefined}
                      />
                      {showPasswordError ? (
                        <p id="password-error" role="alert" className="text-destructive animate-in fade-in-0 text-xs">
                          {t("common:password.error")}
                        </p>
                      ) : (
                        authError && (
                          <p id="password-error" role="alert" className="text-destructive animate-in fade-in-0 text-xs">
                            {t("error.inline")}
                          </p>
                        )
                      )}
                    </>
                  )}
                </div>

                <div className="flex gap-2">
                  {step > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10"
                      // Étape environnement sautée (un seul) : on la saute aussi en revenant.
                      onClick={() => goTo(previousIndex(step))}
                      aria-label={t("previousStep")}
                    >
                      <ArrowLeft />
                    </Button>
                  )}
                  <Button type="submit" className="h-10 flex-1" disabled={!canContinue || loading || checking}>
                    {step < STEPS.length - 1 ? (
                      <>
                        {t("continue")}
                        <ArrowRight />
                      </>
                    ) : loading ? (
                      t("signingIn")
                    ) : (
                      t("signIn")
                    )}
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <ForgotPassword
              initialIdentifier={email.trim()}
              direction={direction}
              onBack={backToLogin}
              onDone={finishReset}
            />
          )}

          <p className="text-muted-foreground mt-6 text-center text-xs">{t("demo")}</p>
        </div>
      </div>
      {/* Choix des cookies, tant qu'aucun n'est enregistré. */}
      {!entering && <CookieConsentLauncher />}
      {entering && <SignInLoader account={entering} environment={env ?? "production"} role={role ?? undefined} />}
    </div>
  );
}
