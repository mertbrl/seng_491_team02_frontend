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
  /** Why the record belongs to the incident; host_only is the weakest link. */
  link?: 'member' | 'source_ip' | 'host_only' | null;
}

/** none: only grouped, rules: fixed rules, llm: agents ran, fallback: LLM unreachable */
export type InvestigationMode = 'none' | 'rules' | 'llm' | 'fallback';

export interface BaselineInfo {
  historicalCount: number;
  activeDays: number;
  lookbackDays: number;
  newBehaviors: string[];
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
  quickFacts?: string[];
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
  investigationMode: InvestigationMode;
  investigatedAt?: string | null;
  alertsSinceInvestigation: number;
  attackIndicators: string[];
  benignIndicators: string[];
  missingEvidence: string[];
  nextSteps: string[];
  baseline?: BaselineInfo | null;
  explanation?: string | null;
  /** investigatedAt of the investigation the explanation belongs to */
  explanationFor?: string | null;
  /** The two below are only part of the incident list. */
  pastDecisions?: PastDecisions | null;
  related?: RelatedIncident[];
}

/** Analyst decisions on earlier incidents with the same source and alert type. */
export interface PastDecisions {
  falsePositive: number;
  truePositive: number;
  lastNote?: string | null;
  incidentIds: string[];
}

export interface RelatedIncident {
  id: string;
  title: string;
  firstSeen: string;
  reason: string;
  strong: boolean;
}

export interface AutomationStatus {
  enabled: boolean;
  autoInvestigations: number;
  dailyLimit: number;
  limitReached: boolean;
  llmCalls: number;
  llmTokens: number;
  llmCostUsd: number;
  running: string[];
  lastError?: string | null;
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
  investigatedCount: number;
  comparedCount: number;
  agreedCount: number;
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
