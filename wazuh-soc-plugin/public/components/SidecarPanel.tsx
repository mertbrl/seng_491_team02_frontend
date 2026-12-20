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
  EuiText,
  EuiTitle,
} from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import type {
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

interface SidecarPanelProps {
  core: CoreStart;
  onClose: () => void;
}

interface ApiListResponse {
  mode: string;
  summary: IncidentsSummary;
  incidents: Incident[];
}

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
  const [submittingId, setSubmittingId] = useState<string | null>(null);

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

  const sendFeedback = useCallback(
    async (id: string, decision: AnalystDecision) => {
      setSubmittingId(id);
      try {
        const res = await core.http.post<{
          incident: Incident;
          summary: IncidentsSummary;
        }>(`/api/soc_investigations/incidents/${encodeURIComponent(id)}/feedback`, {
          body: JSON.stringify({ decision }),
        });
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
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: '16px',
        boxSizing: 'border-box',
        overflowY: 'auto',
      }}
    >
      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" responsive={false}>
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
                {mode === 'proxy' ? 'Canlı Backend' : 'Demo Modu'}
              </EuiBadge>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="xs" responsive={false}>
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

      <EuiFlexGroup alignItems="center" justifyContent="spaceBetween" responsive={false}>
        <EuiFlexItem grow={true}>
          <EuiText size="xs" color="subdued">
            <p>Otomatik alarm gruplama ve kanıtlı agent incelemesi</p>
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
            Tam Ekranı Aç
          </EuiButtonEmpty>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiHorizontalRule margin="s" />

      {summary && (
        <React.Fragment>
          <EuiPanel paddingSize="s" color="subdued" hasShadow={false}>
            <EuiFlexGroup gutterSize="s" responsive={false} justifyContent="spaceBetween">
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
                  <div>Gürültü Azaltma</div>
                </EuiText>
                <EuiTitle size="xs">
                  <span>%{summary.noiseReductionPct}</span>
                </EuiTitle>
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiText size="xs" color="subdued">
                  <div>Kanıt</div>
                </EuiText>
                <EuiTitle size="xs">
                  <span>
                    {summary.verifiedEvidenceCount}/{summary.totalEvidenceCount}
                  </span>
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

          return (
            <React.Fragment key={inc.id}>
              <EuiPanel
                paddingSize="s"
                hasBorder={true}
                hasShadow={false}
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
                  onClick={() =>
                    setExpandedId(isExpanded ? null : inc.id)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpandedId(isExpanded ? null : inc.id);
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
                        <strong>{inc.id}</strong> · {inc.rawAlertCount} → 1 alarm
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
                  </EuiFlexGroup>
                </div>

                {isExpanded && (
                  <React.Fragment>
                    <EuiHorizontalRule margin="s" />
                    <EuiText size="xs">
                      <p>{inc.summary}</p>
                    </EuiText>

                    <EuiSpacer size="s" />
                    <EuiText size="xs" color="subdued">
                      <strong>Hedef:</strong> {inc.host} · <strong>Kaynak IP:</strong>{' '}
                      {inc.sourceIp} · <strong>Kaynaklar:</strong>{' '}
                      {inc.sources.join(' + ')}
                    </EuiText>

                    <EuiSpacer size="s" />
                    <EuiText size="xs">
                      <strong>3-Agent Araştırma İzlemesi</strong>
                    </EuiText>
                    <EuiSpacer size="xs" />
                    {inc.agentTrace.map((step, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '6px 8px',
                          marginBottom: '6px',
                          borderRadius: '4px',
                          backgroundColor: '#F5F7FA',
                          borderLeft: '2px solid #0077CC',
                        }}
                      >
                        <EuiText size="xs">
                          <strong>
                            {idx + 1}. {step.agent}
                          </strong>{' '}
                          <span style={{ color: '#69707D' }}>
                            ({step.durationMs} ms)
                          </span>
                          <div>{step.finding}</div>
                        </EuiText>
                      </div>
                    ))}

                    <EuiSpacer size="xs" />
                    <EuiText size="xs">
                      <strong>Doğrulanmış Kanıtlar ({inc.evidence.length})</strong>
                    </EuiText>
                    <EuiSpacer size="xs" />
                    {inc.evidence.map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          padding: '4px 6px',
                          marginBottom: '4px',
                          fontSize: '11px',
                          border: '1px solid #E3E7EE',
                          borderRadius: '4px',
                        }}
                      >
                        <EuiFlexGroup
                          alignItems="center"
                          justifyContent="spaceBetween"
                          gutterSize="xs"
                          responsive={false}
                        >
                          <EuiFlexItem grow={false}>
                            <EuiBadge color="hollow">{ev.source}</EuiBadge>
                          </EuiFlexItem>
                          <EuiFlexItem grow={true}>
                            <span style={{ color: '#69707D' }}>
                              {ev.docId} · {formatShortTime(ev.timestamp)}
                            </span>
                          </EuiFlexItem>
                          <EuiFlexItem grow={false}>
                            <EuiIcon
                              type="checkInCircleFilled"
                              color="success"
                              size="s"
                            />
                          </EuiFlexItem>
                        </EuiFlexGroup>
                        <div style={{ marginTop: '2px' }}>{ev.summary}</div>
                      </div>
                    ))}

                    <EuiSpacer size="s" />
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
