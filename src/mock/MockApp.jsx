import { useEffect, useMemo, useState } from "react";
import { getAlerts, getExplanation, getIncident, getIncidents } from "./api.js";
import { InvestigationDetail, InvestigationList } from "./Investigations.jsx";

const PAGE_SIZE = 50;
const time = (iso) => iso.slice(11, 19);
const REVIEW = { true_positive: "True positive", false_positive: "False positive", unsure: "Unsure" };
const ICON = { critical: "▲▲", high: "▲", medium: "◆", low: "▽" };

const useData = (load, deps) => {
  const [data, setData] = useState();
  useEffect(() => {
    let live = true;
    setData(undefined);
    load().then((d) => live && setData(d));
    return () => { live = false; };
  }, deps);
  return data;
};

const useRoute = () => {
  const read = () => location.hash.slice(2).split("/").filter(Boolean);
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => { setRoute(read()); window.scrollTo(0, 0); };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return route;
};

const Severity = ({ level }) => (
  <span className={`sev sev-${level}`}><i aria-hidden="true">{ICON[level]}</i>{level}</span>
);
const Path = ({ path }) => <span className={`path path-${path}`}>{path}</span>;

export default function App() {
  const [page = "alerts", id, ref] = useRoute();
  const [reviews, setReviews] = useState({});
  const nav = [["alerts", "Alerts"], ["incidents", "Incidents"], ["investigations", "Investigations"]];
  return (
    <div className="shell">
      <aside>
        <div className="brand">SOC Triage</div>
        <nav>
          {nav.map(([k, label]) => (
            <a key={k} href={`#/${k}`} aria-current={page === k ? "page" : undefined}>{label}</a>
          ))}
        </nav>
        <p className="sample"><b>Sample data</b>{page === "investigations"
          ? "Investigations: real AIT-ADS incidents and a synthetic scenario; the reports are real Foundation-Sec-8B output."
          : "Alerts, scores and SHAP values are hand-written. The explanations of INC-0041 and INC-0042 were written by Foundation-Sec-8B running on this computer."}</p>
      </aside>
      <main>
        {page === "investigations" && id ? <InvestigationDetail key={id} id={id} />
          : page === "investigations" ? <InvestigationList />
          : page === "incidents" && id ? <Detail key={id} id={id} fromRef={ref} reviews={reviews} setReviews={setReviews} />
          : page === "incidents" ? <Incidents reviews={reviews} />
          : <Alerts reviews={reviews} />}
      </main>
    </div>
  );
}

/* ---------- Alerts ---------- */
const COLUMNS = [
  ["ts_utc", "Time (UTC)"], ["host", "Host"], ["source_tool", "Source"], ["rule_description", "Rule"],
  ["risk_score", "Risk score"], ["path", "Path"], ["severity", "Severity"], ["status", "Review"],
];
const SEV_ORDER = { low: 0, medium: 1, high: 2, critical: 3 };
const EMPTY = { q: "", source: "", path: "", severity: "", status: "" };

function Alerts({ reviews }) {
  const alerts = useData(getAlerts, []);
  const [f, setF] = useState(EMPTY);
  const [sort, setSort] = useState({ key: "risk_score", dir: -1 });
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const val = (r) => (sort.key === "severity" ? SEV_ORDER[r.severity] : r[sort.key]);
    const q = f.q.trim().toLowerCase();
    return (alerts ?? [])
      .map((a) => ({ ...a, status: reviews[a.incident_id]?.label ?? "unreviewed" }))
      .filter((a) => (!q || `${a.host} ${a.rule_description}`.toLowerCase().includes(q))
        && (!f.source || a.source_tool === f.source) && (!f.path || a.path === f.path)
        && (!f.severity || a.severity === f.severity) && (!f.status || a.status === f.status))
      .sort((a, b) => {
        const x = val(a), y = val(b);
        return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || b.ts_utc.localeCompare(a.ts_utc);
      });
  }, [alerts, f, sort, reviews]);

  if (!alerts) return <p className="note">Loading alerts…</p>;
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const at = Math.min(page, pages - 1);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(0); };
  const select = (k, label, opts) => (
    <label>{label}
      <select value={f[k]} onChange={set(k)}>
        <option value="">All</option>
        {opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <h1>Alerts</h1>
      <div className="filters">
        <label className="grow">Host or rule<input value={f.q} onChange={set("q")} placeholder="e.g. web-srv-02" /></label>
        {select("source", "Source", [["wazuh", "Wazuh"], ["suricata", "Suricata"], ["aminer", "AMiner"]])}
        {select("path", "Path", [["ML", "ML"], ["NLP", "NLP"]])}
        {select("severity", "Severity", ["critical", "high", "medium", "low"].map((s) => [s, s]))}
        {select("status", "Review", [["unreviewed", "Unreviewed"], ...Object.entries(REVIEW)])}
      </div>
      {rows.length === 0 ? (
        <p className="note">No results match these filters. <button onClick={() => setF(EMPTY)}>Clear filters</button></p>
      ) : (
        <div className="tablewrap">
          <table>
            <thead><tr>{COLUMNS.map(([k, label]) => (
              <th key={k} className={k === "risk_score" ? "num" : ""} aria-sort={sort.key === k ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
                <button onClick={() => setSort({ key: k, dir: sort.key === k ? -sort.dir : -1 })}>
                  {label}<i aria-hidden="true">{sort.key === k ? (sort.dir > 0 ? " ↑" : " ↓") : ""}</i>
                </button>
              </th>
            ))}</tr></thead>
            <tbody>{rows.slice(at * PAGE_SIZE, (at + 1) * PAGE_SIZE).map((a) => {
              const href = `#/incidents/${a.incident_id}/${a.ref}`;
              return (
                <tr key={a.event_id} onClick={() => { location.hash = href; }}>
                  <td className="mono">{time(a.ts_utc)}</td>
                  <td>{a.host}</td>
                  <td>{a.source_tool}</td>
                  <td><a href={href} onClick={(e) => e.stopPropagation()}>{a.rule_description}</a></td>
                  <td className="num mono">{a.risk_score.toFixed(3)}{a.text_prob != null && <small>text {a.text_prob.toFixed(2)}</small>}</td>
                  <td><Path path={a.path} /></td>
                  <td><Severity level={a.severity} /></td>
                  <td className={a.status === "unreviewed" ? "muted" : ""}>{REVIEW[a.status] ?? "Unreviewed"}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
      <div className="pager">
        <span>{rows.length} alerts · routing threshold θ = 0.65</span>
        <button disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</button>
        <span>Page {at + 1} of {pages}</span>
        <button disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
      </div>
    </>
  );
}

/* ---------- Incidents ---------- */
function Incidents({ reviews }) {
  const list = useData(getIncidents, []);
  if (!list) return <p className="note">Loading incidents…</p>;
  const raw = list.reduce((n, i) => n + i.event_count, 0);
  return (
    <>
      <h1>Incidents</h1>
      <p className="lede"><b>{raw}</b> alerts grouped into <b>{list.length}</b> incidents, <b>{((1 - list.length / raw) * 100).toFixed(1)}%</b> fewer items to review <span className="muted">(sample data)</span></p>
      <div className="tablewrap">
        <table>
          <thead><tr>{["Incident", "Time (UTC)", "Host"].map((h) => <th key={h}>{h}</th>)}<th className="num">Alerts</th><th className="num">Max score</th>{["Path", "Severity", "Probable technique", "Review"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{list.map((i) => (
            <tr key={i.incident_id} onClick={() => { location.hash = `#/incidents/${i.incident_id}`; }}>
              <td className="mono"><a href={`#/incidents/${i.incident_id}`} onClick={(e) => e.stopPropagation()}>{i.incident_id}</a></td>
              <td className="mono">{time(i.start_ts)}–{time(i.end_ts)}</td>
              <td>{i.host}</td>
              <td className="num mono">{i.event_count}</td>
              <td className="num mono">{i.risk_score.toFixed(3)}</td>
              <td><Path path={i.path} /></td>
              <td><Severity level={i.rule_severity} /></td>
              <td>{i.attack_entries[0].id} {i.attack_entries[0].name}</td>
              <td className={reviews[i.incident_id] ? "" : "muted"}>{REVIEW[reviews[i.incident_id]?.label] ?? "Unreviewed"}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}

/* ---------- Detail ---------- */
function Gauge({ label, value, limit, limitName, passed, text }) {
  return (
    <div className="gauge">
      <div className="gauge-head"><span>{label}</span><b className="mono">{value}</b></div>
      <div className="track" role="img" aria-label={`${label} ${value}, threshold ${limit}`}>
        <div className={`fill ${passed ? "hit" : ""}`} style={{ width: `${value * 100}%` }} />
        <div className="limit" style={{ left: `${limit * 100}%` }}><span>{limitName} {limit}</span></div>
      </div>
      <p>{text}</p>
    </div>
  );
}

function Shap({ items, active, setActive }) {
  const max = Math.max(...items.map((i) => Math.abs(i.shap)));
  return (
    <section>
      <h2>Why the model scored it this way</h2>
      <p className="key"><span className="dot up" />raises the score <span className="dot down" />lowers the score <span className="muted">SHAP, log-odds</span></p>
      <div className="shap">{items.map((i) => (
        <div key={i.ref} id={i.ref} className={`row ${active === i.ref ? "on" : ""}`} title={`${i.feature} = ${i.value}, SHAP ${i.shap}`}
          onMouseEnter={() => setActive(i.ref)} onMouseLeave={() => setActive(null)}>
          <span className="feat mono">{i.feature} <em>= {i.value}</em></span>
          <span className="bar"><i className={i.shap > 0 ? "up" : "down"} style={{ width: `${(Math.abs(i.shap) / max) * 50}%` }} /></span>
          <span className="mono num">{i.shap > 0 ? "+" : "−"}{Math.abs(i.shap).toFixed(2)}</span>
        </div>
      ))}</div>
    </section>
  );
}

function Detail({ id, fromRef, reviews, setReviews }) {
  const inc = useData(() => getIncident(id), [id]);
  const [lang, setLang] = useState("tr");
  const [active, setActive] = useState(fromRef ?? null);
  const ex = useData(() => getExplanation(id, lang), [id, lang]);
  if (inc === undefined) return <p className="note">Loading incident…</p>;
  if (!inc) return <p className="note">Incident {id} was not found. <a href="#/incidents">Back to incidents</a></p>;

  const nlp = inc.text_finding;
  const review = reviews[id];
  const ready = ex?.what_happened;
  const label = (l) => setReviews({ ...reviews, [id]: { label: l, version: (review?.version ?? 0) + 1 } });
  const show = (ref) => { setActive(ref); document.getElementById(ref)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); };

  return (
    <>
      <p className="crumb"><a href="#/incidents">Incidents</a> / {id}</p>
      <header className="head">
        <h1>{id}</h1>
        <span>{inc.host}</span><span>{inc.event_count} alerts</span>
        <span className="mono">{time(inc.start_ts)}–{time(inc.end_ts)} UTC</span>
        <Path path={inc.path} /><Severity level={inc.rule_severity} />
      </header>

      <div className="split">
        <div className="pane">
          <section>
            <h2>Why it was flagged</h2>
            <Gauge label="Risk score" value={inc.risk_score} limit={inc.threshold} limitName="θ" passed={!nlp}
              text={nlp ? "Below the threshold. The numeric model alone would have missed it." : "At or above the threshold, so the numeric model flagged it."} />
            {nlp && (
              <div id={nlp.ref} className={`hl ${active === nlp.ref ? "on" : ""}`}>
                <Gauge label="Text classifier" value={nlp.text_prob} limit={nlp.text_threshold} limitName="θt" passed
                  text="The alert text looks malicious, so the NLP path recovered it." />
              </div>
            )}
          </section>
          {!nlp && <Shap items={inc.attributions} active={active} setActive={setActive} />}
          <section>
            <h2>{nlp ? "Analyzed text" : "Alerts in this incident"}</h2>
            <ol className="events">{inc.alerts.map((a) => (
              <li key={a.ref} id={a.ref} className={active === a.ref ? "on" : ""} onMouseEnter={() => setActive(a.ref)} onMouseLeave={() => setActive(null)}>
                <div><span className="mono">{time(a.ts_utc)}</span><b>{a.rule_description}</b>{a.count > 1 && <span className="count">×{a.count}</span>}<span className="muted">{a.source_tool}, level {a.rule_level}</span></div>
                <code>{a.text}</code>
              </li>
            ))}</ol>
          </section>
        </div>

        <div className="pane">
          <div className="ex-head">
            <h2>Explanation</h2>
            {ex && <span className={`status st-${ex.verification_status}`} title="Automated check: cited evidence and technique IDs exist. It does not prove every sentence is right.">{ex.verification_status === "verified" ? "✓ " : ""}{ex.verification_status}</span>}
            <div className="seg" role="group" aria-label="Explanation language">
              {["tr", "en"].map((l) => <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}
            </div>
          </div>
          {!ready ? (
            <p className="note">{ex ? "No explanation has been generated for this incident yet. The scores and evidence on the left do not depend on it." : "Loading explanation…"}</p>
          ) : (
            <div lang={lang}>
              <section><h3 lang="en">What happened</h3><p>{ex.what_happened}</p></section>
              <section><h3 lang="en">Evidence</h3>
                <ul className="refs">{ex.evidence.map((e, n) => (
                  <li key={n}><button className={active === e.ref ? "on" : ""} onMouseEnter={() => setActive(e.ref)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(e.ref)} onClick={() => show(e.ref)}>{e.ref}</button><span>{e.statement}</span></li>
                ))}</ul>
              </section>
              <section><h3 lang="en">Why it was flagged</h3><p>{ex.why_flagged}</p></section>
              <section><h3 lang="en">Recommended steps</h3><ol className="steps">{ex.recommended_steps.map((s, n) => <li key={n}>{s}</li>)}</ol></section>
              <section><h3 lang="en">Probable ATT&amp;CK techniques</h3>
                <ul className="tech">{ex.attack_techniques.map((t) => <li key={t.id}><b className="mono">{t.id}</b> {t.name}<p>{t.rationale}</p></li>)}</ul>
              </section>
              <p className="foot" lang="en">Written by Foundation-Sec-8B on this computer in {ex.latency_s} s. Its own severity estimate is <b>{ex.severity}</b>; it is advisory and never changes the list order.</p>
            </div>
          )}
          <section className="feedback">
            <h3>Your verdict</h3>
            <div>{Object.entries(REVIEW).map(([k, t]) => <button key={k} aria-pressed={review?.label === k} onClick={() => label(k)}>{t}</button>)}
              {review && <span className="muted">Saved as version {review.version}</span>}</div>
          </section>
        </div>
      </div>
    </>
  );
}
