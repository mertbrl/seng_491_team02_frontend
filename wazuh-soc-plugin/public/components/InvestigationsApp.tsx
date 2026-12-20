import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  EuiBadge,
  EuiButton,
  EuiCallOut,
  EuiDescriptionList,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHorizontalRule,
  EuiIcon,
  EuiLoadingSpinner,
  EuiPageTemplate,
  EuiPanel,
  EuiSpacer,
  EuiStat,
  EuiTab,
  EuiTabs,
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
  caseStatusLabel,
  decisionMeta,
  formatDateTime,
  severityMeta,
  verdictMeta,
} from '../utils/formatters';

interface InvestigationsAppProps {
  core: CoreStart;
}

type FilterTab = 'all' | 'tp' | 'fp' | 'pending';

interface ApiListResponse {
  mode: string;
  summary: IncidentsSummary;
  incidents: Incident[];
}

export const InvestigationsApp: React.FC<InvestigationsAppProps> = ({
  core,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<string>('demo');
  const [summary, setSummary] = useState<IncidentsSummary | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [submitting, setSubmitting] = useState(false);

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
      setSelectedId((prev) =>
        prev && (data.incidents || []).some((i) => i.id === prev)
          ? prev
          : data.incidents && data.incidents.length > 0
            ? data.incidents[0].id
            : null,
      );
    } catch (err) {
      setError(`Incident verileri alınamadı: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  }, [core.http]);

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      if (activeTab === 'tp') {
        return (
          inc.analystDecision === 'true_positive' ||
          (inc.analystDecision === 'pending' &&
            inc.verdict === 'likely_true_positive')
        );
      }
      if (activeTab === 'fp') {
        return (
          inc.analystDecision === 'false_positive' ||
          (inc.analystDecision === 'pending' &&
            inc.verdict === 'likely_false_positive')
        );
      }
      if (activeTab === 'pending') {
        return inc.analystDecision === 'pending';
      }
      return true;
    });
  }, [incidents, activeTab]);

  const selectedIncident = useMemo(() => {
    return (
      filteredIncidents.find((i) => i.id === selectedId) ||
      filteredIncidents[0] ||
      null
    );
  }, [filteredIncidents, selectedId]);

  const handleFeedback = useCallback(
    async (id: string, decision: AnalystDecision) => {
      setSubmitting(true);
      setError(null);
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
        setError(`Analist kararı kaydedilemedi: ${String(err)}`);
      } finally {
        setSubmitting(false);
      }
    },
    [core.http],
  );

  const openCasesPage = useCallback(() => {
    const base = core.http.basePath.get() || '';
    window.location.href = `${base}/app/wazuh#/overview/?tab=case-management`;
  }, [core.http.basePath]);

  return (
    <EuiPageTemplate restrictWidth={false}>
      <EuiPageTemplate.Header
        pageTitle={
          <EuiFlexGroup alignItems="center" gutterSize="m" responsive={false}>
            <EuiFlexItem grow={false}>
              <span>SOC Agentic Investigations</span>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiBadge color={mode === 'proxy' ? 'success' : 'accent'}>
                {mode === 'proxy'
                  ? 'Canlı FastAPI Backend'
                  : 'Demo Modu (Örnek Veri)'}
              </EuiBadge>
            </EuiFlexItem>
          </EuiFlexGroup>
        }
        description="Wazuh ve Suricata alarmlarını gruplar, 3-agent araştırma akışıyla kanıtları doğrular ve analist kararını Wazuh Case Management ile ilişkilendirir."
        rightSideItems={[
          <EuiButton
            key="refresh"
            iconType="refresh"
            onClick={() => void loadIncidents()}
            isLoading={loading}
          >
            Yenile
          </EuiButton>,
        ]}
      />

      <EuiPageTemplate.Section>
        {error && (
          <React.Fragment>
            <EuiCallOut title="Bağlantı Uyarısı" color="danger" iconType="alert">
              <p>{error}</p>
            </EuiCallOut>
            <EuiSpacer size="m" />
          </React.Fragment>
        )}

        {summary && (
          <React.Fragment>
            <EuiFlexGroup gutterSize="m">
              <EuiFlexItem>
                <EuiPanel paddingSize="m">
                  <EuiStat
                    title={String(summary.totalRawAlerts)}
                    description="Toplam Ham Alarm"
                    titleColor="default"
                  />
                </EuiPanel>
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiPanel paddingSize="m">
                  <EuiStat
                    title={String(summary.totalIncidents)}
                    description="Gruplanmış Incident"
                    titleColor="primary"
                  />
                </EuiPanel>
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiPanel paddingSize="m">
                  <EuiStat
                    title={`%${summary.noiseReductionPct}`}
                    description="Alarm Gürültü Azaltma"
                    titleColor="success"
                  />
                </EuiPanel>
              </EuiFlexItem>
              <EuiFlexItem>
                <EuiPanel paddingSize="m">
                  <EuiStat
                    title={`${summary.verifiedEvidenceCount}/${summary.totalEvidenceCount}`}
                    description="Otomatik Doğrulanan Kanıt"
                    titleColor="accent"
                  />
                </EuiPanel>
              </EuiFlexItem>
            </EuiFlexGroup>
            <EuiSpacer size="l" />
          </React.Fragment>
        )}

        <EuiTabs>
          <EuiTab
            isSelected={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
          >
            Tümü ({incidents.length})
          </EuiTab>
          <EuiTab
            isSelected={activeTab === 'tp'}
            onClick={() => setActiveTab('tp')}
          >
            True Positive ({summary ? summary.truePositiveCount : 0})
          </EuiTab>
          <EuiTab
            isSelected={activeTab === 'fp'}
            onClick={() => setActiveTab('fp')}
          >
            False Positive ({summary ? summary.falsePositiveCount : 0})
          </EuiTab>
          <EuiTab
            isSelected={activeTab === 'pending'}
            onClick={() => setActiveTab('pending')}
          >
            İnceleniyor ({summary ? summary.pendingCount : 0})
          </EuiTab>
        </EuiTabs>

        <EuiSpacer size="m" />

        {loading && incidents.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <EuiLoadingSpinner size="xl" />
          </div>
        ) : (
          <EuiFlexGroup gutterSize="l" alignItems="flexStart">
            <EuiFlexItem grow={4} style={{ minWidth: '300px' }}>
              {filteredIncidents.length === 0 ? (
                <EuiCallOut title="Kayıt bulunamadı" iconType="questionInCircle">
                  <p>Seçili filtreye uygun incident yok.</p>
                </EuiCallOut>
              ) : (
                filteredIncidents.map((inc) => {
                  const isSelected = selectedIncident?.id === inc.id;
                  const sev = severityMeta(inc.severity);
                  const ver = verdictMeta(inc.verdict);
                  const dec = decisionMeta(inc.analystDecision);

                  return (
                    <React.Fragment key={inc.id}>
                      <EuiPanel
                        paddingSize="m"
                        hasBorder={true}
                        hasShadow={isSelected}
                        color={isSelected ? 'plain' : 'subdued'}
                        style={{
                          cursor: 'pointer',
                          borderLeft: isSelected
                            ? '4px solid #0077CC'
                            : '4px solid transparent',
                        }}
                        onClick={() => setSelectedId(inc.id)}
                      >
                        <EuiFlexGroup
                          alignItems="center"
                          justifyContent="spaceBetween"
                          gutterSize="xs"
                          responsive={false}
                        >
                          <EuiFlexItem grow={false}>
                            <EuiText size="xs" color="subdued">
                              <strong>{inc.id}</strong>
                            </EuiText>
                          </EuiFlexItem>
                          <EuiFlexItem grow={false}>
                            <EuiBadge color={sev.color}>{sev.label}</EuiBadge>
                          </EuiFlexItem>
                        </EuiFlexGroup>

                        <EuiSpacer size="xs" />

                        <EuiTitle size="xs">
                          <h3>{inc.title}</h3>
                        </EuiTitle>

                        <EuiSpacer size="xs" />

                        <EuiText size="xs" color="subdued">
                          <div>
                            <strong>{inc.rawAlertCount} → 1</strong> alarm ·{' '}
                            {inc.host} · {inc.sourceIp}
                          </div>
                        </EuiText>

                        <EuiSpacer size="s" />

                        <EuiFlexGroup
                          gutterSize="xs"
                          wrap={true}
                          responsive={false}
                        >
                          <EuiFlexItem grow={false}>
                            <EuiBadge color={ver.color}>
                              {ver.label} (%{Math.round(inc.confidence * 100)})
                            </EuiBadge>
                          </EuiFlexItem>
                          <EuiFlexItem grow={false}>
                            <EuiBadge color={dec.color}>{dec.label}</EuiBadge>
                          </EuiFlexItem>
                        </EuiFlexGroup>
                      </EuiPanel>
                      <EuiSpacer size="s" />
                    </React.Fragment>
                  );
                })
              )}
            </EuiFlexItem>

            <EuiFlexItem grow={7} style={{ minWidth: '400px' }}>
              {selectedIncident && (
                <EuiPanel paddingSize="l" hasBorder={true}>
                  <EuiFlexGroup
                    alignItems="flexStart"
                    justifyContent="spaceBetween"
                    wrap={true}
                  >
                    <EuiFlexItem grow={true}>
                      <EuiText size="xs" color="subdued">
                        <strong>{selectedIncident.id}</strong> · Anchor Finding:{' '}
                        <code>{selectedIncident.anchorFindingId}</code>
                      </EuiText>
                      <EuiSpacer size="xs" />
                      <EuiTitle size="m">
                        <h2>{selectedIncident.title}</h2>
                      </EuiTitle>
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiFlexGroup gutterSize="xs" responsive={false}>
                        <EuiFlexItem grow={false}>
                          <EuiBadge
                            color={
                              severityMeta(selectedIncident.severity).color
                            }
                          >
                            {severityMeta(selectedIncident.severity).label}
                          </EuiBadge>
                        </EuiFlexItem>
                        <EuiFlexItem grow={false}>
                          <EuiBadge
                            color={verdictMeta(selectedIncident.verdict).color}
                          >
                            {verdictMeta(selectedIncident.verdict).label} · %
                            {Math.round(selectedIncident.confidence * 100)}
                          </EuiBadge>
                        </EuiFlexItem>
                      </EuiFlexGroup>
                    </EuiFlexItem>
                  </EuiFlexGroup>

                  <EuiSpacer size="s" />

                  <EuiText size="s">
                    <p>{selectedIncident.summary}</p>
                  </EuiText>

                  <EuiSpacer size="s" />

                  <EuiFlexGroup gutterSize="xs" wrap={true} responsive={false}>
                    <EuiFlexItem grow={false}>
                      <EuiBadge color="primary">
                        Gruplama: {selectedIncident.rawAlertCount} → 1
                      </EuiBadge>
                    </EuiFlexItem>
                    {selectedIncident.sources.map((src) => (
                      <EuiFlexItem key={src} grow={false}>
                        <EuiBadge color="hollow">{src}</EuiBadge>
                      </EuiFlexItem>
                    ))}
                    {selectedIncident.mitreTechniques.map((tech) => (
                      <EuiFlexItem key={tech} grow={false}>
                        <EuiBadge color="accent">MITRE {tech}</EuiBadge>
                      </EuiFlexItem>
                    ))}
                  </EuiFlexGroup>

                  <EuiSpacer size="m" />

                  <EuiDescriptionList
                    type="inline"
                    compressed={true}
                    columnWidths={[1, 2]}
                    listItems={[
                      {
                        title: 'Hedef Host',
                        description: selectedIncident.host,
                      },
                      {
                        title: 'Kaynak IP',
                        description: selectedIncident.sourceIp,
                      },
                      {
                        title: 'Zaman Aralığı',
                        description: `${formatDateTime(selectedIncident.firstSeen)} → ${formatDateTime(selectedIncident.lastSeen)}`,
                      },
                      {
                        title: 'Gruplama Yöntemi',
                        description: selectedIncident.groupingMethod,
                      },
                      {
                        title: 'Wazuh Case Durumu',
                        description: caseStatusLabel(
                          selectedIncident.caseStatus,
                        ),
                      },
                    ]}
                  />

                  <EuiHorizontalRule margin="l" />

                  <EuiTitle size="s">
                    <h3>Agentic Investigation İzlemesi (3 Agent)</h3>
                  </EuiTitle>
                  <EuiSpacer size="s" />

                  {selectedIncident.agentTrace.map((step, index) => (
                    <React.Fragment key={index}>
                      <EuiPanel
                        paddingSize="s"
                        color="subdued"
                        hasShadow={false}
                        style={{ borderLeft: '3px solid #0077CC' }}
                      >
                        <EuiFlexGroup
                          alignItems="center"
                          justifyContent="spaceBetween"
                          responsive={false}
                        >
                          <EuiFlexItem grow={true}>
                            <EuiText size="s">
                              <strong>
                                {index + 1}. {step.agent}
                              </strong>{' '}
                              <EuiBadge color="hollow">{step.role}</EuiBadge>
                            </EuiText>
                          </EuiFlexItem>
                          <EuiFlexItem grow={false}>
                            <EuiText size="xs" color="subdued">
                              <span>{step.durationMs} ms</span>
                            </EuiText>
                          </EuiFlexItem>
                        </EuiFlexGroup>
                        <EuiSpacer size="xs" />
                        <EuiText size="xs" color="subdued">
                          <code>{step.tool}</code>
                        </EuiText>
                        <EuiSpacer size="xs" />
                        <EuiText size="s">
                          <p>{step.finding}</p>
                        </EuiText>
                      </EuiPanel>
                      <EuiSpacer size="s" />
                    </React.Fragment>
                  ))}

                  <EuiHorizontalRule margin="l" />

                  <EuiTitle size="s">
                    <h3>
                      Doğrulanmış Kanıtlar ({selectedIncident.evidence.length})
                    </h3>
                  </EuiTitle>
                  <EuiSpacer size="s" />

                  {selectedIncident.evidence.map((ev) => (
                    <React.Fragment key={ev.id}>
                      <EuiPanel paddingSize="s" hasBorder={true} hasShadow={false}>
                        <EuiFlexGroup
                          alignItems="center"
                          justifyContent="spaceBetween"
                          gutterSize="s"
                          responsive={false}
                        >
                          <EuiFlexItem grow={false}>
                            <EuiBadge color="hollow">{ev.source}</EuiBadge>
                          </EuiFlexItem>
                          <EuiFlexItem grow={true}>
                            <EuiText size="xs" color="subdued">
                              <code>{ev.sourceIndex}</code> ·{' '}
                              <code>{ev.docId}</code>
                            </EuiText>
                          </EuiFlexItem>
                          <EuiFlexItem grow={false}>
                            <EuiFlexGroup
                              alignItems="center"
                              gutterSize="xs"
                              responsive={false}
                            >
                              <EuiFlexItem grow={false}>
                                <EuiIcon
                                  type="checkInCircleFilled"
                                  color="success"
                                  size="s"
                                />
                              </EuiFlexItem>
                              <EuiFlexItem grow={false}>
                                <EuiText size="xs" color="success">
                                  <span>Doğrulandı</span>
                                </EuiText>
                              </EuiFlexItem>
                            </EuiFlexGroup>
                          </EuiFlexItem>
                        </EuiFlexGroup>
                        <EuiSpacer size="xs" />
                        <EuiText size="s">
                          <div>{ev.summary}</div>
                        </EuiText>
                        <EuiText size="xs" color="subdued">
                          <div>{formatDateTime(ev.timestamp)}</div>
                        </EuiText>
                      </EuiPanel>
                      <EuiSpacer size="xs" />
                    </React.Fragment>
                  ))}

                  <EuiHorizontalRule margin="l" />

                  <EuiFlexGroup
                    alignItems="center"
                    justifyContent="spaceBetween"
                    wrap={true}
                    gutterSize="s"
                  >
                    <EuiFlexItem grow={false}>
                      <EuiFlexGroup gutterSize="s" responsive={false}>
                        <EuiFlexItem grow={false}>
                          <EuiButton
                            color="danger"
                            fill={
                              selectedIncident.analystDecision ===
                              'true_positive'
                            }
                            iconType="alert"
                            isLoading={submitting}
                            onClick={() =>
                              void handleFeedback(
                                selectedIncident.id,
                                'true_positive',
                              )
                            }
                          >
                            True Positive Onayla
                          </EuiButton>
                        </EuiFlexItem>
                        <EuiFlexItem grow={false}>
                          <EuiButton
                            color="success"
                            fill={
                              selectedIncident.analystDecision ===
                              'false_positive'
                            }
                            iconType="checkInCircleFilled"
                            isLoading={submitting}
                            onClick={() =>
                              void handleFeedback(
                                selectedIncident.id,
                                'false_positive',
                              )
                            }
                          >
                            False Positive İşaretle
                          </EuiButton>
                        </EuiFlexItem>
                      </EuiFlexGroup>
                    </EuiFlexItem>
                    <EuiFlexItem grow={false}>
                      <EuiButton
                        iconType="popout"
                        iconSide="right"
                        onClick={openCasesPage}
                      >
                        Wazuh Cases&apos;te Gör
                      </EuiButton>
                    </EuiFlexItem>
                  </EuiFlexGroup>
                </EuiPanel>
              )}
            </EuiFlexItem>
          </EuiFlexGroup>
        )}
      </EuiPageTemplate.Section>
    </EuiPageTemplate>
  );
};
