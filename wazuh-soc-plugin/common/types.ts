export type Verdict =
  | 'likely_true_positive'
  | 'likely_false_positive'
  | 'needs_analyst';

export type Severity = 'critical' | 'high' | 'medium' | 'low';

export type CaseStatus =
  | 'active'
  | 'acknowledged'
  | 'completed'
  | 'false_positive';

export type AnalystDecision = 'true_positive' | 'false_positive' | 'pending';

export interface EvidenceItem {
  id: string;
  sourceIndex: string;
  docId: string;
  timestamp: string;
  source: 'Wazuh' | 'Suricata';
  summary: string;
  verified: boolean;
}

export interface AgentTraceStep {
  agent:
    | 'Investigation Coordinator'
    | 'Log Investigation Agent'
    | 'Evidence Verification Agent';
  role: string;
  tool: string;
  finding: string;
  durationMs: number;
  status: 'completed' | 'warning';
}

export interface Incident {
  id: string;
  title: string;
  summary: string;
  severity: Severity;
  verdict: Verdict;
  confidence: number;
  rawAlertCount: number;
  sources: string[];
  host: string;
  hosts?: string[];
  sourceIp: string;
  topAlertTypes?: string[];
  targetUser?: string;
  mitreTechniques: string[];
  firstSeen: string;
  lastSeen: string;
  groupingMethod: string;
  caseStatus: CaseStatus;
  anchorFindingId: string;
  caseSyncStatus?: 'synced' | 'pending_retry' | 'conflict_skipped';
  mixedClusterWarning?: boolean;
  mixedClusterReason?: string | null;
  mergedInto?: string | null;
  mergedFrom?: string[];
  mergeConflictWarning?: boolean;
  mergeConflictReason?: string | null;
  analystDecision: AnalystDecision;
  analystNote?: string;
  updatedAt: string;
  agentTrace: AgentTraceStep[];
  evidence: EvidenceItem[];
}

export interface IncidentsSummary {
  totalRawAlerts: number;
  totalIncidents: number;
  noiseReductionPct: number;
  verifiedEvidenceCount: number;
  totalEvidenceCount: number;
  truePositiveCount: number;
  falsePositiveCount: number;
  pendingCount: number;
}

export interface AlertItem {
  alertId: string;
  sourceIndex: string;
  timestamp: string;
  source: 'Wazuh' | 'Suricata';
  title: string;
  severity: Severity;
  host: string;
  sourceIp: string;
  destIp?: string | null;
  destPort?: number | null;
  user?: string | null;
  category: string;
  outcome?: string | null;
  mitreTechniques: string[];
  original: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  citedDocIds?: string[];
  mode?: string;
  timestamp?: string;
}
