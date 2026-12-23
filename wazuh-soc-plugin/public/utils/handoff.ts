import type { Incident } from '../../common/types';
import { assessmentMeta, decisionMeta, formatDateTime, formatRange } from './formatters';

const MARGIN_MS = 60 * 1000;

/** Path of Wazuh's own Findings view, limited to the machine, source and time of an incident. */
export function findingsPath(incident: Incident): string {
  const quote = (v: string) => `"${v.replace(/[\\"]/g, '\\$&')}"`;
  const terms = [`wazuh.agent.name: ${quote(incident.host)}`];
  if (incident.sourceIp && incident.sourceIp !== 'unknown') {
    terms.push(`source.ip: ${quote(incident.sourceIp)}`);
  }
  // Rison, the URL format of OpenSearch Dashboards, escapes with an exclamation mark.
  const rison = (v: string) => encodeURIComponent(`'${v.replace(/[!']/g, '!$&')}'`);
  const at = (iso: string, shift: number) =>
    rison(new Date(new Date(iso).getTime() + shift).toISOString());
  return (
    '/app/threat-hunting#/overview/?tab=general&tabView=findings' +
    `&_g=(time:(from:${at(incident.firstSeen, -MARGIN_MS)},to:${at(incident.lastSeen, MARGIN_MS)}))` +
    `&_a=(filters:!(),query:(language:kuery,query:${rison(terms.join(' and '))}))`
  );
}

/** Plain text for a ticket or the next shift. Says which parts the AI wrote and which the analyst. */
export function handoffText(incident: Incident): string {
  const investigated = incident.investigationMode === 'llm';
  const list = (title: string, items: string[]) =>
    items.length ? ['', `${title}:`, ...items.map((i) => `- ${i}`)] : [];
  return [
    `${incident.title} (${incident.id})`,
    `${incident.sourceIp} → ${incident.host} · ${incident.rawAlertCount} alarm`,
    formatRange(incident.firstSeen, incident.lastSeen),
    ...(incident.quickFacts || []),
    '',
    `Analist: ${decisionMeta(incident.analystDecision).label}${
      incident.analystNote ? ` ("${incident.analystNote}")` : ''
    }`,
    `AI değerlendirmesi: ${assessmentMeta(incident).label}`,
    ...(investigated ? [incident.summary] : []),
    ...list(
      'Kanıtlar',
      investigated
        ? incident.evidence
            .filter((e) => e.verified)
            .map((e) => `${formatDateTime(e.timestamp)}  ${e.summary}`)
        : [],
    ),
    ...list('Önerilen adımlar (AI)', investigated ? incident.nextSteps : []),
  ].join('\n');
}
