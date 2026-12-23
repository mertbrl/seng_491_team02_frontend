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
  copyToClipboard,
} from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import type { EvidenceItem, Incident } from '../../common/types';
import type { IncidentsState } from '../hooks/useIncidents';
import {
  assessmentMeta,
  decisionMeta,
  firstSentences,
  formatDateTime,
  severityMismatch,
} from '../utils/formatters';
import { findingsPath, handoffText } from '../utils/handoff';
import { AlertList } from './AlertList';
import { IncidentChatBox, renderReply } from './IncidentChatBox';

interface Props {
  core: CoreStart;
  incident: Incident;
  state: IncidentsState;
  compact?: boolean;
  onOpen: (id: string) => void;
}

const EVIDENCE_SHOWN = 3;

/** Closed by default; its content is only built, and only loads data, once opened. */
const Section: React.FC<{ id: string; title: string; children: () => React.ReactNode }> = ({
  id,
  title,
  children,
}) => {
  const [opened, setOpened] = useState(false);
  return (
    <React.Fragment>
      <EuiAccordion
        id={id}
        buttonContent={title}
        paddingSize="s"
        onToggle={(isOpen: boolean) => isOpen && setOpened(true)}
      >
        {opened && children()}
      </EuiAccordion>
      <EuiSpacer size="s" />
    </React.Fragment>
  );
};

const List: React.FC<{ title: string; items: string[] }> = ({ title, items }) =>
  items.length === 0 ? null : (
    <EuiText size="s">
      <h4>{title}</h4>
      <ul>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </EuiText>
  );

const EvidenceRow: React.FC<{ item: EvidenceItem }> = ({ item }) => (
  <EuiPanel paddingSize="s" hasBorder={true} hasShadow={false}>
    <EuiText size="xs" color="subdued">
      {formatDateTime(item.timestamp)} · {item.source}
      {item.link === 'host_only' && ' · yalnızca aynı makineden, bağ kesin değil'}{' '}
      {!item.verified && <EuiBadge color="danger">Doğrulanamadı</EuiBadge>}
    </EuiText>
    <EuiText size="xs">
      <code style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>{item.summary}</code>
    </EuiText>
  </EuiPanel>
);

const Evidence: React.FC<{ items: EvidenceItem[] }> = ({ items }) => {
  const [all, setAll] = useState(false);
  if (items.length === 0) {
    return null;
  }
  // Sorted by time: the latest records show how far the activity got.
  const shown = all ? items : items.slice(-EVIDENCE_SHOWN);
  return (
    <React.Fragment>
      <EuiTitle size="xs">
        <h3>Kanıtlar</h3>
      </EuiTitle>
      <EuiSpacer size="xs" />
      {shown.map((ev) => (
        <React.Fragment key={ev.id}>
          <EvidenceRow item={ev} />
          <EuiSpacer size="xs" />
        </React.Fragment>
      ))}
      {items.length > EVIDENCE_SHOWN && (
        <EuiButtonEmpty size="xs" onClick={() => setAll(!all)}>
          {all ? 'Daha az göster' : `Tüm kanıtları göster (${items.length})`}
        </EuiButtonEmpty>
      )}
      <EuiSpacer size="m" />
    </React.Fragment>
  );
};

/** How often the same source did this here before: the first question in false alarm triage. */
function historyText(incident: Incident): string | null {
  const b = incident.baseline;
  if (!b) {
    return null;
  }
  if (b.historicalCount === 0) {
    return `${incident.sourceIp}, son ${b.lookbackDays} günde ${incident.host} üzerinde hiç görülmedi.`;
  }
  const seen = `${incident.sourceIp}, son ${b.lookbackDays} günde ${incident.host} üzerinde ${b.activeDays} ayrı günde görüldü.`;
  return b.newBehaviors.length === 0
    ? `${seen} Bugünkü davranışların hepsi geçmişte de var.`
    : `${seen} Geçmişte olmayan davranışlar: ${b.newBehaviors.join(', ')}.`;
}

const Decision: React.FC<{ incident: Incident; state: IncidentsState }> = ({ incident, state }) => {
  const [note, setNote] = useState('');
  useEffect(() => setNote(''), [incident.id]);
  const busy = state.isBusy('decide', incident.id);

  if (incident.analystDecision !== 'pending') {
    const meta = decisionMeta(incident.analystDecision);
    return (
      <EuiText size="s">
        <EuiBadge color={meta.color}>{meta.label}</EuiBadge> {incident.analystNote}{' '}
        <EuiButtonEmpty
          size="xs"
          isLoading={busy}
          onClick={() => void state.decide(incident.id, 'pending')}
        >
          Kararı geri al
        </EuiButtonEmpty>
      </EuiText>
    );
  }
  return (
    <EuiFlexGroup gutterSize="s" alignItems="center" wrap={true} responsive={false}>
      <EuiFlexItem grow={true} style={{ minWidth: '200px' }}>
        <EuiFieldText
          compressed={true}
          fullWidth={true}
          aria-label="Karar notu"
          placeholder="Not (isteğe bağlı)"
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
          Saldırı
        </EuiButton>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiButton
          size="s"
          color="success"
          isLoading={busy}
          onClick={() => void state.decide(incident.id, 'false_positive', note.trim())}
        >
          Yanlış alarm
        </EuiButton>
      </EuiFlexItem>
    </EuiFlexGroup>
  );
};

const Shortcuts: React.FC<{ core: CoreStart; incident: Incident }> = ({ core, incident }) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [incident.id]);
  return (
    <EuiFlexGroup gutterSize="m" wrap={true} responsive={false}>
      <EuiFlexItem grow={false}>
        <EuiButtonEmpty
          size="xs"
          flush="both"
          iconType="popout"
          href={core.http.basePath.prepend(findingsPath(incident))}
          target="_blank"
        >
          Wazuh Findings&apos;te aç
        </EuiButtonEmpty>
      </EuiFlexItem>
      <EuiFlexItem grow={false}>
        <EuiButtonEmpty
          size="xs"
          flush="both"
          iconType={copied ? 'check' : 'copy'}
          onClick={() => setCopied(copyToClipboard(handoffText(incident)))}
        >
          {copied ? 'Kopyalandı' : 'Raporu kopyala'}
        </EuiButtonEmpty>
      </EuiFlexItem>
    </EuiFlexGroup>
  );
};

/** What happened, on what evidence, and the decision. Everything else opens on request. */
export const IncidentReport: React.FC<Props> = ({ core, incident, state, compact, onOpen }) => {
  const running = state.isBusy('investigate', incident.id);
  const explaining = state.isBusy('explain', incident.id);
  const failure = state.failures[incident.id];
  const investigated = incident.investigationMode === 'llm';
  const assessment = assessmentMeta(incident);
  const mismatch = severityMismatch(incident);
  const history = historyText(incident);
  const past = incident.pastDecisions;
  const related = incident.related || [];
  const explained = incident.explanation && incident.explanationFor === incident.investigatedAt;
  const key = `${compact ? 'panel' : 'page'}-${incident.id}`;
  const notes = [
    past &&
      `Bu kaynak ve alarm türü daha önce ${[
        past.falsePositive ? `${past.falsePositive} kez yanlış alarm` : '',
        past.truePositive ? `${past.truePositive} kez saldırı` : '',
      ]
        .filter(Boolean)
        .join(', ')} sayıldı.${past.lastNote ? ` Son not: "${past.lastNote}"` : ''}`,
    mismatch,
    investigated &&
      incident.alertsSinceInvestigation > 0 &&
      `İncelemeden sonra ${incident.alertsSinceInvestigation} yeni alarm geldi; değerlendirme bunları içermiyor.`,
    incident.mergeConflictWarning && incident.mergeConflictReason,
    incident.mixedClusterWarning &&
      `Bu olayda farklı türde alarmlar bir arada: ${incident.mixedClusterReason || ''}`,
  ].filter(Boolean) as string[];

  return (
    <div>
      {(incident.quickFacts || []).length > 0 && (
        <EuiText size="s">
          <p>{incident.quickFacts!.join(' · ')}</p>
        </EuiText>
      )}
      <EuiSpacer size="xs" />
      <Shortcuts core={core} incident={incident} />
      <EuiSpacer size="s" />
      <EuiCallOut
        title={
          running
            ? 'AI inceliyor… (20-30 saniye)'
            : investigated
              ? `${assessment.label} (modelin kendi tahmini: %${Math.round(incident.confidence * 100)})`
              : assessment.label
        }
        color={
          running || assessment.color === 'hollow'
            ? 'primary'
            : (assessment.color as 'danger' | 'success' | 'warning')
        }
      >
        <p>
          {investigated || incident.investigationMode === 'rules'
            ? firstSentences(incident.summary, 2)
            : 'Alarmlar gruplandı, loglar henüz araştırılmadı.'}
        </p>
        {notes.map((n) => (
          <p key={n}>
            <strong>{n}</strong>
          </p>
        ))}
      </EuiCallOut>
      {failure && (
        <React.Fragment>
          <EuiSpacer size="s" />
          <EuiCallOut title={failure} color="danger" iconType="alert" size="s" />
        </React.Fragment>
      )}
      <EuiSpacer size="m" />

      <EuiTitle size="xs">
        <h3>Senin kararın</h3>
      </EuiTitle>
      <EuiSpacer size="xs" />
      <Decision incident={incident} state={state} />
      <EuiSpacer size="m" />

      <Evidence key={incident.id} items={investigated ? incident.evidence : []} />

      {explained ? (
        <EuiPanel paddingSize="m" color="subdued" hasShadow={false}>
          <EuiText size="s">
            <div style={{ whiteSpace: 'pre-wrap' }}>{renderReply(incident.explanation!)}</div>
          </EuiText>
        </EuiPanel>
      ) : (
        <EuiFlexGroup gutterSize="s" wrap={true} responsive={false}>
          {investigated && (
            <EuiFlexItem grow={false}>
              <EuiButton
                size="s"
                iconType="document"
                isLoading={explaining}
                isDisabled={running}
                onClick={() => void state.explain(incident.id)}
              >
                {explaining ? 'Açıklama yazılıyor…' : 'Detaylı açıkla'}
              </EuiButton>
            </EuiFlexItem>
          )}
          {(!investigated || incident.alertsSinceInvestigation > 0) && (
            <EuiFlexItem grow={false}>
              <EuiButton
                size="s"
                iconType="inspect"
                isLoading={running}
                onClick={() => void state.investigate(incident.id)}
              >
                {investigated ? 'Yeniden incele' : 'Şimdi incele'}
              </EuiButton>
            </EuiFlexItem>
          )}
        </EuiFlexGroup>
      )}
      <EuiSpacer size="m" />

      {investigated && (
        <Section id={`findings-${key}`} title="Bulgular ve önerilen adımlar">
          {() => (
            <React.Fragment>
              <List title="Saldırı olduğunu düşündüren" items={incident.attackIndicators} />
              <List title="Zararsız olduğunu düşündüren" items={incident.benignIndicators} />
              {history && <List title="Geçmişle karşılaştırma" items={[history]} />}
              <List title="Loglarda olmayan bilgi" items={incident.missingEvidence} />
              <List title="Önerilen adımlar" items={incident.nextSteps} />
            </React.Fragment>
          )}
        </Section>
      )}
      {related.length > 0 && (
        <Section id={`related-${key}`} title={`İlişkili olabilecek olaylar (${related.length})`}>
          {() =>
            [...related]
              .sort((a, b) => a.firstSeen.localeCompare(b.firstSeen))
              .map((r) => (
                <EuiText size="s" key={r.id}>
                  {formatDateTime(r.firstSeen)} ·{' '}
                  <EuiButtonEmpty size="xs" flush="both" onClick={() => onOpen(r.id)}>
                    {r.title}
                  </EuiButtonEmpty>{' '}
                  <EuiBadge color={r.strong ? 'primary' : 'hollow'}>
                    {r.reason}
                    {!r.strong && ' (zayıf bağ)'}
                  </EuiBadge>
                </EuiText>
              ))
          }
        </Section>
      )}
      <Section id={`alerts-${key}`} title={`Tüm alarmlar (${incident.rawAlertCount})`}>
        {() => <AlertList core={core} incident={incident} />}
      </Section>
      <Section id={`chat-${key}`} title="AI'ya soru sor">
        {() => <IncidentChatBox core={core} incident={incident} compact={compact} />}
      </Section>
      {incident.agentTrace.length > 0 && (
        <Section id={`trace-${key}`} title="Ajanlar ne yaptı?">
          {() =>
            incident.agentTrace.map((step, i) => (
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
            ))
          }
        </Section>
      )}
    </div>
  );
};
