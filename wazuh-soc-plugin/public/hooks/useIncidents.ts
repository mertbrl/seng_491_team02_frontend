import { useCallback, useEffect, useState } from 'react';
import type { CoreStart } from '../../../src/core/public';
import type {
  AnalystDecision,
  AutomationStatus,
  Incident,
  IncidentsSummary,
} from '../../common/types';
import { errorText } from '../utils/formatters';

const API = '/api/soc_investigations';
const REFRESH_MS = 10000;

interface ListResponse {
  summary: IncidentsSummary;
  incidents: Incident[];
  automation: AutomationStatus;
}

/** Incident list and every action on it, shared by the full page and the side panel. */
export function useIncidents(core: CoreStart) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [summary, setSummary] = useState<IncidentsSummary | null>(null);
  const [automation, setAutomation] = useState<AutomationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Last failed action per incident; kept until the action is tried again. */
  const [failures, setFailures] = useState<Record<string, string>>({});
  /** "investigate:INC-1", "explain:INC-1", "decide:INC-1" */
  const [busy, setBusy] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      const data: ListResponse = await core.http.get(`${API}/incidents`);
      setIncidents(data.incidents || []);
      setSummary(data.summary);
      setAutomation(data.automation);
      setError(null);
    } catch (err) {
      setError(`Olaylar alınamadı: ${errorText(err)}`);
    } finally {
      setLoading(false);
    }
  }, [core.http]);

  // The backend works by itself, so the screen follows it. This never starts an LLM call.
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) {
        void load();
      }
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const act = useCallback(
    async (name: string, id: string, path: string, body?: object) => {
      const key = `${name}:${id}`;
      setBusy((prev) => [...prev, key]);
      setFailures(({ [id]: _old, ...rest }) => rest);
      try {
        const res: { mode?: string; reason?: string } = await core.http.post(
          `${API}/incidents/${encodeURIComponent(id)}/${path}`,
          body ? { body: JSON.stringify(body) } : undefined,
        );
        if (res.mode === 'fallback') {
          throw new Error(`LLM'e ulaşılamadı. ${res.reason || ''}`);
        }
      } catch (err) {
        setFailures((prev) => ({ ...prev, [id]: errorText(err) }));
      }
      await load();
      setBusy((prev) => prev.filter((k) => k !== key));
    },
    [core.http, load],
  );

  const investigate = useCallback((id: string) => act('investigate', id, 'investigate'), [act]);
  const explain = useCallback((id: string) => act('explain', id, 'explain'), [act]);
  const decide = useCallback(
    (id: string, decision: AnalystDecision, note?: string) =>
      act('decide', id, 'feedback', { decision, ...(note ? { note } : {}) }),
    [act],
  );

  const setAutomatic = useCallback(
    async (enabled: boolean) => {
      try {
        const next: AutomationStatus = await core.http.post(`${API}/automation`, {
          body: JSON.stringify({ enabled }),
        });
        setAutomation(next);
      } catch (err) {
        setError(`Ayar değiştirilemedi: ${errorText(err)}`);
      }
    },
    [core.http],
  );

  const isBusy = (name: string, id: string) =>
    busy.includes(`${name}:${id}`) ||
    (name === 'investigate' && Boolean(automation?.running.includes(id)));

  return {
    incidents, summary, automation, loading, error, failures,
    isBusy, load, investigate, explain, decide, setAutomatic,
  };
}

export type IncidentsState = ReturnType<typeof useIncidents>;
