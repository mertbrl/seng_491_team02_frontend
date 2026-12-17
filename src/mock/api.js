// Stands in for the backend. To connect the screens, replace these four functions with fetch calls
// to GET /alerts, /incidents, /incidents/{id} and /explanations/{id}?lang= (SRS 3.1.4).
import { ALERTS, EXPLANATIONS, INCIDENTS } from "./sampleData.js";

const RANK = { critical: 0, high: 1, medium: 2, low: 3 };

export const getAlerts = async () => ALERTS;

export const getIncidents = async () =>
  INCIDENTS.map((i) => {
    const rows = ALERTS.filter((a) => a.incident_id === i.incident_id);
    const times = rows.map((a) => a.ts_utc).sort();
    return { ...i, event_count: rows.length, start_ts: times[0], end_ts: times.at(-1) };
  }).sort((a, b) => RANK[a.rule_severity] - RANK[b.rule_severity] || b.start_ts.localeCompare(a.start_ts));

export const getIncident = async (id) => (await getIncidents()).find((i) => i.incident_id === id) ?? null;

export const getExplanation = async (id, lang) => EXPLANATIONS[id]?.[lang] ?? { verification_status: "pending" };
