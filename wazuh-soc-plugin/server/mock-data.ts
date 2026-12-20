import { Incident, IncidentsSummary } from '../common/types';

export function createInitialMockIncidents(): Incident[] {
  return [
    {
      id: 'INC-2026-001',
      title: 'SSH Brute Force & Başarılı Yetkisiz Giriş',
      summary:
        'Dış kaynaklı 198.51.100.42 IP adresinden web-01 sunucusuna 6 dakika içinde 139 başarısız SSH giriş denemesi ve ardından root benzeri svc_ops hesabıyla başarılı oturum tespit edildi.',
      severity: 'critical',
      verdict: 'likely_true_positive',
      confidence: 0.94,
      rawAlertCount: 142,
      sources: ['Wazuh', 'Suricata'],
      host: 'web-01',
      sourceIp: '198.51.100.42',
      targetUser: 'svc_ops',
      mitreTechniques: ['T1110.001', 'T1078'],
      firstSeen: '2026-12-20T16:42:10Z',
      lastSeen: '2026-12-20T16:48:23Z',
      groupingMethod: 'AlertBERT (otomatik pencere) + varlık korelasyonu',
      caseStatus: 'active',
      anchorFindingId: 'fnd_wazuh_9a82e104c1',
      analystDecision: 'pending',
      updatedAt: '2026-12-20T16:49:05Z',
      agentTrace: [
        {
          agent: 'Investigation Coordinator',
          role: 'Planlama',
          tool: 'select_investigation_plan("credential_access")',
          finding:
            '142 ilişkili alarm tek incident altında toplandı; kimlik doğrulama zaman çizelgesi, ağ akışları ve geçmiş sıklık kontrolü planlandı.',
          durationMs: 420,
          status: 'completed',
        },
        {
          agent: 'Log Investigation Agent',
          role: 'Kanıt Toplama',
          tool: 'get_auth_events + get_suricata_flows',
          finding:
            '139 başarısız sshd denemesinin ardından aynı IP adresinden 16:48:04Z zamanında başarılı oturum ve 22/tcp üzerinde yoğun SYN trafiği doğrulandı.',
          durationMs: 1840,
          status: 'completed',
        },
        {
          agent: 'Evidence Verification Agent',
          role: 'Doğrulama',
          tool: 'verify_doc_ids + count_similar_past(30d)',
          finding:
            '4/4 kanıt ID değeri Wazuh Indexer belgeleriyle birebir eşleşti. 198.51.100.42 IP adresi son 30 günde hiç görülmedi; yanlış pozitif olasılığı düşük.',
          durationMs: 960,
          status: 'completed',
        },
      ],
      evidence: [
        {
          id: 'EV-001',
          sourceIndex: 'wazuh-findings-v5-access-management',
          docId: 'fnd_wazuh_9a82e104c1',
          timestamp: '2026-12-20T16:48:04Z',
          source: 'Wazuh',
          summary:
            'sshd: Çoklu başarısız deneme sonrası "svc_ops" için başarılı public-key olmayan parola girişi.',
          verified: true,
        },
        {
          id: 'EV-002',
          sourceIndex: 'wazuh-events-v5-access-management',
          docId: 'evt_wazuh_7c31b009a2',
          timestamp: '2026-12-20T16:42:10Z',
          source: 'Wazuh',
          summary:
            '198.51.100.42 üzerinden invalid user (admin, deploy, ubuntu) deneme serisi başlangıcı.',
          verified: true,
        },
        {
          id: 'EV-003',
          sourceIndex: 'wazuh-findings-v5-network-activity',
          docId: 'fnd_suricata_44e1d20b',
          timestamp: '2026-12-20T16:45:19Z',
          source: 'Suricata',
          summary:
            'ET SCAN Potential SSH Scan / outbound brute force eşleşmesi (port 22/tcp, 118 paket).',
          verified: true,
        },
        {
          id: 'EV-004',
          sourceIndex: 'wazuh-events-v5-system-activity',
          docId: 'evt_wazuh_12fa8d90e3',
          timestamp: '2026-12-20T16:48:23Z',
          source: 'Wazuh',
          summary:
            'Oturum açılışından 19 saniye sonra /etc/passwd ve ~/.ssh dizini okuma girişimi.',
          verified: true,
        },
      ],
    },
    {
      id: 'INC-2026-002',
      title: 'Web Dizin Tarama (dirb) & Webshell Yükleme Girişimi',
      summary:
        '203.0.113.17 adresinden HTTP/80 üzerinde 484 adet otomatik dizin keşif isteği yapıldı; ardından /uploads/cmd.php dosyasına erişim ve şüpheli POST isteği kaydedildi.',
      severity: 'high',
      verdict: 'likely_true_positive',
      confidence: 0.89,
      rawAlertCount: 487,
      sources: ['Wazuh', 'Suricata'],
      host: 'web-01',
      sourceIp: '203.0.113.17',
      targetUser: 'www-data',
      mitreTechniques: ['T1595.003', 'T1505.003'],
      firstSeen: '2026-12-20T15:11:02Z',
      lastSeen: '2026-12-20T15:19:47Z',
      groupingMethod: 'AlertBERT (otomatik pencere) + varlık korelasyonu',
      caseStatus: 'active',
      anchorFindingId: 'fnd_wazuh_65bd019f4e',
      analystDecision: 'pending',
      updatedAt: '2026-12-20T15:21:14Z',
      agentTrace: [
        {
          agent: 'Investigation Coordinator',
          role: 'Planlama',
          tool: 'select_investigation_plan("web_attack")',
          finding:
            '487 yüksek frekanslı web alarmı tek incident olarak gruplandı; HTTP POST içerikleri ve dosya bütünlüğü (FIM) kontrolü başlatıldı.',
          durationMs: 390,
          status: 'completed',
        },
        {
          agent: 'Log Investigation Agent',
          role: 'Kanıt Toplama',
          tool: 'get_ip_activity + get_host_timeline',
          finding:
            '484 adet 404 yanıtından sonra /uploads/ endpoint\'ine 200 dönen POST ve ardından "whoami" parametreli GET isteği bulundu.',
          durationMs: 2110,
          status: 'completed',
        },
        {
          agent: 'Evidence Verification Agent',
          role: 'Doğrulama',
          tool: 'verify_doc_ids + check_contradictions',
          finding:
            '3/3 kanıt ID doğrulandı. Nginx access ve Suricata URI imzası aynı flow üzerinde örtüşüyor; kalıcılık dosyası için analist kontrolü önerilir.',
          durationMs: 880,
          status: 'completed',
        },
      ],
      evidence: [
        {
          id: 'EV-101',
          sourceIndex: 'wazuh-findings-v5-applications',
          docId: 'fnd_wazuh_65bd019f4e',
          timestamp: '2026-12-20T15:18:55Z',
          source: 'Wazuh',
          summary:
            'Nginx: POST /uploads/cmd.php isteği HTTP 200 döndü (payload boyutu 1.8 KB).',
          verified: true,
        },
        {
          id: 'EV-102',
          sourceIndex: 'wazuh-findings-v5-network-activity',
          docId: 'fnd_suricata_88bc14aa',
          timestamp: '2026-12-20T15:19:47Z',
          source: 'Suricata',
          summary:
            'ET WEB_SPECIFIC_APPS PHP Webshell Command Execution girişimi tespit edildi.',
          verified: true,
        },
        {
          id: 'EV-103',
          sourceIndex: 'wazuh-events-v5-applications',
          docId: 'evt_wazuh_3d12aa9012',
          timestamp: '2026-12-20T15:11:02Z',
          source: 'Wazuh',
          summary:
            'User-Agent "dirb/2.22" ile 484 dizin tarama isteği (%99.4 HTTP 404).',
          verified: true,
        },
      ],
    },
    {
      id: 'INC-2026-003',
      title: 'Zamanlanmış İç Ağ Yedekleme Taraması',
      summary:
        'İç ağdaki 10.0.1.25 yedekleme sunucusu, her gün 03:00 saat aralığında gözlenen düzenli SMB/NFS bağlantı taramasını tekrarladı. Yetkisiz erişim veya anomali bulunmadı.',
      severity: 'low',
      verdict: 'likely_false_positive',
      confidence: 0.91,
      rawAlertCount: 96,
      sources: ['Suricata'],
      host: 'db-01',
      sourceIp: '10.0.1.25',
      mitreTechniques: ['T1046'],
      firstSeen: '2026-12-20T03:00:05Z',
      lastSeen: '2026-12-20T03:04:12Z',
      groupingMethod: 'AlertBERT (otomatik pencere) + baseline eşleşmesi',
      caseStatus: 'acknowledged',
      anchorFindingId: 'fnd_suricata_10fe3349',
      analystDecision: 'pending',
      updatedAt: '2026-12-20T03:06:00Z',
      agentTrace: [
        {
          agent: 'Investigation Coordinator',
          role: 'Planlama',
          tool: 'select_investigation_plan("network_scan")',
          finding:
            '96 iç ağ Suricata uyarısı gruplandı; geçmiş 30 günlük baseline karşılaştırması eklendi.',
          durationMs: 310,
          status: 'completed',
        },
        {
          agent: 'Log Investigation Agent',
          role: 'Kanıt Toplama',
          tool: 'count_similar_past(30d) + get_suricata_flows',
          finding:
            'Aynı kaynak IP (10.0.1.25) son 30 günün 28\'inde 03:00–03:05 penceresinde aynı portu taramış.',
          durationMs: 1120,
          status: 'completed',
        },
        {
          agent: 'Evidence Verification Agent',
          role: 'Doğrulama',
          tool: 'verify_doc_ids + check_auth_correlation',
          finding:
            '2/2 kanıt ID doğrulandı. İlgili saatte başarısız kimlik doğrulama veya veri dışarı sızma bulgusu yok.',
          durationMs: 640,
          status: 'completed',
        },
      ],
      evidence: [
        {
          id: 'EV-201',
          sourceIndex: 'wazuh-findings-v5-network-activity',
          docId: 'fnd_suricata_10fe3349',
          timestamp: '2026-12-20T03:00:05Z',
          source: 'Suricata',
          summary:
            'İç ağ 10.0.1.25 -> 10.0.2.21 port 445/2049 hızlı bağlantı kontrolü.',
          verified: true,
        },
        {
          id: 'EV-202',
          sourceIndex: 'wazuh-events-v5-network-activity',
          docId: 'evt_suricata_91bc08d2',
          timestamp: '2026-12-20T03:04:12Z',
          source: 'Suricata',
          summary:
            'Bağlantı akışı normal FIN ile sonlandı; yüksek hacimli egress trafiği görülmedi.',
          verified: true,
        },
      ],
    },
  ];
}

export function computeSummary(incidents: Incident[]): IncidentsSummary {
  const totalRawAlerts = incidents.reduce(
    (acc, inc) => acc + inc.rawAlertCount,
    0,
  );
  const totalIncidents = incidents.length;
  const noiseReductionPct =
    totalRawAlerts > 0
      ? Number(
          (((totalRawAlerts - totalIncidents) / totalRawAlerts) * 100).toFixed(
            1,
          ),
        )
      : 0;
  const totalEvidenceCount = incidents.reduce(
    (acc, inc) => acc + inc.evidence.length,
    0,
  );
  const verifiedEvidenceCount = incidents.reduce(
    (acc, inc) => acc + inc.evidence.filter((e) => e.verified).length,
    0,
  );

  return {
    totalRawAlerts,
    totalIncidents,
    noiseReductionPct,
    verifiedEvidenceCount,
    totalEvidenceCount,
    truePositiveCount: incidents.filter(
      (i) =>
        i.analystDecision === 'true_positive' ||
        (i.analystDecision === 'pending' && i.verdict === 'likely_true_positive'),
    ).length,
    falsePositiveCount: incidents.filter(
      (i) =>
        i.analystDecision === 'false_positive' ||
        (i.analystDecision === 'pending' &&
          i.verdict === 'likely_false_positive'),
    ).length,
    pendingCount: incidents.filter((i) => i.analystDecision === 'pending')
      .length,
  };
}
