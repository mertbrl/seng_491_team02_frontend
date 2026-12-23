import React, { useEffect, useMemo, useState } from 'react';
import {
  EuiBadge,
  EuiCallOut,
  EuiFieldSearch,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiPanel,
  EuiSpacer,
  EuiText,
} from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import type { AlertItem, Incident } from '../../common/types';
import { errorText, formatDateTime, severityMeta } from '../utils/formatters';

export const AlertList: React.FC<{ core: CoreStart; incident: Incident }> = ({
  core,
  incident,
}) => {
  const [alerts, setAlerts] = useState<AlertItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    setAlerts(null);
    setError(null);
    core.http
      .get<{ alerts: AlertItem[] }>(
        `/api/soc_investigations/incidents/${encodeURIComponent(incident.id)}/alerts`,
      )
      .then((res: { alerts: AlertItem[] }) => !cancelled && setAlerts(res.alerts || []))
      .catch((err: unknown) => !cancelled && setError(errorText(err)));
    return () => {
      cancelled = true;
    };
  }, [core.http, incident.id, incident.rawAlertCount]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (alerts || []).filter(
      (a) => !q || `${a.title} ${a.original} ${a.source} ${a.user || ''} ${a.alertId}`.toLowerCase().includes(q),
    );
  }, [alerts, search]);

  if (error) {
    return <EuiCallOut title={`Alarmlar alınamadı: ${error}`} color="danger" iconType="alert" size="s" />;
  }
  if (!alerts) {
    return <EuiLoadingSpinner size="l" />;
  }
  return (
    <div>
      <EuiFieldSearch
        fullWidth={true}
        compressed={true}
        placeholder="Alarmlarda ara: kural, log, kullanıcı, Wazuh / Suricata"
        value={search}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
      />
      <EuiSpacer size="xs" />
      <EuiText size="xs" color="subdued">
        {shown.length} / {incident.rawAlertCount} alarm
      </EuiText>
      <EuiSpacer size="xs" />
      <div style={{ maxHeight: '480px', overflowY: 'auto' }}>
        {shown.map((a) => (
          <React.Fragment key={a.alertId}>
            <EuiPanel paddingSize="s" hasBorder={true} hasShadow={false}>
              <EuiFlexGroup gutterSize="xs" alignItems="center" wrap={true} responsive={false}>
                <EuiFlexItem grow={false}>
                  <EuiBadge color={severityMeta(a.severity).color}>
                    {severityMeta(a.severity).label}
                  </EuiBadge>
                </EuiFlexItem>
                <EuiFlexItem grow={false}>
                  <EuiBadge color="hollow">{a.source}</EuiBadge>
                </EuiFlexItem>
                <EuiFlexItem grow={true}>
                  <EuiText size="xs">
                    <strong>{a.title}</strong> · {formatDateTime(a.timestamp)}
                  </EuiText>
                </EuiFlexItem>
              </EuiFlexGroup>
              <EuiSpacer size="xs" />
              <EuiText size="xs">
                <code style={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                  {a.original || a.title}
                </code>
              </EuiText>
            </EuiPanel>
            <EuiSpacer size="xs" />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
