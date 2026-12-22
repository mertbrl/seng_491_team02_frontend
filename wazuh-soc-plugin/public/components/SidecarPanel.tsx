import React, { useCallback, useEffect, useState } from 'react';
import {
  EuiBadge,
  EuiButton,
  EuiButtonEmpty,
  EuiButtonIcon,
  EuiCallOut,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHorizontalRule,
  EuiIcon,
  EuiLoadingSpinner,
  EuiPanel,
  EuiSpacer,
  EuiTab,
  EuiTabs,
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import type {
  AlertItem,
  AnalystDecision,
  Incident,
  IncidentsSummary,
} from '../../common/types';
import {
  decisionMeta,
  formatShortTime,
  severityMeta,
  verdictMeta,
} from '../utils/formatters';
import { IncidentChatBox } from './IncidentChatBox';

interface SidecarPanelProps {
  core: CoreStart;
  onClose: () => void;
}

interface ApiListResponse {
  mode: string;
  summary: IncidentsSummary;
  incidents: Incident[];
}

type SidecarInnerTab = 'summary' | 'alerts' | 'chat';

export const SidecarPanel: React.FC<SidecarPanelProps> = ({
  core,
  onClose,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<string>('demo');
  const [summary, setSummary] = useState<IncidentsSummary | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [innerTab, setInnerTab] = useState<SidecarInnerTab>('summary');
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [investigatingId, setInvestigatingId] = useState<string | null>(null);
  const [grouping, setGrouping] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [alertsByInc, setAlertsByInc] = useState<Record<string, AlertItem[]>>({});

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await core.http.get<ApiListResponse>(
        '/api/soc_investigations/incidents',
      );
      setMode(data.mode || 'demo');
      setSummary(data.summary || null);
      setIncidents(data.incidents || []);
      if (data.incidents && data.incidents.length > 0 && !expandedId) {
        setExpandedId(data.incidents[0].id);
      }
    } catch (err) {
      setError(`Incident verileri alınamadı: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  }, [core.http, expandedId]);

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  useEffect(() => {
    if (!expandedId || innerTab !== 'alerts' || alertsByInc[expandedId]) {
      return;
    }
    void core.http
      .get<{ alerts: AlertItem[] }>(
        `/api/soc_investigations/incidents/${encodeURIComponent(expandedId)}/alerts`,
      )
      .then((res) => {
        setAlertsByInc((prev) => ({ ...prev, [expandedId]: res.alerts || [] }));
      })
      .catch(() => {});
  }, [core.http, expandedId, innerTab, alertsByInc]);

  const handleGroupAlerts = useCallback(async () => {
    setGrouping(true);
    setError(null);
    setNotice(null);
    try {
      const res = await core.http.post<{
        incidentCount?: number;
        mergedCount?: number;
      }>('/api/soc_investigations/grouping/run');
      setNotice(
        `Gruplama tamamlandı: ${res.incidentCount ?? 0} incident${res.mergedCount ? ` (${res.mergedCount} birleşti)` : ''}.`,
      );
      await loadIncidents();
    } catch (err) {
      setError(`Gruplama başarısız: ${String(err)}`);
    } finally {
      setGrouping(false);
    }
  }, [core.http, loadIncidents]);

  const handleInvestigate = useCallback(
    async (id: string) => {
      setInvestigatingId(id);
      setError(null);
      setNotice(null);
      try {
        const res = await core.http.post<{
          incident: Incident;
          model?: string | null;
          verifiedEvidenceCount?: number;
        }>(
          `/api/soc_investigations/incidents/${encodeURIComponent(id)}/investigate`,
        );
        if (res.incident) {
          setIncidents((prev) =>
            prev.map((inc) => (inc.id === id ? res.incident : inc)),
          );
        }
        setNotice(
          `${id} incelendi (${res.verifiedEvidenceCount ?? 0} doğrulanmış kanıt).`,
        );
        await loadIncidents();
      } catch (err) {
        setError(`AI inceleme hatası: ${String(err)}`);
      } finally {
        setInvestigatingId(null);
      }
    },
    [core.http, loadIncidents],
  );

  const sendFeedback = useCallback(
    async (id: string, decision: AnalystDecision) => {
      setSubmittingId(id);
      try {
        const res = await core.http.post<{
          incident: Incident;
          summary: IncidentsSummary;
        }>(
          `/api/soc_investigations/incidents/${encodeURIComponent(id)}/feedback`,
          { body: JSON.stringify({ decision }) },
        );
        setIncidents((prev) =>
          prev.map((inc) => (inc.id === id ? res.incident : inc)),
        );
        if (res.summary) {
          setSummary(res.summary);
        }
      } catch (err) {
        setError(`Karar kaydedilemedi: ${String(err)}`);
      } finally {
        setSubmittingId(null);
      }
    },
    [core.http],
  );

  return (
    <div
      style={{
        display: 'block',
        height: '100%',
        padding: '16px 18px 24px 22px',
        boxSizing: 'border-box',
        overflowY: 'auto',
      }}
    >
      <EuiFlexGroup
        alignItems="center"
        justifyContent="spaceBetween"
        responsive={false}
      >
        <EuiFlexItem grow={true}>
          <EuiFlexGroup alignItems="center" gutterSize="s" responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiIcon type="inspect" size="l" color="primary" />
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiTitle size="s">
                <h2>SOC Investigations</h2>
              </EuiTitle>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiBadge color={mode === 'proxy' ? 'success' : 'accent'}>
                {mode === 'proxy' ? 'Canlı' : 'Demo'}
              </EuiBadge>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="xs" responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiButtonIcon
                iconType="merge"
                aria-label="Alarmları grupla"
                title="Alarmları grupla"
                isLoading={grouping}
                onClick={() => void handleGroupAlerts()}
              />
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButtonIcon
                iconType="refresh"
                aria-label="Yenile"
                onClick={() => void loadIncidents()}
              />
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButtonIcon
                iconType="cross"
                aria-label="Paneli kapat"
                onClick={onClose}
              />
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiSpacer size="xs" />

      <EuiFlexGroup
        alignItems="center"
        justifyContent="spaceBetween"
        responsive={false}
      >
        <EuiFlexItem grow={true}>
          <EuiText size="xs" color="subdued">
            <p>Hızlı TP/FP analizi, alarmlar ve AI sohbet</p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButtonEmpty
            size="xs"
            iconType="popout"
            iconSide="right"
            onClick={() => {
              void core.application.navigateToApp('socInvestigations');
              onClose();
            }}
          >
            Tam Ekran
          </EuiButtonEmpty>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiHorizontalRule margin="s" />

      {summary && (
        <React.Fragment>
          <EuiPanel paddingSize="s" color="subdued" hasShadow={false} grow={false}>
            <EuiFlexGroup
              gutterSize="s"
              responsive={false}
              justifyContent="spaceBetween"
            >
              <EuiFlexItem>
                <EuiText size="xs" color="subdued">
                  <div>Ham Alarm</div>
                </EuiText>
                <EuiTitle size="xs">
                  <span>{summary.totalRawAlerts}</span>
                </EuiTitle>
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiText size="xs" color="subdued">
                  <div>Incident</div>
                </EuiText>
                <EuiTitle size="xs">
                  <span>{summary.totalIncidents}</span>
                </EuiTitle>
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiText size="xs" color="subdued">
                  <div>Azaltma</div>
                </EuiText>
                <EuiTitle size="xs">
                  <span>%{summary.noiseReductionPct}</span>
                </EuiTitle>
              </EuiFlexItem>
            </EuiFlexGroup>
          </EuiPanel>
          <EuiSpacer size="m" />
        </React.Fragment>
      )}

      {error && (
        <React.Fragment>
          <EuiCallOut title="Hata" color="danger" iconType="alert" size="s">
            <p>{error}</p>
          </EuiCallOut>
          <EuiSpacer size="s" />
        </React.Fragment>
      )}

      {notice && (
        <React.Fragment>
          <EuiCallOut
            title={notice}
            color="primary"
            iconType="checkInCircleFilled"
            size="s"
          />
          <EuiSpacer size="s" />
        </React.Fragment>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '32px 0' }}>
          <EuiLoadingSpinner size="l" />
        </div>
      ) : (
        incidents.map((inc) => {
          const isExpanded = expandedId === inc.id;
          const sev = severityMeta(inc.severity);
          const ver = verdictMeta(inc.verdict);
          const dec = decisionMeta(inc.analystDecision);
          const isBusy = submittingId === inc.id;
          const incAlerts = alertsByInc[inc.id] || [];

          return (
            <React.Fragment key={inc.id}>
              <EuiPanel
                paddingSize="s"
                hasBorder={true}
                hasShadow={false}
                grow={false}
                style={{
                  borderLeft:
                    inc.severity === 'critical'
                      ? '4px solid #BD271E'
                      : inc.severity === 'high'
                        ? '4px solid #F5A700'
                        : '4px solid #0077CC',
                }}
              >
                <div
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setExpandedId(isExpanded ? null : inc.id);
                    setInnerTab('summary');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedId(isExpanded ? null : inc.id);
                      setInnerTab('summary');
                    }
                  }}
                >
                  <EuiFlexGroup
                    alignItems="center"
                    justifyContent="spaceBetween"
                    gutterSize="xs"
                    responsive={false}
                  >
                    <EuiFlexItem grow={false}>
                      <EuiIcon
                        type={isExpanded ? 'arrowDown' : 'arrowRight'}
                        size="s"
                      />
                    </EuiFlexItem>
                    <EuiFlexItem grow={true}>
                      <EuiText size="xs" color="subdued">
                        <strong>{inc.id}</strong> · {inc.rawAlertCount} alarm
                      </EuiText>
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiBadge color={sev.color}>{sev.label}</EuiBadge>
                    </EuiFlexItem>
                  </EuiFlexGroup>

                  <EuiSpacer size="xs" />

                  <EuiText size="s">
                    <strong>{inc.title}</strong>
                  </EuiText>

                  <EuiSpacer size="xs" />

                  <EuiFlexGroup gutterSize="xs" wrap={true} responsive={false}>
                    <EuiFlexItem grow={false}>
                      <EuiBadge color={ver.color}>
                        {ver.label} (%{Math.round(inc.confidence * 100)})
                      </EuiBadge>
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiBadge color={dec.color}>{dec.label}</EuiBadge>
                    </EuiFlexItem>
                    {inc.mixedClusterWarning && (
                      <EuiFlexItem grow={false}>
                        <EuiBadge color="warning">Karışık Küme</EuiBadge>
                      </EuiFlexItem>
                    )}
                    {inc.mergeConflictWarning && (
                      <EuiFlexItem grow={false}>
                        <EuiBadge color="danger">
                          Birleştirme Çelişkisi
                        </EuiBadge>
                      </EuiFlexItem>
                    )}
                  </EuiFlexGroup>
                </div>

                {isExpanded && (
                  <React.Fragment>
                    <EuiSpacer size="s" />
                    <EuiTabs size="s">
                      <EuiTab
                        isSelected={innerTab === 'summary'}
                        onClick={() => setInnerTab('summary')}
                      >
                        Özet
                      </EuiTab>
                      <EuiTab
                        isSelected={innerTab === 'alerts'}
                        onClick={() => setInnerTab('alerts')}
                      >
                        Alarmlar ({inc.rawAlertCount})
                      </EuiTab>
                      <EuiTab
                        isSelected={innerTab === 'chat'}
                        onClick={() => setInnerTab('chat')}
                      >
                        AI Sohbet
                      </EuiTab>
                    </EuiTabs>

                    <EuiSpacer size="s" />

                    {innerTab === 'summary' && (
                      <div>
                        {inc.mergeConflictWarning && (
                          <React.Fragment>
                            <EuiCallOut
                              title="Birleştirme Çelişkisi"
                              color="danger"
                              iconType="alert"
                              size="s"
                            >
                              <p>{inc.mergeConflictReason}</p>
                            </EuiCallOut>
                            <EuiSpacer size="xs" />
                          </React.Fragment>
                        )}
                        {inc.mixedClusterWarning && (
                          <React.Fragment>
                            <EuiCallOut
                              title="Karışık Küme"
                              color="warning"
                              iconType="alert"
                              size="s"
                            >
                              <p>{inc.mixedClusterReason}</p>
                            </EuiCallOut>
                            <EuiSpacer size="xs" />
                          </React.Fragment>
                        )}
                        <EuiText size="xs">
                          <p>{inc.summary}</p>
                        </EuiText>
                        <EuiSpacer size="xs" />
                        <EuiText size="xs" color="subdued">
                          <strong>Hedef:</strong> {inc.host} ·{' '}
                          <strong>IP:</strong> {inc.sourceIp}
                        </EuiText>
                        <EuiSpacer size="s" />
                        <EuiButton
                          size="s"
                          color="accent"
                          fill={true}
                          fullWidth={true}
                          iconType="bolt"
                          isLoading={investigatingId === inc.id}
                          onClick={() => void handleInvestigate(inc.id)}
                        >
                          AI İncele
                        </EuiButton>
                        <EuiSpacer size="xs" />
                        <EuiFlexGroup gutterSize="xs" responsive={false}>
                          <EuiFlexItem>
                            <EuiButton
                              size="s"
                              color="danger"
                              fill={inc.analystDecision === 'true_positive'}
                              isLoading={isBusy}
                              fullWidth={true}
                              iconType="alert"
                              onClick={() =>
                                void sendFeedback(inc.id, 'true_positive')
                              }
                            >
                              TP Onayla
                            </EuiButton>
                          </EuiFlexItem>
                          <EuiFlexItem>
                            <EuiButton
                              size="s"
                              color="success"
                              fill={inc.analystDecision === 'false_positive'}
                              isLoading={isBusy}
                              fullWidth={true}
                              iconType="checkInCircleFilled"
                              onClick={() =>
                                void sendFeedback(inc.id, 'false_positive')
                              }
                            >
                              FP İşaretle
                            </EuiButton>
                          </EuiFlexItem>
                        </EuiFlexGroup>
                      </div>
                    )}

                    {innerTab === 'alerts' && (
                      <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
                        {incAlerts.length === 0 ? (
                          <EuiLoadingSpinner size="m" />
                        ) : (
                          incAlerts.slice(0, 20).map((a) => (
                            <div
                              key={a.alertId}
                              style={{
                                padding: '6px',
                                marginBottom: '4px',
                                fontSize: '11px',
                                border: '1px solid #E3E7EE',
                                borderRadius: '4px',
                              }}
                            >
                              <EuiFlexGroup
                                justifyContent="spaceBetween"
                                gutterSize="xs"
                                responsive={false}
                              >
                                <EuiFlexItem grow={false}>
                                  <EuiBadge color="hollow">{a.source}</EuiBadge>
                                </EuiFlexItem>
                                <EuiFlexItem grow={true}>
                                  <strong>{a.title}</strong>
                                </EuiFlexItem>
                                <EuiFlexItem grow={false}>
                                  <span>{formatShortTime(a.timestamp)}</span>
                                </EuiFlexItem>
                              </EuiFlexGroup>
                              <div
                                style={{
                                  marginTop: '3px',
                                  fontFamily: 'monospace',
                                  color: '#535966',
                                  wordBreak: 'break-all',
                                }}
                              >
                                {a.original}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {innerTab === 'chat' && (
                      <IncidentChatBox
                        core={core}
                        incident={inc}
                        compact={true}
                      />
                    )}
                  </React.Fragment>
                )}
              </EuiPanel>
              <EuiSpacer size="s" />
            </React.Fragment>
          );
        })
      )}
    </div>
  );
};
