// Agentic investigation screens: what the agent searched, what it found, what it concluded.
// Data: real AIT-ADS incidents (backend/investigation/real_run.py) and the SYNTHETIC scenario
// (backend/investigation/scenario.py). Reports in both are real Foundation-Sec-8B output.
import React, { useState } from "react";
import data from "./data/investigations.json";
import real from "./data/real_investigations.json";

const ALL = [...real.incidents, ...data.incidents];
const count = (i) => i.total_alerts ?? i.alert_ids.length;
const Truth = ({ inc }) => inc.truth_text ? <span className="muted">{inc.truth_text}</span> : <Verdict v={inc.truth} small />;

const time = (iso) => iso.slice(11, 19);
const MODES = [["investigation", "With investigation"], ["alerts_only", "Alerts only"]];
const TOOL_NAMES = {
  auth_events: "Auth log", auth_lines_with_ip: "Auth log lines with IP", web_requests_by_ip: "Web requests by IP",
  network_flows_by_ip: "Network flows by IP", dns_queries_by_ip: "DNS queries by IP", search_text: "Auth log text search",
};

const Verdict = ({ v, small }) => <span className={`verdict v-${v}${small ? " sm" : ""}`}>{v}</span>;

function Table({ incidents, truthHead }) {
  return (
    <div className="tablewrap">
      <table>
        <thead><tr><th>Incident</th><th>Hosts</th><th className="num">Alerts</th><th>Time (UTC)</th>
          <th>Alerts only</th><th>With investigation</th><th>Searches</th><th>{truthHead}</th></tr></thead>
        <tbody>{incidents.map((i) => {
          const inv = i.runs.investigation;
          return (
            <tr key={i.incident_id} onClick={() => { location.hash = `#/investigations/${i.incident_id}`; }}>
              <td><a href={`#/investigations/${i.incident_id}`}>{i.incident_id}</a></td>
              <td><small>{i.hosts.slice(0, 3).join(", ")}{i.hosts.length > 3 ? ` +${i.hosts.length - 3}` : ""}</small></td>
              <td className="num">{count(i).toLocaleString()}</td>
              <td className="mono">{i.start.slice(5, 10)} {time(i.start)}–{time(i.end)}</td>
              <td><Verdict v={i.runs.alerts_only.report.verdict} small /></td>
              <td><Verdict v={inv.report.verdict} small /></td>
              <td className="num">{inv.steps.length}</td>
              <td><Truth inc={i} /></td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}

export function InvestigationList() {
  const L = real.loading;
  return (
    <>
      <h1>Investigations</h1>
      <p className="lede">Alerts grouped by shared source IPs and hosts, then investigated by a local agent that searches the logs.</p>

      <h2>Real data: AIT-ADS, russellmitchell</h2>
      <p className="note">{real.note}</p>
      <p className="note">{L.read.toLocaleString()} alerts read; {(L.suricata_fast_log_copies + L.mail_info_copies + L.other_duplicates).toLocaleString()} were
        copies (Suricata alerts arrive twice, mail logs are written twice), {L.kept.toLocaleString()} kept.</p>
      <div className="tablewrap">
        <table>
          <thead><tr><th>Grouping method</th><th className="num">Groups</th><th className="num">To open</th>
            <th className="num">Background merged into attack groups</th><th className="num">Campaign F1</th></tr></thead>
          <tbody>{real.methods.map((m) => (
            <tr key={m.method}><td>{m.method}</td><td className="num">{m.groups.toLocaleString()}</td>
              <td className="num"><b>{m.groups_to_investigate.toLocaleString()}</b></td>
              <td className="num">{m.background_alerts_merged_into_them.toLocaleString()}</td>
              <td className="num">{m.campaign.f1.toFixed(3)}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <p className="note">"Routine muted": four signatures that fire in at least half of all hours (ClamAV updates, mail logins,
        two TLS warnings) are kept but never linked. Found without labels. Truth comes from attack-phase time windows only.</p>
      <Table incidents={real.incidents} truthHead="Label (time window)" />

      <h2>Synthetic scenario</h2>
      <p className="warn">The three incidents and their logs were generated for testing; only the reports are real model output.</p>
      <Table incidents={data.incidents} truthHead="Scenario truth" />
      <p className="note">Both verdict columns come from the same model and prompt; "Alerts only" skips the log searches.
        Six incidents are a smoke test, not a measurement.</p>
    </>
  );
}

export function InvestigationDetail({ id }) {
  const inc = ALL.find((i) => i.incident_id === id);
  const [mode, setMode] = useState("investigation");
  const [active, setActive] = useState(null);
  if (!inc) return <p className="note">Investigation {id} was not found. <a href="#/investigations">Back</a></p>;
  const run = inc.runs[mode];
  const r = run.report;
  const show = (ref) => { setActive(ref); document.getElementById(ref)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  const Ref = ({ id: ref }) => (
    <button className={`chip ${active === ref ? "on" : ""}`} onMouseEnter={() => setActive(ref)} onMouseLeave={() => setActive(null)}
      onFocus={() => setActive(ref)} onClick={() => show(ref)}>{ref}</button>
  );
  const hover = (ref) => ({ id: ref, className: active === ref ? "on" : "", onMouseEnter: () => setActive(ref), onMouseLeave: () => setActive(null) });

  return (
    <>
      <p className="crumb"><a href="#/investigations">Investigations</a> / {id}</p>
      <header className="head">
        <h1>{id}</h1><span>{inc.hosts.length} host{inc.hosts.length > 1 ? "s" : ""}</span><span>{count(inc).toLocaleString()} alerts</span>
        <span className="mono">{inc.start.slice(0, 10)} {time(inc.start)}–{time(inc.end)} UTC</span>
        <span className="muted">{inc.truth_text ? "Label: " : "Scenario truth: "}<Truth inc={inc} /></span>
      </header>

      <div className="split">
        <div className="pane">
          <section>
            <h2>Why these alerts were grouped</h2>
            <ul className="reasons">{inc.correlation_reasons.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
          <section>
            <h2>Alerts {inc.total_alerts && <span className="muted">(first and last of each signature, {inc.alert_ids.length} of {count(inc).toLocaleString()})</span>}</h2>
            <ol className="events">{inc.alerts.map((a) => (
              <li key={a.alert_id} {...hover(a.alert_id)}>
                <div><b className="mono">{a.alert_id}</b><span className="mono">{time(a.ts)}</span><b>{a.description}</b>
                  <span className="muted">{a.source}, level {a.level}{a.src_ip ? `, from ${a.src_ip}` : ""}</span></div>
                {a.log && <code>{a.log}</code>}
              </li>
            ))}</ol>
          </section>
          <section>
            <h2>Agent searches {mode === "alerts_only" && <span className="muted">(none in this mode)</span>}</h2>
            <ol className="ledger">{run.steps.map((s, n) => (
              <li key={n}>
                <div><b>{TOOL_NAMES[s.tool] ?? s.tool}</b><code>{Object.values(s.args).join(", ")}</code>
                  <span className={`res res-${s.result}`}>{s.result === "found" ? `${s.rows} of ${s.total} rows` : s.result}</span></div>
                {s.error && <p className="muted">{s.error}</p>}
                {s.result === "empty" && <p className="muted">Nothing found. Weak evidence: it does not prove the activity did not happen.</p>}
              </li>
            ))}</ol>
          </section>
          {Object.keys(run.evidence).length > 0 && (
            <section>
              <h2>Log rows the agent saw</h2>
              <ol className="events">{Object.entries(run.evidence).map(([ref, row]) => (
                <li key={ref} {...hover(ref)}>
                  <div><b className="mono">{ref}</b><span className="mono">{time(row.ts)}</span><span className="muted">{row.host ?? ""}</span></div>
                  <code>{row.line ?? [row.method, row.path, row.status, row.query, row.src_ip && `${row.src_ip} → ${row.dest_ip ?? ""}:${row.dest_port ?? ""}`, row.signature, row.user_agent].filter(Boolean).join("  ")}</code>
                </li>
              ))}</ol>
            </section>
          )}
        </div>

        <div className="pane">
          <div className="ex-head">
            <h2>Assessment</h2>
            <span className={`status st-${run.verification}`} title="Automated check: cited ids exist, times match, no invented IPs, verdict follows the listed evidence. It does not prove the verdict is right.">{run.verification}</span>
            <div className="seg" role="group" aria-label="Mode">
              {MODES.map(([k, t]) => <button key={k} aria-pressed={mode === k} onClick={() => { setMode(k); setActive(null); }}>{t}</button>)}
            </div>
          </div>
          <div className="verdict-row"><Verdict v={r.verdict} /><span className="muted">confidence {r.confidence}</span>
            {inc.truth && r.verdict !== inc.truth && <span className="miss">Does not match the scenario truth ({inc.truth})</span>}</div>
          <section><h3>Summary</h3><p>{r.summary}</p></section>
          {r.timeline.length > 0 && (
            <section><h3>Timeline</h3>
              <ol className="tl">{r.timeline.map((t, n) => <li key={n}><span className="mono">{t.time}</span><Ref id={t.ref} /><span>{t.event}</span></li>)}</ol>
            </section>
          )}
          <div className="sides">
            <section><h3>Evidence for an attack</h3>
              {r.evidence_for_attack.length ? <ul className="refs">{r.evidence_for_attack.map((e, n) => <li key={n}><Ref id={e.ref} /><span>{e.statement}</span></li>)}</ul> : <p className="muted">None listed.</p>}
            </section>
            <section><h3>Evidence for normal activity</h3>
              {r.evidence_for_normal_activity.length ? <ul className="refs">{r.evidence_for_normal_activity.map((e, n) => <li key={n}><Ref id={e.ref} /><span>{e.statement}</span></li>)}</ul> : <p className="muted">None listed.</p>}
            </section>
          </div>
          {r.gaps.length > 0 && <section><h3>What could not be checked</h3><ul className="steps">{r.gaps.map((g, n) => <li key={n}>{g}</li>)}</ul></section>}
          <section><h3>Recommended steps</h3><ol className="steps">{r.recommended_steps.map((s, n) => <li key={n}>{s}</li>)}</ol></section>
          <p className="foot">Written by {run.model} on this computer in {run.latency_s} s ({run.attempts} attempt{run.attempts > 1 ? "s" : ""}).
            {run.problems.length > 0 && <> Problems left after retries: {run.problems.join("; ")}.</>} The verdict is advisory; the analyst decides.</p>
        </div>
      </div>
    </>
  );
}
