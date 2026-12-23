import React from 'react';
import { EuiBadge, EuiFlexGroup, EuiFlexItem, EuiSpacer, EuiText } from '@elastic/eui';
import type { Incident } from '../../common/types';
import { assessmentMeta, decisionMeta, formatClock } from '../utils/formatters';

/** One line of the work queue: what it is, where, and how it was assessed. */
export const IncidentCard: React.FC<{ incident: Incident; running: boolean }> = ({
  incident,
  running,
}) => {
  const decided = incident.analystDecision !== 'pending';
  const meta = running
    ? { label: 'İnceleniyor…', color: 'primary' }
    : decided
      ? decisionMeta(incident.analystDecision)
      : assessmentMeta(incident);
  return (
    <EuiFlexGroup gutterSize="none" direction="column" responsive={false}>
      <EuiFlexItem grow={false}>
        <span>
          <EuiBadge color={meta.color}>{meta.label}</EuiBadge>
        </span>
      </EuiFlexItem>
      <EuiSpacer size="xs" />
      <EuiFlexItem grow={false}>
        <EuiText size="s">
          <strong>{incident.title}</strong>
        </EuiText>
        <EuiText size="xs" color="subdued">
          {incident.sourceIp} → {incident.host}
          <br />
          {incident.rawAlertCount} alarm · {formatClock(incident.lastSeen)}
        </EuiText>
      </EuiFlexItem>
    </EuiFlexGroup>
  );
};
