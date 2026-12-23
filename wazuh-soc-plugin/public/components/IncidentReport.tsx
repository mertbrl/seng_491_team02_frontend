import React, { useEffect, useState } from 'react';
import {
  EuiAccordion,
  EuiBadge,
  EuiButton,
  EuiButtonEmpty,
  EuiCallOut,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiPanel,
  EuiSpacer,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import type { EvidenceItem, Incident } from '../../common/types';
import type { IncidentsState } from '../hooks/useIncidents';
import {
  assessmentMeta,
  decisionMeta,
  formatDateTime,
  severityMismatch,
} from '../utils/formatters';

interface Props {
  incident: Incident;
  state: IncidentsState;
  compact?: boolean;
}

const LINK_LABEL: Record<string, string> = {
  member: 'Olayın alarmı',
  source_ip: 'Aynı kaynak IP',
  host_only: 'Yalnızca aynı makine',
};

const List: React.FC<{ title: string; items: string[]; empty?: string }> = ({
  title,
  items,
  empty,
}) => {
  if (!items?.length && !empty) {
    return null;
  }
  return (
    <EuiText size="s">
      <h4>{title}</h4>
      {items?.length ? (
        <ul>
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>{empty}</p>
      )}
    </EuiText>
  );
};

const EvidenceRow: React.FC<{ item: EvidenceItem }> = ({ item }) => (
  <EuiPanel paddingSize="s" hasBorder={true} hasShadow={false}>
    <EuiFlexGroup gutterSize="xs" alignItems="center" wrap={true} responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiText size="xs">
          <strong>{formatDateTime(item.timestamp)}</strong>
        </EuiText>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiBadge color="hollow">{item.source}</EuiBadge>
      </EuiFlexItem>
      {item.link && (
        <EuiFlexItem grow={false}>
          <EuiBadge color={item.link === 'host_only' ? 'warning' : 'hollow'}>
            {LINK_LABEL[item.link]}
          </EuiBadge>
        </EuiFlexItem>
      )}
      {!item.verified && (
        <EuiFlexItem grow={false}>
          <EuiBadge color="danger">Doğrulanamadı</EuiBadge>
        </EuiFlexItem>
      )}
    </EuiFlexGroup>
    <EuiSpacer size="xs" />
    <EuiText size="xs">
      <code style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{item.summary}</code>
    </EuiText>
    <EuiText size="xs" color="subdued">
      docId: {item.docId}
    </EuiText>
  </EuiPanel>
);

/** How often the same source did this here before: the first question in false alarm triage. */
const History: React.FC<{ incident: Incident }> = ({ incident }) => {
  const b = incident.baseline;
  if (!b) {
    return null;
  }
  return (
    <EuiText size="s">
      <h4>Geçmişle karşılaştırma</h4>
      <p>
        {b.historicalCount === 0 ? (
          <span>
            {incident.sourceIp}, son {b.lookbackDays} günde {incident.host} üzerinde hiç görülmedi.
          </span>
        ) : (
          <span>
            {incident.sourceIp}, son {b.lookbackDays} günde {incident.host} üzerinde{' '}
            <strong>{b.activeDays} ayrı günde</strong> görüldü ({b.historicalCount} kayıt).{' '}
            {b.newBehaviors.length === 0
              ? 'Bugünkü davranışların hepsi geçmişte de var.'
              : 'Geçmişte hiç olmayan davranışlar:'}
          </span>
        )}
      </p>
      {b.historicalCount > 0 && b.newBehaviors.length > 0 && (
        <p>
          {b.newBehaviors.map((n) => (
            <EuiBadge key={n} color="warning">
              {n}
            </EuiBadge>
          ))}
        </p>
      )}
    </EuiText>
  );
};

const Decision: React.FC<Props> = ({ incident, state, compact }) => {
  const [note, setNote] = useState('');
  useEffect(() => setNote(''), [incident.id]);
  const busy = state.submittingId === incident.id;

  if (incident.analystDecision !== 'pending') {
    const meta = decisionMeta(incident.analystDecision);
    return (
      <EuiPanel paddingSize="s" color="subdued" hasShadow={false}>
        <EuiFlexGroup gutterSize="s" alignItems="center" wrap={true} responsive={false}>
          <EuiFlexItem grow={false}>
            <EuiBadge color={meta.color}>{meta.label}</EuiBadge>
          </EuiFlexItem>
          <EuiFlexItem grow={true}>
            <EuiText size="s">{incident.analystNote || 'Not eklenmedi.'}</EuiText>
          </EuiFlexItem>
          <EuiFlexItem grow={false}>
            <EuiButtonEmpty
              size="s"
              isLoading={busy}
              onClick={() => void state.decide(incident.id, 'pending')}
            >
              Kararı geri al
            </EuiButtonEmpty>
          </EuiFlexItem>
        </EuiFlexGroup>
      </EuiPanel>
    );
  }
  return (
    <EuiPanel paddingSize="s" color="subdued" hasShadow={false}>
      <EuiFlexGroup gutterSize="s" alignItems="center" wrap={true} responsive={false}>
        <EuiFlexItem grow={true} style={{ minWidth: compact ? '100%' : '220px' }}>
          <EuiFieldText
            compressed={true}
            fullWidth={true}
            aria-label="Karar notu"
            placeholder="Karar notu (isteğe bağlı)"
            maxLength={1000}
            value={note}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNote(e.target.value)}
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton
            size="s"
            color="danger"
            isLoading={busy}
            onClick={() => void state.decide(incident.id, 'true_positive', note.trim())}
          >
            Saldırı (TP)
          </EuiButton>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton
            size="s"
            color="success"
            isLoading={busy}
            onClick={() => void state.decide(incident.id, 'false_positive', note.trim())}
          >
            Yanlış alarm (FP)
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
    </EuiPanel>
  );
};

/** Verdict, reasons for and against, history, evidence and the analyst's decision. */
export const IncidentReport: React.FC<Props> = ({ incident, state, compact = false }) => {
  const running = state.investigating.includes(incident.id);
  const result = state.results[incident.id];
  const investigated = incident.investigationMode === 'llm';
  const assessment = assessmentMeta(incident);
  const mismatch = severityMismatch(incident);

  return (
    <div>
      {incident.mergeConflictWarning && (
        <React.Fragment>
          <EuiCallOut title="Otomatik birleştirme durduruldu" color="danger" iconType="alert" size="s">
            <p>{incident.mergeConflictReason}</p>
          </EuiCallOut>
          <EuiSpacer size="s" />
        </React.Fragment>
      )}
      {incident.mixedClusterWarning && (
        <React.Fragment>
          <EuiCallOut
            title={`Karışık küme: ${incident.mixedClusterReason || 'farklı tipte alarmlar bir arada'}`}
            color="warning"
            iconType="alert"
            size="s"
          />
          <EuiSpacer size="s" />
        </React.Fragment>
      )}
      {investigated && incident.alertsSinceInvestigation > 0 && (
        <React.Fragment>
          <EuiCallOut
            title={`İncelemeden sonra ${incident.alertsSinceInvestigation} yeni alarm geldi; değerlendirme bunları içermiyor.`}
            color="warning"
            iconType="clock"
            size="s"
          />
          <EuiSpacer size="s" />
        </React.Fragment>
      )}

      <EuiCallOut
        title={
          investigated
            ? `${assessment.label} · modelin güveni %${Math.round(incident.confidence * 100)}`
            : assessment.label
        }
        color={
          assessment.color === 'hollow'
            ? 'primary'
            : (assessment.color as 'danger' | 'success' | 'warning')
        }
        iconType={investigated ? 'inspect' : 'iInCircle'}
      >
        <p>
          {investigated || incident.investigationMode === 'rules'
            ? incident.summary
            : 'Alarmlar gruplandı, ama loglar henüz araştırılmadı. Bu olay için bir değerlendirme yok.'}
        </p>
        {mismatch && (
          <p>
            <strong>{mismatch}</strong>
          </p>
        )}
      </EuiCallOut>
      <EuiSpacer size="s" />

      <EuiButton
        size="s"
        fill={!investigated}
        fullWidth={compact}
        iconType={investigated ? 'refresh' : 'inspect'}
        isLoading={running}
        onClick={() => void state.investigate(incident.id)}
      >
        {running ? 'AI inceliyor…' : investigated ? 'Yeniden incele' : 'AI ile incele'}
      </EuiButton>
      {running && (
        <EuiText size="xs" color="subdued">
          <p>Üç ajan logları araştırıyor. Genellikle 20-30 saniye sürer.</p>
        </EuiText>
      )}
      {result && !running && (
        <React.Fragment>
          <EuiSpacer size="s" />
          <EuiCallOut
            title={result.text}
            color={result.ok ? 'success' : 'danger'}
            iconType={result.ok ? 'check' : 'alert'}
            size="s"
          />
        </React.Fragment>
      )}

      {investigated && (
        <React.Fragment>
          <EuiSpacer size="m" />
          <EuiFlexGroup gutterSize="l" direction={compact ? 'column' : 'row'}>
            <EuiFlexItem>
              <List
                title="Saldırı olduğunu düşündüren"
                items={incident.attackIndicators}
                empty="Bulgu yok."
              />
            </EuiFlexItem>
            <EuiFlexItem>
              <List
                title="Zararsız olduğunu düşündüren"
                items={incident.benignIndicators}
                empty="Bulgu yok."
              />
            </EuiFlexItem>
          </EuiFlexGroup>
          <EuiSpacer size="m" />
          <History incident={incident} />
          <EuiSpacer size="m" />
          <EuiFlexGroup gutterSize="l" direction={compact ? 'column' : 'row'}>
            {incident.missingEvidence.length > 0 && (
              <EuiFlexItem>
                <List title="Loglarda olmayan bilgi" items={incident.missingEvidence} />
              </EuiFlexItem>
            )}
            {incident.nextSteps.length > 0 && (
              <EuiFlexItem>
                <List title="Önerilen adımlar" items={incident.nextSteps} />
              </EuiFlexItem>
            )}
          </EuiFlexGroup>
        </React.Fragment>
      )}

      <EuiSpacer size="m" />
      <EuiTitle size="xs">
        <h4>Analist kararı</h4>
      </EuiTitle>
      <EuiSpacer size="xs" />
      <Decision incident={incident} state={state} compact={compact} />

      {incident.evidence.length > 0 && (
        <React.Fragment>
          <EuiSpacer size="m" />
          <EuiTitle size="xs">
            <h4>
              Kanıtlar ({incident.evidence.filter((e) => e.verified).length}/
              {incident.evidence.length} Indexer&apos;da doğrulandı)
            </h4>
          </EuiTitle>
          <EuiSpacer size="xs" />
          {incident.evidence.map((ev) => (
            <React.Fragment key={ev.id}>
              <EvidenceRow item={ev} />
              <EuiSpacer size="xs" />
            </React.Fragment>
          ))}
        </React.Fragment>
      )}

      {incident.agentTrace.length > 0 && (
        <React.Fragment>
          <EuiSpacer size="s" />
          <EuiAccordion
            id={`trace-${compact ? 'panel' : 'page'}-${incident.id}`}
            buttonContent={`Ajanlar ne yaptı? (${incident.agentTrace.length} adım)`}
            paddingSize="s"
          >
            {incident.agentTrace.map((step, i) => (
              <EuiText size="xs" key={`${step.agent}-${i}`}>
                <p>
                  <strong>
                    {i + 1}. {step.role}
                  </strong>{' '}
                  · {(step.durationMs / 1000).toFixed(1)} sn · <code>{step.tool}</code>
                  <br />
                  {step.finding}
                </p>
              </EuiText>
            ))}
          </EuiAccordion>
        </React.Fragment>
      )}
    </div>
  );
};
