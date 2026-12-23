import React from 'react';
import {
  EuiBadge,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiSpacer,
  EuiText,
} from '@elastic/eui';
import type { Incident } from '../../common/types';
import {
  assessmentMeta,
  decisionMeta,
  formatDateTime,
  severityMeta,
} from '../utils/formatters';

/** One line of the work queue: assessment first, rule severity second. */
export const IncidentCard: React.FC<{ incident: Incident; running: boolean }> = ({
  incident,
  running,
}) => {
  const assessment = assessmentMeta(incident);
  const decision = decisionMeta(incident.analystDecision);
  return (
    <div>
      <EuiFlexGroup gutterSize="xs" alignItems="center" wrap={true} responsive={false}>
        <EuiFlexItem grow={false}>
          <EuiBadge color={assessment.color}>{assessment.label}</EuiBadge>
        </EuiFlexItem>
        {incident.analystDecision !== 'pending' && (
          <EuiFlexItem grow={false}>
            <EuiBadge color={decision.color}>{decision.label}</EuiBadge>
          </EuiFlexItem>
        )}
        {running && (
          <EuiFlexItem grow={false}>
            <EuiLoadingSpinner size="s" />
          </EuiFlexItem>
        )}
      </EuiFlexGroup>
      <EuiSpacer size="xs" />
      <EuiText size="s">
        <strong>{incident.title}</strong>
      </EuiText>
      <EuiText size="xs" color="subdued">
        {incident.sourceIp} → {incident.host} · {incident.rawAlertCount} alarm · kural şiddeti{' '}
        {severityMeta(incident.severity).label.toLocaleLowerCase('tr-TR')}
        <br />
        {formatDateTime(incident.lastSeen)} · {incident.id}
      </EuiText>
    </div>
  );
};
