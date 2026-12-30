import type { SystemNotice } from "../../domain/status";

type ScenarioId =
  | "offline"
  | "maintenance"
  | "updating"
  | "incidentDocuments"
  | "degradedCashJournal"
  | "degradedApi"
  | "combined";

export type TestScenario = {
  id: ScenarioId;
  notices: SystemNotice[];
};

const SCENARIO_OFFLINE: SystemNotice = {
  id: "test.offline",
  kind: "offline",
  dismissible: false,
  action: "retry",
};

const SCENARIO_MAINTENANCE: SystemNotice = {
  id: "test.maintenance",
  kind: "maintenance",
  dismissible: false,
  action: "reload",
};

const SCENARIO_UPDATING: SystemNotice = {
  id: "test.updating",
  kind: "updating",
  dismissible: true,
  action: "reload",
};

const SCENARIO_INCIDENT_DOCUMENTS: SystemNotice = {
  id: "test.incident.documents",
  kind: "incident",
  service: "documents",
  dismissible: true,
  action: "retry",
};

const SCENARIO_DEGRADED_CASH_JOURNAL: SystemNotice = {
  id: "test.degraded.cashJournal",
  kind: "degraded",
  service: "cashJournal",
  dismissible: true,
};

const SCENARIO_DEGRADED_API: SystemNotice = {
  id: "test.degraded.api",
  kind: "degraded",
  service: "api",
  dismissible: true,
};

/** Scénarios exclusifs de la Dynamic Island (un seul état affiché à la fois). */
export const ISLAND_SCENARIOS: TestScenario[] = [
  { id: "offline", notices: [SCENARIO_OFFLINE] },
  { id: "maintenance", notices: [SCENARIO_MAINTENANCE] },
  { id: "updating", notices: [SCENARIO_UPDATING] },
];

/** Scénarios cumulables des alertes de service (pastille d'en-tête + popover + encart local). */
export const SERVICE_SCENARIOS: TestScenario[] = [
  { id: "incidentDocuments", notices: [SCENARIO_INCIDENT_DOCUMENTS] },
  { id: "degradedCashJournal", notices: [SCENARIO_DEGRADED_CASH_JOURNAL] },
  { id: "degradedApi", notices: [SCENARIO_DEGRADED_API] },
];

/** Scénario combinant les deux mécanismes : 1 état Dynamic Island + 2 alertes de service. */
export const COMBINED_SCENARIO: TestScenario = {
  id: "combined",
  notices: [SCENARIO_UPDATING, SCENARIO_INCIDENT_DOCUMENTS, SCENARIO_DEGRADED_API],
};
