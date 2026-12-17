// SAMPLE DATA. Alerts, scores and SHAP values are written by hand.
// The explanations of INC-0042 and INC-0041 are unedited output of the local model
// (backend repo, backend/llm/m6_demo.py).
import inc42 from "./data/ml_ssh_bruteforce.json";
import inc41 from "./data/nlp_webshell.json";
import en42 from "./data/ml_ssh_bruteforce_en.json";
import tr42 from "./data/ml_ssh_bruteforce_tr.json";
import en41 from "./data/nlp_webshell_en.json";
import tr41 from "./data/nlp_webshell_tr.json";

export const THETA = 0.65;

const evt = (ref, time, source_tool, rule_level, rule_description, count, text) =>
  ({ ref, ts_utc: `2022-01-14T${time}Z`, source_tool, rule_level, rule_description, count, text });
const shap = (ref, feature, value, s) => ({ ref, feature, value, shap: s });

export const INCIDENTS = [
  { ...inc42, rule_severity: "critical" },
  { ...inc41, rule_severity: "high" },
  {
    incident_id: "INC-0040", host: "intranet-02", path: "ML", risk_score: 0.811, threshold: THETA, rule_severity: "high",
    alerts: [
      evt("EVT-1", "09:40:12", "wazuh", 10, "Three failed attempts to run sudo", 5, "sudo: pam_unix(sudo:auth): authentication failure; user=jdoe"),
      evt("EVT-2", "09:51:30", "wazuh", 8, "First time user executed sudo", 1, "sudo: jdoe : TTY=pts/1 ; USER=root ; COMMAND=/usr/bin/id"),
    ],
    attributions: [
      shap("SHAP-1", "wazuh_rule_level", 10, 0.38), shap("SHAP-2", "rule_cnt_host_5m", 5, 0.22),
      shap("SHAP-3", "host_cnt_5m", 6, 0.09), shap("SHAP-4", "full_log_len", 84, -0.08),
    ],
    attack_entries: [{ id: "T1548", name: "Abuse Elevation Control Mechanism" }],
  },
  {
    incident_id: "INC-0039", host: "web-srv-02", path: "ML", risk_score: 0.774, threshold: THETA, rule_severity: "medium",
    alerts: [
      evt("EVT-1", "09:12:03", "suricata", 6, "WordPress login page enumeration", 11, "GET /wp-login.php HTTP/1.1 200"),
      evt("EVT-2", "09:13:41", "wazuh", 6, "Multiple web server 400 error codes", 3, "GET /wp-content/plugins/ HTTP/1.1 403"),
    ],
    attributions: [
      shap("SHAP-1", "host_cnt_5m", 14, 0.33), shap("SHAP-2", "src_ip_cnt_5m", 14, 0.18),
      shap("SHAP-3", "wazuh_rule_level", 6, 0.07), shap("SHAP-4", "full_log_len", 84, -0.05),
    ],
    attack_entries: [{ id: "T1595", name: "Active Scanning" }],
  },
  {
    incident_id: "INC-0038", host: "mail-01", path: "ML", risk_score: 0.702, threshold: THETA, rule_severity: "medium",
    alerts: [evt("EVT-1", "08:47:55", "suricata", 3, "Suricata: possible service version scan", 5, "TCP 203.0.113.12:41822 -> 198.51.100.24:25")],
    attributions: [
      shap("SHAP-1", "src_ip_unique_dst_ports_5m", 18, 0.31), shap("SHAP-2", "src_ip_cnt_5m", 5, 0.11),
      shap("SHAP-3", "wazuh_rule_level", 3, -0.04),
    ],
    attack_entries: [{ id: "T1046", name: "Network Service Discovery" }],
  },
];

export const EXPLANATIONS = {
  "INC-0042": { en: en42, tr: tr42 },
  "INC-0041": { en: en41, tr: tr41 },
};

// Expands grouped records into single alert rows (for example 25 failed logins = 25 rows).
export const ALERTS = INCIDENTS.flatMap((inc) => {
  let n = 0;
  return inc.alerts.flatMap((a) =>
    Array.from({ length: a.count }, (_, i) => {
      const drop = 0.004 * n++;
      return {
        event_id: `${inc.incident_id.slice(4)}-${String(n).padStart(3, "0")}`,
        ts_utc: new Date(Date.parse(a.ts_utc) + i * 7000).toISOString(),
        host: inc.host, source_tool: a.source_tool, rule_description: a.rule_description,
        risk_score: Math.max(inc.path === "ML" ? THETA : 0, inc.risk_score - drop),
        text_prob: inc.text_finding ? inc.text_finding.text_prob : null,
        path: inc.path, severity: inc.rule_severity, incident_id: inc.incident_id, ref: a.ref,
      };
    }));
});
