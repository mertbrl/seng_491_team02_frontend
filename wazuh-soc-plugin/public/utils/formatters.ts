import {
  AnalystDecision,
  CaseStatus,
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
      return { label: 'Muhtemel TP', color: 'danger' };
    case 'likely_false_positive':
      return { label: 'Muhtemel FP', color: 'success' };
    default:
      return { label: 'Analist Gerekli', color: 'warning' };
  }
}

export function decisionMeta(decision: AnalystDecision): {
  label: string;
  color: string;
} {
  switch (decision) {
    case 'true_positive':
      return { label: 'Analist: TP Onaylandı', color: 'danger' };
    case 'false_positive':
      return { label: 'Analist: FP İşaretlendi', color: 'success' };
    default:
      return { label: 'Karar Bekliyor', color: 'hollow' };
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
