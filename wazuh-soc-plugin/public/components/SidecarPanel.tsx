import React, { useEffect, useRef, useState } from 'react';
import {
  EuiButtonEmpty,
  EuiButtonIcon,
  EuiCallOut,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHorizontalRule,
  EuiLoadingSpinner,
  EuiPanel,
  EuiSpacer,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import { useIncidents } from '../hooks/useIncidents';
import { IncidentCard } from './IncidentCard';
import { IncidentTabs } from './IncidentTabs';

interface SidecarPanelProps {
  core: CoreStart;
  onClose: () => void;
}

export const SidecarPanel: React.FC<SidecarPanelProps> = ({ core, onClose }) => {
  const state = useIncidents(core);
  const { incidents, summary } = state;
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const didAutoExpand = useRef(false);

  // Only on first load, so a refresh never reopens a card the user closed.
  useEffect(() => {
    if (!didAutoExpand.current && incidents.length > 0) {
      didAutoExpand.current = true;
      setExpandedId(incidents[0].id);
    }
  }, [incidents]);

  return (
    <div style={{ height: '100%', padding: '16px 18px 24px 22px', boxSizing: 'border-box', overflowY: 'auto' }}>
      <EuiFlexGroup alignItems="center" gutterSize="xs" responsive={false}>
        <EuiFlexItem grow={true}>
          <EuiTitle size="s">
            <h2>SOC Investigations</h2>
          </EuiTitle>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonEmpty
            size="xs"
            onClick={() => {
              void core.application.navigateToApp('socInvestigations');
              onClose();
            }}
          >
            Tam ekran
          </EuiButtonEmpty>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonIcon iconType="refresh" aria-label="Yenile" isDisabled={state.loading} onClick={() => void state.load()} />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonIcon iconType="cross" aria-label="Paneli kapat" onClick={onClose} />
        </EuiFlexItem>
      </EuiFlexGroup>
      {summary && (
        <EuiText size="xs" color="subdued">
          <p>
            {summary.totalRawAlerts} alarm, {summary.totalIncidents} olay ·{' '}
            {summary.pendingCount} karar bekliyor
          </p>
        </EuiText>
      )}
      <EuiHorizontalRule margin="s" />

      {state.error && (
        <React.Fragment>
          <EuiCallOut title={state.error} color="danger" iconType="alert" size="s" />
          <EuiSpacer size="s" />
        </React.Fragment>
      )}
      {state.loading && incidents.length === 0 && (
        <div style={{ textAlign: 'center', padding: '32px 0' }}>
          <EuiLoadingSpinner size="l" />
        </div>
      )}
      {!state.loading && !state.error && incidents.length === 0 && (
        <EuiCallOut title="Henüz olay yok" iconType="iInCircle" size="s" />
      )}

      {incidents.map((inc) => {
        const expanded = expandedId === inc.id;
        const toggle = () => setExpandedId(expanded ? null : inc.id);
        return (
          <React.Fragment key={inc.id}>
            <EuiPanel paddingSize="s" hasBorder={true} hasShadow={false} grow={false}>
              <div
                role="button"
                tabIndex={0}
                aria-expanded={expanded}
                style={{ cursor: 'pointer' }}
                onClick={toggle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggle();
                  }
                }}
              >
                <IncidentCard incident={inc} running={state.investigating.includes(inc.id)} />
              </div>
              {expanded && (
                <React.Fragment>
                  <EuiSpacer size="s" />
                  <IncidentTabs core={core} incident={inc} state={state} compact={true} />
                </React.Fragment>
              )}
            </EuiPanel>
            <EuiSpacer size="s" />
          </React.Fragment>
        );
      })}
    </div>
  );
};
