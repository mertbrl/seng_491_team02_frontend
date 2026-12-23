import { useCallback, useEffect, useState } from 'react';
import type { CoreStart } from '../../../src/core/public';
import type {
  AnalystDecision,
  Incident,
  IncidentsSummary,
} from '../../common/types';
import { errorText } from '../utils/formatters';

const API = '/api/soc_investigations';
// Two at a time: faster than one by one, without running into LLM rate limits.
const PARALLEL_INVESTIGATIONS = 2;

export interface ActionResult {
  ok: boolean;
  text: string;
}

export function needsInvestigation(inc: Incident): boolean {
  return (
    inc.analystDecision === 'pending' &&
    (inc.investigationMode !== 'llm' || inc.alertsSinceInvestigation > 0)
  );
}

/** Incident list and every action on it, shared by the full page and the side panel. */
export function useIncidents(core: CoreStart) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [summary, setSummary] = useState<IncidentsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [grouping, setGrouping] = useState(false);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [investigating, setInvestigating] = useState<string[]>([]);
  const [results, setResults] = useState<Record<string, ActionResult>>({});
  const [batch, setBatch] = useState<{ done: number; total: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await core.http.get<{
        summary: IncidentsSummary;
        incidents: Incident[];
      }>(`${API}/incidents`);
      setIncidents(data.incidents || []);
      setSummary(data.summary || null);
      setError(null);
    } catch (err) {
      setError(`Olaylar alınamadı: ${errorText(err)}`);
    } finally {
      setLoading(false);
    }
  }, [core.http]);

  useEffect(() => {
    void load();
  }, [load]);

  const replace = (next: Incident) =>
    setIncidents((prev) => prev.map((i) => (i.id === next.id ? next : i)));

  const investigateOne = useCallback(
    async (id: string) => {
      setInvestigating((prev) => [...prev, id]);
      setResults(({ [id]: _old, ...rest }) => rest);
      let result: ActionResult;
      try {
        const res = await core.http.post<{
          incident: Incident;
          mode: string;
          reason?: string;
          verifiedEvidenceCount: number;
          rejectedHallucinatedDocIds: string[];
        }>(`${API}/incidents/${encodeURIComponent(id)}/investigate`);
        replace(res.incident);
        const rejected = res.rejectedHallucinatedDocIds?.length || 0;
        result =
          res.mode === 'fallback'
            ? {
                ok: false,
                text: `LLM'e ulaşılamadı, inceleme yapılamadı: ${res.reason || 'bilinmeyen hata'}`,
              }
            : {
                ok: true,
                text:
                  `İnceleme bitti: ${res.verifiedEvidenceCount} kanıt Indexer'da doğrulandı` +
                  (rejected ? `, ${rejected} geçersiz veya ilgisiz kanıt elendi.` : '.'),
              };
      } catch (err) {
        result = { ok: false, text: `İnceleme yapılamadı: ${errorText(err)}` };
      }
      setResults((prev) => ({ ...prev, [id]: result }));
      setInvestigating((prev) => prev.filter((x) => x !== id));
    },
    [core.http],
  );

  const investigate = useCallback(
    async (id: string) => {
      await investigateOne(id);
      await load();
    },
    [investigateOne, load],
  );

  const investigateAll = useCallback(async () => {
    const queue = incidents.filter(needsInvestigation).map((i) => i.id);
    if (queue.length === 0) {
      return;
    }
    setBatch({ done: 0, total: queue.length });
    const worker = async () => {
      for (let id = queue.shift(); id; id = queue.shift()) {
        await investigateOne(id);
        setBatch((b) => b && { ...b, done: b.done + 1 });
      }
    };
    await Promise.all(Array.from({ length: PARALLEL_INVESTIGATIONS }, worker));
    setBatch(null);
    await load();
  }, [incidents, investigateOne, load]);

  const decide = useCallback(
    async (id: string, decision: AnalystDecision, note?: string) => {
      setSubmittingId(id);
      try {
        const res = await core.http.post<{
          incident: Incident;
          summary: IncidentsSummary;
        }>(`${API}/incidents/${encodeURIComponent(id)}/feedback`, {
          body: JSON.stringify({ decision, ...(note ? { note } : {}) }),
        });
        replace(res.incident);
        setSummary(res.summary);
        setError(null);
      } catch (err) {
        setError(`Karar kaydedilemedi: ${errorText(err)}`);
      } finally {
        setSubmittingId(null);
      }
    },
    [core.http],
  );

  const group = useCallback(async () => {
    setGrouping(true);
    setNotice(null);
    try {
      const res = await core.http.post<{
        rawFindings: number;
        incidentCount: number;
        mergedCount?: number;
      }>(`${API}/grouping/run`);
      setNotice(
        `${res.rawFindings} alarm ${res.incidentCount} olayda toplandı` +
          (res.mergedCount ? `, ${res.mergedCount} eski olay birleştirildi.` : '.'),
      );
      await load();
    } catch (err) {
      setError(`Alarmlar gruplanamadı: ${errorText(err)}`);
    } finally {
      setGrouping(false);
    }
  }, [core.http, load]);

  return {
    incidents, summary, loading, error, notice, grouping, submittingId,
    investigating, results, batch, load, investigate, investigateAll, decide, group,
  };
}

export type IncidentsState = ReturnType<typeof useIncidents>;
