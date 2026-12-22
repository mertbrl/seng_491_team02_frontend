import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  EuiAccordion,
  EuiBadge,
  EuiButton,
  EuiCallOut,
  EuiDescriptionList,
  EuiFieldSearch,
  EuiFlexGroup,
  EuiFlexItem,
  EuiHorizontalRule,
  EuiIcon,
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
import type {
  AlertItem,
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
import { IncidentChatBox } from './IncidentChatBox';

interface InvestigationsAppProps {
  core: CoreStart;
}

type FilterTab = 'all' | 'tp' | 'fp' | 'pending';
type DetailTab = 'overview' | 'alerts' | 'chat';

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
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [submitting, setSubmitting] = useState(false);
  const [investigatingId, setInvestigatingId] = useState<string | null>(null);
  const [grouping, setGrouping] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [alertSearch, setAlertSearch] = useState('');
  const [alertSourceFilter, setAlertSourceFilter] = useState<'ALL' | 'Wazuh' | 'Suricata'>('ALL');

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

  useEffect(() => {
    if (!selectedIncident) {
      setAlerts([]);
      return;
    }
    let cancelled = false;
    setAlertsLoading(true);
    void core.http
      .get<{ alerts: AlertItem[] }>(
        `/api/soc_investigations/incidents/${encodeURIComponent(selectedIncident.id)}/alerts`,
      )
      .then((res) => {
        if (!cancelled) {
          setAlerts(res.alerts || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAlerts([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAlertsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [core.http, selectedIncident?.id]);

  const filteredAlerts = useMemo(() => {
    const q = alertSearch.trim().toLowerCase();
    return alerts.filter((a) => {
      if (alertSourceFilter !== 'ALL' && a.source !== alertSourceFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        a.title.toLowerCase().includes(q) ||
        a.original.toLowerCase().includes(q) ||
        a.alertId.toLowerCase().includes(q) ||
        (a.user || '').toLowerCase().includes(q)
      );
    });
  }, [alerts, alertSearch, alertSourceFilter]);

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

  const handleGroupAlerts = useCallback(async () => {
    setGrouping(true);
    setError(null);
    setActionNotice(null);
    try {
      const res = await core.http.post<{
        incidentCount?: number;
        mergedCount?: number;
        mergeConflicts?: number;
      }>('/api/soc_investigations/grouping/run');
      const mergedPart =
        res.mergedCount && res.mergedCount > 0
          ? `, ${res.mergedCount} birleştirildi`
          : '';
      const conflictPart =
        res.mergeConflicts && res.mergeConflicts > 0
          ? `, ${res.mergeConflicts} çelişki uyarısı`
          : '';
      setActionNotice(
        `Gruplama tamamlandı: ${res.incidentCount ?? 0} aktif incident${mergedPart}${conflictPart}.`,
      );
      await loadIncidents();
    } catch (err) {
      setError(`Alarmlar gruplanamadı: ${String(err)}`);
    } finally {
      setGrouping(false);
    }
  }, [core.http, loadIncidents]);

  const handleInvestigate = useCallback(
    async (id: string) => {
      setInvestigatingId(id);
      setError(null);
      setActionNotice(null);
      try {
        const res = await core.http.post<{
          incident: Incident;
          mode?: string;
          model?: string | null;
          verifiedEvidenceCount?: number;
          rejectedHallucinatedDocIds?: string[];
        }>(
          `/api/soc_investigations/incidents/${encodeURIComponent(id)}/investigate`,
        );
        if (res.incident) {
          setIncidents((prev) =>
            prev.map((inc) => (inc.id === id ? res.incident : inc)),
          );
        }
        const label = res.model || res.mode || 'LLM';
        const verifiedCnt =
          res.verifiedEvidenceCount ?? res.incident?.evidence?.length ?? 0;
        const rejCnt = res.rejectedHallucinatedDocIds?.length ?? 0;
        setActionNotice(
          `${label} ile 3-agent inceleme tamamlandı (${verifiedCnt} doğrulanmış kanıt${rejCnt > 0 ? `, ${rejCnt} uydurma docId reddedildi` : ''}).`,
        );
        await loadIncidents();
      } catch (err) {
        setError(`AI inceleme başarısız (${id}): ${String(err)}`);
      } finally {
        setInvestigatingId(null);
      }
    },
    [core.http, loadIncidents],
  );

  const openCasesPage = useCallback(() => {
    const base = core.http.basePath.get() || '';
    window.location.href = `${base}/app/wazuh#/overview/?tab=case-management`;
  }, [core.http.basePath]);

  return (
    <div
      style={{
        padding: '20px 24px 36px 24px',
        maxWidth: '1560px',
        margin: '0 auto',
      }}
    >
      <EuiFlexGroup
        alignItems="center"
        justifyContent="spaceBetween"
        wrap={true}
        gutterSize="m"
      >
        <EuiFlexItem grow={true}>
          <EuiFlexGroup alignItems="center" gutterSize="m" responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiIcon type="inspect" size="xl" color="primary" />
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiTitle size="l">
                <h1>SOC Investigations</h1>
              </EuiTitle>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiBadge color={mode === 'proxy' ? 'success' : 'accent'}>
                {mode === 'proxy'
                  ? 'Canlı FastAPI Backend'
                  : 'Demo Modu (Örnek Veri)'}
              </EuiBadge>
            </EuiFlexItem>
          </EuiFlexGroup>
          <EuiSpacer size="xs" />
          <EuiText size="s" color="subdued">
            <p>
              İlişkili Wazuh ve Suricata alarmlarını tek olayda toplar, TP/FP
              önceliklendirmesi yapar, tek tek alarmları ve AI asistan sohbetini
              aynı ekranda sunar.
            </p>
          </EuiText>
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiFlexGroup gutterSize="s" responsive={false}>
            <EuiFlexItem grow={false}>
              <EuiButton
                iconType="merge"
                onClick={() => void handleGroupAlerts()}
                isLoading={grouping}
              >
                Alarmları Grupla
              </EuiButton>
            </EuiFlexItem>
            <EuiFlexItem grow={false}>
              <EuiButton
                iconType="refresh"
                onClick={() => void loadIncidents()}
                isLoading={loading}
              >
                Yenile
              </EuiButton>
            </EuiFlexItem>
          </EuiFlexGroup>
        </EuiFlexItem>
      </EuiFlexGroup>

      <EuiHorizontalRule margin="m" />

      <div>
        {error && (
          <React.Fragment>
            <EuiCallOut title="Bağlantı Uyarısı" color="danger" iconType="alert">
              <p>{error}</p>
            </EuiCallOut>
            <EuiSpacer size="m" />
          </React.Fragment>
        )}

        {actionNotice && (
          <React.Fragment>
            <EuiCallOut
              title={actionNotice}
              color="primary"
              iconType="checkInCircleFilled"
              size="s"
            />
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
                    description="Doğrulanan Kanıt"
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
            Karar Bekleyen ({summary ? summary.pendingCount : 0})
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
                            <strong>{inc.rawAlertCount} alarm</strong> ·{' '}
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
                      </EuiPanel>
                      <EuiSpacer size="s" />
                    </React.Fragment>
                  );
                })
              )}
            </EuiFlexItem>

            <EuiFlexItem grow={7} style={{ minWidth: '420px' }}>
              {selectedIncident && (
                <EuiPanel paddingSize="l" hasBorder={true}>
                  <EuiFlexGroup
                    alignItems="flexStart"
                    justifyContent="spaceBetween"
                    wrap={true}
                  >
                    <EuiFlexItem grow={true}>
                      <EuiText size="xs" color="subdued">
                        <strong>{selectedIncident.id}</strong> · Hedef:{' '}
                        <code>{selectedIncident.host}</code> · Kaynak IP:{' '}
                        <code>{selectedIncident.sourceIp}</code>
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

                  <EuiSpacer size="m" />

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
                            size="s"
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
                            size="s"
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
                      <EuiFlexGroup gutterSize="s" responsive={false}>
                        <EuiFlexItem grow={false}>
                          <EuiButton
                            size="s"
                            color="accent"
                            fill={true}
                            iconType="bolt"
                            isLoading={investigatingId === selectedIncident.id}
                            onClick={() =>
                              void handleInvestigate(selectedIncident.id)
                            }
                          >
                            AI İncele
                          </EuiButton>
                        </EuiFlexItem>
                        <EuiFlexItem grow={false}>
                          <EuiButton
                            size="s"
                            color="primary"
                            fill={detailTab === 'chat'}
                            iconType="inspect"
                            onClick={() => setDetailTab('chat')}
                          >
                            AI&apos;ya Sor
                          </EuiButton>
                        </EuiFlexItem>
                        <EuiFlexItem grow={false}>
                          <EuiButton
                            size="s"
                            iconType="popout"
                            iconSide="right"
                            onClick={openCasesPage}
                          >
                            Wazuh Cases&apos;te Gör
                          </EuiButton>
                        </EuiFlexItem>
                      </EuiFlexGroup>
                    </EuiFlexItem>
                  </EuiFlexGroup>

                  <EuiSpacer size="m" />

                  <EuiTabs>
                    <EuiTab
                      isSelected={detailTab === 'overview'}
                      onClick={() => setDetailTab('overview')}
                    >
                      Özet &amp; Kanıtlar
                    </EuiTab>
                    <EuiTab
                      isSelected={detailTab === 'alerts'}
                      onClick={() => setDetailTab('alerts')}
                    >
                      Alarmlar ({alerts.length || selectedIncident.rawAlertCount})
                    </EuiTab>
                    <EuiTab
                      isSelected={detailTab === 'chat'}
                      onClick={() => setDetailTab('chat')}
                    >
                      AI Sohbet
                    </EuiTab>
                  </EuiTabs>

                  <EuiSpacer size="m" />

                  {detailTab === 'overview' && (
                    <div>
                      {selectedIncident.mergeConflictWarning && (
                        <React.Fragment>
                          <EuiCallOut
                            title="Otomatik Birleştirme Durduruldu"
                            color="danger"
                            iconType="alert"
                            size="s"
                          >
                            <p>
                              {selectedIncident.mergeConflictReason ||
                                'Örtüşen incident kayıtlarında çelişkili analist kararları var.'}
                            </p>
                          </EuiCallOut>
                          <EuiSpacer size="s" />
                        </React.Fragment>
                      )}
                      {selectedIncident.mixedClusterWarning && (
                        <React.Fragment>
                          <EuiCallOut
                            title="Karışık Küme Uyarısı"
                            color="warning"
                            iconType="alert"
                            size="s"
                          >
                            <p>
                              {selectedIncident.mixedClusterReason ||
                                'Kümede farklı tipte alarmlar bir arada olabilir.'}
                            </p>
                          </EuiCallOut>
                          <EuiSpacer size="s" />
                        </React.Fragment>
                      )}
                      <EuiCallOut
                        title={
                          selectedIncident.verdict === 'likely_true_positive'
                            ? `AI Değerlendirmesi: Gerçek Saldırı İhtimali Yüksek (%${Math.round(selectedIncident.confidence * 100)})`
                            : selectedIncident.verdict === 'likely_false_positive'
                              ? `AI Değerlendirmesi: Yanlış Alarm (False Positive) İhtimali Yüksek (%${Math.round(selectedIncident.confidence * 100)})`
                              : 'AI Değerlendirmesi: Analist İncelemesi Önerilir'
                        }
                        color={
                          selectedIncident.verdict === 'likely_true_positive'
                            ? 'danger'
                            : selectedIncident.verdict === 'likely_false_positive'
                              ? 'success'
                              : 'warning'
                        }
                        iconType={
                          selectedIncident.verdict === 'likely_false_positive'
                            ? 'checkInCircleFilled'
                            : 'alert'
                        }
                      >
                        <p>{selectedIncident.summary}</p>
                      </EuiCallOut>

                      <EuiSpacer size="m" />

                      <EuiFlexGroup gutterSize="xs" wrap={true} responsive={false}>
                        <EuiFlexItem grow={false}>
                          <EuiBadge color="primary">
                            {selectedIncident.rawAlertCount} alarm → 1 incident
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
                        {selectedIncident.mergedFrom &&
                          selectedIncident.mergedFrom.length > 0 && (
                            <EuiFlexItem grow={false}>
                              <EuiBadge color="hollow">
                                Birleştirilen:{' '}
                                {selectedIncident.mergedFrom.join(', ')}
                              </EuiBadge>
                            </EuiFlexItem>
                          )}
                      </EuiFlexGroup>

                      <EuiSpacer size="m" />

                      <EuiDescriptionList
                        type="inline"
                        compressed={true}
                        columnWidths={[1, 2]}
                        listItems={[
                          {
                            title: 'Zaman Aralığı',
                            description: `${formatDateTime(selectedIncident.firstSeen)} → ${formatDateTime(selectedIncident.lastSeen)}`,
                          },
                          {
                            title: 'Wazuh Case Durumu',
                            description: caseStatusLabel(
                              selectedIncident.caseStatus,
                            ),
                          },
                          {
                            title: 'Anchor Finding',
                            description: selectedIncident.anchorFindingId,
                          },
                        ]}
                      />

                      <EuiHorizontalRule margin="l" />

                      <EuiTitle size="s">
                        <h3>
                          Öne Çıkan Doğrulanmış Kanıtlar (
                          {selectedIncident.evidence.length})
                        </h3>
                      </EuiTitle>
                      <EuiSpacer size="s" />

                      {selectedIncident.evidence.map((ev) => (
                        <React.Fragment key={ev.id}>
                          <EuiPanel
                            paddingSize="s"
                            hasBorder={true}
                            hasShadow={false}
                          >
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
                                  <code>{ev.docId}</code> ·{' '}
                                  {formatDateTime(ev.timestamp)}
                                </EuiText>
                              </EuiFlexItem>
                              <EuiFlexItem grow={false}>
                                <EuiIcon
                                  type="checkInCircleFilled"
                                  color="success"
                                  size="s"
                                />
                              </EuiFlexItem>
                            </EuiFlexGroup>
                            <EuiSpacer size="xs" />
                            <EuiText size="s">
                              <div>{ev.summary}</div>
                            </EuiText>
                          </EuiPanel>
                          <EuiSpacer size="xs" />
                        </React.Fragment>
                      ))}

                      <EuiSpacer size="m" />

                      <EuiAccordion
                        id={`trace-${selectedIncident.id}`}
                        buttonContent={
                          <EuiText size="xs" color="subdued">
                            <strong>
                              Arka Plan Araştırma Süreci (
                              {selectedIncident.agentTrace.length} adım — isteğe
                              bağlı teknik detay)
                            </strong>
                          </EuiText>
                        }
                        paddingSize="s"
                      >
                        {selectedIncident.agentTrace.map((step, index) => (
                          <div
                            key={index}
                            style={{
                              padding: '8px',
                              marginBottom: '6px',
                              borderRadius: '4px',
                              backgroundColor: '#F5F7FA',
                              borderLeft: '3px solid #0077CC',
                            }}
                          >
                            <EuiText size="xs">
                              <strong>
                                {index + 1}. {step.agent}
                              </strong>{' '}
                              ({step.durationMs} ms) — <code>{step.tool}</code>
                              <div style={{ marginTop: '2px' }}>
                                {step.finding}
                              </div>
                            </EuiText>
                          </div>
                        ))}
                      </EuiAccordion>
                    </div>
                  )}

                  {detailTab === 'alerts' && (
                    <div>
                      <EuiFlexGroup
                        gutterSize="s"
                        alignItems="center"
                        responsive={false}
                      >
                        <EuiFlexItem grow={true}>
                          <EuiFieldSearch
                            fullWidth={true}
                            compressed={true}
                            placeholder="Alarmlarda ara (kural, log, kullanıcı, docId)..."
                            value={alertSearch}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                              setAlertSearch(e.target.value)
                            }
                          />
                        </EuiFlexItem>
                        <EuiFlexItem grow={false}>
                          <EuiFlexGroup gutterSize="xs" responsive={false}>
                            {(['ALL', 'Wazuh', 'Suricata'] as const).map(
                              (src) => (
                                <EuiFlexItem key={src} grow={false}>
                                  <EuiButton
                                    size="s"
                                    fill={alertSourceFilter === src}
                                    onClick={() => setAlertSourceFilter(src)}
                                  >
                                    {src === 'ALL' ? 'Tümü' : src}
                                  </EuiButton>
                                </EuiFlexItem>
                              ),
                            )}
                          </EuiFlexGroup>
                        </EuiFlexItem>
                      </EuiFlexGroup>

                      <EuiSpacer size="s" />

                      {alertsLoading ? (
                        <div style={{ textAlign: 'center', padding: '24px 0' }}>
                          <EuiLoadingSpinner size="l" />
                        </div>
                      ) : (
                        <div style={{ maxHeight: '460px', overflowY: 'auto' }}>
                          <EuiText size="xs" color="subdued">
                            <p>
                              Toplam <strong>{filteredAlerts.length}</strong>{' '}
                              tekil alarm gösteriliyor.
                            </p>
                          </EuiText>
                          <EuiSpacer size="xs" />
                          {filteredAlerts.map((a) => {
                            const sev = severityMeta(a.severity);
                            return (
                              <React.Fragment key={a.alertId}>
                                <EuiPanel
                                  paddingSize="s"
                                  hasBorder={true}
                                  hasShadow={false}
                                >
                                  <EuiFlexGroup
                                    alignItems="center"
                                    justifyContent="spaceBetween"
                                    gutterSize="xs"
                                    responsive={false}
                                  >
                                    <EuiFlexItem grow={false}>
                                      <EuiBadge color={sev.color}>
                                        {sev.label}
                                      </EuiBadge>
                                    </EuiFlexItem>
                                    <EuiFlexItem grow={false}>
                                      <EuiBadge color="hollow">
                                        {a.source}
                                      </EuiBadge>
                                    </EuiFlexItem>
                                    <EuiFlexItem grow={true}>
                                      <EuiText size="xs">
                                        <strong>{a.title}</strong>
                                      </EuiText>
                                    </EuiFlexItem>
                                    <EuiFlexItem grow={false}>
                                      <EuiText size="xs" color="subdued">
                                        <span>{formatDateTime(a.timestamp)}</span>
                                      </EuiText>
                                    </EuiFlexItem>
                                  </EuiFlexGroup>
                                  <EuiSpacer size="xs" />
                                  <div
                                    style={{
                                      fontFamily: 'monospace',
                                      fontSize: '11px',
                                      color: '#343741',
                                      backgroundColor: '#F5F7FA',
                                      padding: '6px 8px',
                                      borderRadius: '4px',
                                      wordBreak: 'break-all',
                                    }}
                                  >
                                    {a.original || a.title}
                                  </div>
                                  <EuiSpacer size="xs" />
                                  <EuiText size="xs" color="subdued">
                                    <span>
                                      docId: <code>{a.alertId}</code>
                                      {a.user ? ` · user: ${a.user}` : ''}
                                      {a.destPort ? ` · port: ${a.destPort}` : ''}
                                    </span>
                                  </EuiText>
                                </EuiPanel>
                                <EuiSpacer size="xs" />
                              </React.Fragment>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {detailTab === 'chat' && (
                    <IncidentChatBox core={core} incident={selectedIncident} />
                  )}
                </EuiPanel>
              )}
            </EuiFlexItem>
          </EuiFlexGroup>
        )}
      </div>
    </div>
  );
};
