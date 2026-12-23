import React, { useEffect, useMemo, useState } from 'react';
import {
  EuiCallOut,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiPanel,
  EuiSpacer,
  EuiTab,
  EuiTabs,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import { useIncidents } from '../hooks/useIncidents';
import { formatRange } from '../utils/formatters';
import { AutomationNotice, AutomationSwitch } from './AutomationBar';
import { IncidentCard } from './IncidentCard';
import { IncidentReport } from './IncidentReport';

export const InvestigationsApp: React.FC<{ core: CoreStart }> = ({ core }) => {
  const state = useIncidents(core);
  const { incidents, summary } = state;
  const [showDecided, setShowDecided] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [open, decided] = useMemo(
    () => [
      incidents.filter((i) => i.analystDecision === 'pending'),
      incidents.filter((i) => i.analystDecision !== 'pending'),
    ],
    [incidents],
  );
  const visible = showDecided ? decided : open;
  const selected = visible.find((i) => i.id === selectedId) || visible[0] || null;

  // Pin what is on screen, so a re-sorted list does not swap the incident being read.
  const shownId = selected ? selected.id : null;
  useEffect(() => {
    if (shownId) {
      setSelectedId(shownId);
    }
  }, [shownId]);

  const openIncident = (id: string) => {
    setShowDecided(decided.some((i) => i.id === id));
    setSelectedId(id);
  };

  return (
    <div style={{ padding: '20px 24px 36px', maxWidth: '1280px', margin: '0 auto' }}>
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" wrap={true}>
        <EuiFlexItem grow={true}>
          <EuiTitle size="m">
            <h1>SOC Investigations</h1>
          </EuiTitle>
          {summary && (
            <EuiText size="s" color="subdued">
              {summary.totalRawAlerts} alarm {summary.totalIncidents} olayda toplandı
              {summary.comparedCount > 0 &&
                ` · AI ile ${summary.comparedCount} kararın ${summary.agreedCount} tanesinde aynı fikirdesin`}
            </EuiText>
          )}
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <AutomationSwitch state={state} />
        </EuiFlexItem>
      </EuiFlexGroup>
      <EuiSpacer size="m" />
      <AutomationNotice state={state} />

      <EuiTabs>
        <EuiTab isSelected={!showDecided} onClick={() => setShowDecided(false)}>
          Karar bekleyen ({open.length})
        </EuiTab>
        <EuiTab isSelected={showDecided} onClick={() => setShowDecided(true)}>
          Karar verilen ({decided.length})
        </EuiTab>
      </EuiTabs>
      <EuiSpacer size="m" />

      {state.loading ? (
        <div style={{ textAlign: 'center', padding: '48px 0' }}>
          <EuiLoadingSpinner size="xl" />
        </div>
      ) : !selected ? (
        !state.error && (
          <EuiCallOut
            iconType="check"
            title={showDecided ? 'Henüz karar verilmedi' : 'Karar bekleyen olay yok'}
          />
        )
      ) : (
        <EuiFlexGroup gutterSize="l" alignItems="flexStart">
          <EuiFlexItem grow={3} style={{ minWidth: '260px' }}>
            {visible.map((inc) => (
              <React.Fragment key={inc.id}>
                <EuiPanel
                  paddingSize="s"
                  hasShadow={false}
                  hasBorder={true}
                  color={inc.id === selected.id ? 'plain' : 'subdued'}
                  aria-current={inc.id === selected.id}
                  style={{
                    textAlign: 'left',
                    outline: inc.id === selected.id ? '2px solid #0077CC' : undefined,
                  }}
                  onClick={() => setSelectedId(inc.id)}
                >
                  <IncidentCard incident={inc} running={state.isBusy('investigate', inc.id)} />
                </EuiPanel>
                <EuiSpacer size="s" />
              </React.Fragment>
            ))}
          </EuiFlexItem>
          <EuiFlexItem grow={8} style={{ minWidth: '420px' }}>
            <EuiPanel paddingSize="l" hasShadow={false} hasBorder={true}>
              <EuiTitle size="s">
                <h2>{selected.title}</h2>
              </EuiTitle>
              <EuiText size="s" color="subdued">
                {selected.sourceIp} → {selected.host} ·{' '}
                {formatRange(selected.firstSeen, selected.lastSeen)} · {selected.id}
              </EuiText>
              <EuiSpacer size="m" />
              <IncidentReport
                key={selected.id}
                core={core}
                incident={selected}
                state={state}
                onOpen={openIncident}
              />
            </EuiPanel>
          </EuiFlexItem>
        </EuiFlexGroup>
      )}
    </div>
  );
};
