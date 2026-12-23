import {
  AnalystDecision,
  CaseStatus,
  Incident,
  Severity,
  Verdict,
} from '../../common/types';

export function severityMeta(severity: Severity): {
  label: string;
  color: string;
} {
  switch (severity) {
    case 'critical':
      return { label: 'Kritik', color: 'danger' };
    case 'high':
      return { label: 'Yüksek', color: 'warning' };
    case 'medium':
      return { label: 'Orta', color: 'primary' };
    default:
      return { label: 'Düşük', color: 'hollow' };
  }
}

export function verdictMeta(verdict: Verdict): {
  label: string;
  color: string;
} {
  switch (verdict) {
    case 'likely_true_positive':
      return { label: 'Muhtemel saldırı', color: 'danger' };
    case 'likely_false_positive':
      return { label: 'Muhtemel yanlış alarm', color: 'success' };
    default:
      return { label: 'Analist kararı gerekli', color: 'warning' };
  }
}

/** What the investigation says, and whether there was one at all. */
export function assessmentMeta(inc: Incident): { label: string; color: string } {
  if (inc.investigationMode === 'none') {
    return { label: 'İncelenmedi', color: 'hollow' };
  }
  if (inc.investigationMode === 'fallback') {
    return { label: 'İnceleme yapılamadı', color: 'hollow' };
  }
  const meta = verdictMeta(inc.verdict);
  return inc.investigationMode === 'rules'
    ? { ...meta, label: `${meta.label} (sabit kural)` }
    : meta;
}

/** The case for reading the investigation instead of sorting by rule severity. */
export function severityMismatch(inc: Incident): string | null {
  if (inc.investigationMode !== 'llm') {
    return null;
  }
  const loud = inc.severity === 'high' || inc.severity === 'critical';
  const label = severityMeta(inc.severity).label.toLocaleLowerCase('tr-TR');
  if (loud && inc.verdict === 'likely_false_positive') {
    return `Kural şiddeti ${label}, ama inceleme bunun yanlış alarm olduğunu düşünüyor.`;
  }
  if (!loud && inc.verdict === 'likely_true_positive') {
    return `Kural şiddeti yalnızca ${label}, ama inceleme bunun saldırı olduğunu düşünüyor.`;
  }
  return null;
}

/** Message of an OSD http error, without the "Error: Bad Gateway" wrapper. */
export function errorText(err: unknown): string {
  const e = err as { body?: { message?: string }; message?: string };
  return e?.body?.message || e?.message || String(err);
}

export function decisionMeta(decision: AnalystDecision): {
  label: string;
  color: string;
} {
  switch (decision) {
    case 'true_positive':
      return { label: 'Karar: saldırı', color: 'danger' };
    case 'false_positive':
      return { label: 'Karar: yanlış alarm', color: 'success' };
    default:
      return { label: 'Karar bekliyor', color: 'hollow' };
  }
}

export function caseStatusLabel(status: CaseStatus): string {
  switch (status) {
    case 'active':
      return 'Aktif';
    case 'acknowledged':
      return 'İnceleniyor';
    case 'completed':
      return 'Tamamlandı';
    case 'false_positive':
      return 'Yanlış Pozitif';
    default:
      return status;
  }
}

export function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('tr-TR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}
