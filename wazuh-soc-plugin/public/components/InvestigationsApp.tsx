import React, { useEffect, useMemo, useState } from 'react';
import {
  EuiBadge,
  EuiButton,
  EuiCallOut,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiPanel,
  EuiSpacer,
  EuiStat,
  EuiTab,
  EuiTabs,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import type { Incident } from '../../common/types';
import { needsInvestigation, useIncidents } from '../hooks/useIncidents';
import { caseStatusLabel, formatDateTime, severityMeta } from '../utils/formatters';
import { IncidentCard } from './IncidentCard';
import { IncidentTabs } from './IncidentTabs';

const pending = (i: Incident) => i.analystDecision === 'pending';
const assessed = (i: Incident) => i.investigationMode === 'llm' || i.investigationMode === 'rules';

const FILTERS: Array<{ id: string; label: string; match: (i: Incident) => boolean }> = [
  { id: 'queue', label: 'Karar bekleyen', match: pending },
  {
    id: 'attack',
    label: 'Muhtemel saldırı',
    match: (i) => pending(i) && assessed(i) && i.verdict === 'likely_true_positive',
  },
  {
    id: 'false',
    label: 'Muhtemel yanlış alarm',
    match: (i) => pending(i) && assessed(i) && i.verdict === 'likely_false_positive',
  },
  { id: 'done', label: 'Karar verilen', match: (i) => !pending(i) },
];

export const InvestigationsApp: React.FC<{ core: CoreStart }> = ({ core }) => {
  const state = useIncidents(core);
  const { incidents, summary, batch } = state;
  const [filterId, setFilterId] = useState('queue');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = useMemo(
    () => incidents.filter(FILTERS.find((f) => f.id === filterId)!.match),
    [incidents, filterId],
  );
  const selected = visible.find((i) => i.id === selectedId) || visible[0] || null;
  // Pin what is on screen, so a re-sorted list does not swap the incident being read.
  const shownId = selected ? selected.id : null;
  useEffect(() => {
    if (shownId) {
      setSelectedId(shownId);
    }
  }, [shownId]);
  const toInvestigate = incidents.filter(needsInvestigation).length;

  const stats = summary && [
    {
      title: `${summary.totalRawAlerts} → ${summary.totalIncidents}`,
      description: 'Ham alarm → incelenecek olay',
    },
    { title: String(summary.pendingCount), description: 'Karar bekleyen olay' },
    {
      title: `${summary.investigatedCount}/${summary.totalIncidents}`,
      description: 'AI ile incelenen olay',
    },
    {
      title: summary.comparedCount ? `${summary.agreedCount}/${summary.comparedCount}` : '–',
      description: 'AI ile analistin aynı karara vardığı olay',
    },
  ];

  return (
    <div style={{ padding: '20px 24px 36px', maxWidth: '1560px', margin: '0 auto' }}>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" wrap={true}>
        <EuiFlexItem grow={true}>
          <EuiTitle size="l">
            <h1>SOC Investigations</h1>
          </EuiTitle>
          <EuiText size="s" color="subdued">
            <p>İlişkili alarmlar tek olayda toplanır, AI kanıtlarıyla inceler, kararı sen verirsin.</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s" wrap={true} responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiButton size="s" iconType="refresh" isLoading={state.loading} onClick={() => void state.load()}>
                Yenile
              </EuiButton>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton size="s" iconType="merge" isLoading={state.grouping} isDisabled={batch !== null} onClick={() => void state.group()}>
                Alarmları grupla
              </EuiButton>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton
                size="s"
                fill={true}
                iconType="inspect"
                isLoading={batch !== null}
                isDisabled={toInvestigate === 0 || state.investigating.length > 0}
                onClick={() => void state.investigateAll()}
              >
                {batch
                  ? `İnceleniyor: ${batch.done}/${batch.total}`
                  : `Bekleyenleri incele (${toInvestigate})`}
              </EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="m" />

      {state.error && (
        <React.Fragment>
          <EuiCallOut title={state.error} color="danger" iconType="alert">
            {incidents.length > 0 && <p>Ekrandaki liste son başarılı yüklemeye ait.</p>}
          </EuiCallOut>
          <EuiSpacer size="m" />
        </React.Fragment>
      )}
      {state.notice && (
        <React.Fragment>
          <EuiCallOut title={state.notice} color="success" iconType="check" size="s" />
          <EuiSpacer size="m" />
        </React.Fragment>
      )}

      {stats && (
        <React.Fragment>
          <EuiFlexGroup gutterSize="m">
            {stats.map((s) => (
              <EuiFlexItem key={s.description}>
                <EuiPanel paddingSize="m" hasShadow={false} hasBorder={true}>
                  <EuiStat title={s.title} description={s.description} titleSize="m" />
                </EuiPanel>
              </EuiFlexItem>
            ))}
          </EuiFlexGroup>
          <EuiSpacer size="m" />
        </React.Fragment>
      )}

      <EuiTabs>
        {FILTERS.map((f) => (
          <EuiTab key={f.id} isSelected={f.id === filterId} onClick={() => setFilterId(f.id)}>
            {f.label} ({incidents.filter(f.match).length})
          </EuiTab>
        ))}
      </EuiTabs>
      <EuiSpacer size="m" />

      {state.loading && incidents.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0' }}>
          <EuiLoadingSpinner size="xl" />
        </div>
      ) : !selected ? (
        !state.error && (
          <EuiCallOut
            title={incidents.length === 0 ? 'Henüz olay yok' : 'Bu listede olay yok'}
            iconType="iInCircle"
          >
            {incidents.length === 0 && <p>Yeni alarmları toplamak için &quot;Alarmları grupla&quot;yı kullan.</p>}
          </EuiCallOut>
        )
      ) : (
        <EuiFlexGroup gutterSize="l" alignItems="flexStart">
          <EuiFlexItem grow={3} style={{ minWidth: '300px' }}>
            {visible.map((inc) => {
              const isSelected = inc.id === selected.id;
              return (
                <React.Fragment key={inc.id}>
                  <EuiPanel
                    paddingSize="m"
                    hasShadow={false}
                    hasBorder={true}
                    color={isSelected ? 'plain' : 'subdued'}
                    aria-current={isSelected}
                    style={{ textAlign: 'left', outline: isSelected ? '2px solid #0077CC' : undefined }}
                    onClick={() => setSelectedId(inc.id)}
                  >
                    <IncidentCard incident={inc} running={state.investigating.includes(inc.id)} />
                  </EuiPanel>
                  <EuiSpacer size="s" />
                </React.Fragment>
              );
            })}
          </EuiFlexItem>

          <EuiFlexItem grow={7} style={{ minWidth: '420px' }}>
            <EuiPanel paddingSize="l" hasShadow={false} hasBorder={true}>
              <EuiTitle size="m">
                <h2>{selected.title}</h2>
              </EuiTitle>
              <EuiSpacer size="xs" />
              <EuiText size="s" color="subdued">
                {selected.sourceIp} → {selected.host} · {formatDateTime(selected.firstSeen)} –{' '}
                {formatDateTime(selected.lastSeen)} · Wazuh Case: {caseStatusLabel(selected.caseStatus)}
                {selected.caseSyncStatus && selected.caseSyncStatus !== 'synced' && ' (eşitlenemedi)'}
              </EuiText>
              <EuiSpacer size="s" />
              <EuiFlexGroup gutterSize="xs" wrap={true} responsive={false}>
                <EuiFlexItem grow={false}>
                  <EuiBadge color={severityMeta(selected.severity).color}>
                    Kural şiddeti: {severityMeta(selected.severity).label}
                  </EuiBadge>
                </EuiFlexItem>
                {selected.sources.concat(selected.mitreTechniques).map((label) => (
                  <EuiFlexItem key={label} grow={false}>
                    <EuiBadge color="hollow">{label}</EuiBadge>
                  </EuiFlexItem>
                ))}
              </EuiFlexGroup>
              <EuiSpacer size="m" />
              <IncidentTabs core={core} incident={selected} state={state} />
            </EuiPanel>
          </EuiFlexItem>
        </EuiFlexGroup>
      )}
    </div>
  );
};
