import { schema } from '@osd/config-schema';
import { IRouter, Logger } from '../../../../src/core/server';
import { AnalystDecision, Incident } from '../../common/types';
import { computeSummary, createInitialMockIncidents } from '../mock-data';

const PLUGIN_VERSION = '5.0.0';

function getBackendUrl(): string | null {
  const raw = process.env.SOC_AI_BACKEND_URL?.trim();
  return raw ? raw.replace(/\/+$/, '') : null;
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 3000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function registerRoutes(router: IRouter, logger: Logger): void {
  const demoIncidents: Incident[] = createInitialMockIncidents();

  router.get(
    {
      path: '/api/soc_investigations/health',
      validate: false,
    },
    async (_context, _request, response) => {
      const backendUrl = getBackendUrl();
      return response.ok({
        body: {
          status: 'ok',
          mode: backendUrl ? 'proxy' : 'demo',
          backendUrl,
          pluginVersion: PLUGIN_VERSION,
        },
      });
    },
  );

  router.get(
    {
      path: '/api/soc_investigations/incidents',
      validate: false,
    },
    async (_context, _request, response) => {
      const backendUrl = getBackendUrl();
      if (backendUrl) {
        try {
          const upstream = await fetchJsonWithTimeout(
            `${backendUrl}/api/incidents`,
          );
          if (upstream.ok) {
            const payload = await upstream.json();
            return response.ok({
              body: {
                mode: 'proxy',
                ...payload,
              },
            });
          }
          logger.warn(
            `socInvestigations: upstream backend returned HTTP ${upstream.status}, falling back to demo data`,
          );
        } catch (err) {
          logger.warn(
            `socInvestigations: upstream backend unreachable (${String(err)}), falling back to demo data`,
          );
        }
      }

      return response.ok({
        body: {
          mode: 'demo',
          summary: computeSummary(demoIncidents),
          incidents: demoIncidents,
        },
      });
    },
  );

  router.get(
    {
      path: '/api/soc_investigations/incidents/{id}',
      validate: {
        params: schema.object({
          id: schema.string(),
        }),
      },
    },
    async (_context, request, response) => {
      const { id } = request.params;
      const backendUrl = getBackendUrl();
      if (backendUrl) {
        try {
          const upstream = await fetchJsonWithTimeout(
            `${backendUrl}/api/incidents/${encodeURIComponent(id)}`,
          );
          if (upstream.ok) {
            return response.ok({ body: await upstream.json() });
          }
        } catch (err) {
          logger.warn(
            `socInvestigations: upstream lookup failed for ${id}: ${String(err)}`,
          );
        }
      }

      const found = demoIncidents.find((inc) => inc.id === id);
      if (!found) {
        return response.notFound({
          body: { message: `Incident not found: ${id}` },
        });
      }
      return response.ok({ body: { mode: 'demo', incident: found } });
    },
  );

  router.post(
    {
      path: '/api/soc_investigations/incidents/{id}/feedback',
      validate: {
        params: schema.object({
          id: schema.string(),
        }),
        body: schema.object({
          decision: schema.string(),
          note: schema.maybe(schema.string()),
        }),
      },
    },
    async (_context, request, response) => {
      const { id } = request.params;
      const { decision, note } = request.body;
      const allowedDecisions: AnalystDecision[] = [
        'true_positive',
        'false_positive',
        'pending',
      ];
      if (!allowedDecisions.includes(decision as AnalystDecision)) {
        return response.badRequest({
          body: { message: `Invalid decision: ${decision}` },
        });
      }

      const backendUrl = getBackendUrl();
      if (backendUrl) {
        try {
          const upstream = await fetchJsonWithTimeout(
            `${backendUrl}/api/incidents/${encodeURIComponent(id)}/feedback`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ decision, note }),
            },
          );
          if (upstream.ok) {
            return response.ok({ body: await upstream.json() });
          }
        } catch (err) {
          logger.warn(
            `socInvestigations: upstream feedback failed for ${id}: ${String(err)}`,
          );
        }
      }

      const target = demoIncidents.find((inc) => inc.id === id);
      if (!target) {
        return response.notFound({
          body: { message: `Incident not found: ${id}` },
        });
      }

      target.analystDecision = decision as AnalystDecision;
      if (decision === 'true_positive') {
        target.caseStatus = 'acknowledged';
      } else if (decision === 'false_positive') {
        target.caseStatus = 'false_positive';
      } else {
        target.caseStatus = 'active';
      }
      if (typeof note === 'string') {
        target.analystNote = note;
      }
      target.updatedAt = new Date().toISOString();

      return response.ok({
        body: {
          mode: 'demo',
          incident: target,
          summary: computeSummary(demoIncidents),
        },
      });
    },
  );

  router.get(
    {
      path: '/api/soc_investigations/incidents/{id}/alerts',
      validate: {
        params: schema.object({
          id: schema.string(),
        }),
      },
    },
    async (_context, request, response) => {
      const { id } = request.params;
      const backendUrl = getBackendUrl();
      if (backendUrl) {
        try {
          const upstream = await fetchJsonWithTimeout(
            `${backendUrl}/api/incidents/${encodeURIComponent(id)}/alerts`,
            {},
            6000,
          );
          if (upstream.ok) {
            return response.ok({ body: await upstream.json() });
          }
        } catch (err) {
          logger.warn(
            `socInvestigations: upstream alerts lookup failed for ${id}: ${String(err)}`,
          );
        }
      }

      const found = demoIncidents.find((inc) => inc.id === id);
      if (!found) {
        return response.notFound({
          body: { message: `Incident not found: ${id}` },
        });
      }
      const fallbackAlerts = found.evidence.map((ev) => ({
        alertId: ev.docId,
        sourceIndex: ev.sourceIndex,
        timestamp: ev.timestamp,
        source: ev.source,
        title: found.title,
        severity: found.severity,
        host: found.host,
        sourceIp: found.sourceIp,
        user: found.targetUser || null,
        category: 'demo',
        mitreTechniques: found.mitreTechniques,
        original: ev.summary,
      }));
      return response.ok({
        body: { incidentId: id, total: fallbackAlerts.length, alerts: fallbackAlerts },
      });
    },
  );

  router.post(
    {
      path: '/api/soc_investigations/incidents/{id}/chat',
      validate: {
        params: schema.object({
          id: schema.string(),
        }),
        body: schema.object({
          message: schema.string(),
          history: schema.maybe(
            schema.arrayOf(
              schema.object({
                role: schema.string(),
                content: schema.string(),
              }),
            ),
          ),
        }),
      },
    },
    async (_context, request, response) => {
      const { id } = request.params;
      const { message, history } = request.body;
      const backendUrl = getBackendUrl();
      if (backendUrl) {
        try {
          const upstream = await fetchJsonWithTimeout(
            `${backendUrl}/api/incidents/${encodeURIComponent(id)}/chat`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ message, history: history || [] }),
            },
            60000,
          );
          if (upstream.ok) {
            return response.ok({ body: await upstream.json() });
          }
        } catch (err) {
          logger.warn(
            `socInvestigations: upstream chat failed for ${id}: ${String(err)}`,
          );
        }
      }

      const found = demoIncidents.find((inc) => inc.id === id);
      if (!found) {
        return response.notFound({
          body: { message: `Incident not found: ${id}` },
        });
      }
      return response.ok({
        body: {
          reply: `${found.id} (${found.title}): ${found.summary}`,
          citedDocIds: found.evidence.map((e) => e.docId),
          mode: 'demo',
          timestamp: new Date().toISOString(),
        },
      });
    },
  );

  router.post(
    {
      path: '/api/soc_investigations/incidents/{id}/investigate',
      validate: {
        params: schema.object({
          id: schema.string(),
        }),
      },
    },
    async (_context, request, response) => {
      const { id } = request.params;
      const backendUrl = getBackendUrl();
      if (backendUrl) {
        try {
          const upstream = await fetchJsonWithTimeout(
            `${backendUrl}/api/incidents/${encodeURIComponent(id)}/investigate`,
            { method: 'POST' },
            90000,
          );
          if (upstream.ok) {
            const payload = await upstream.json();
            return response.ok({ body: { mode: 'proxy', ...payload } });
          }
          if (upstream.status === 404) {
            return response.notFound({
              body: { message: `Incident not found: ${id}` },
            });
          }
          const detail = await upstream.text();
          logger.warn(
            `socInvestigations: upstream investigate returned HTTP ${upstream.status} for ${id}: ${detail.slice(0, 200)}`,
          );
          return response.customError({
            statusCode: 502,
            body: { message: `Backend investigation failed (HTTP ${upstream.status})` },
          });
        } catch (err) {
          logger.warn(
            `socInvestigations: upstream investigate failed for ${id}: ${String(err)}`,
          );
          return response.customError({
            statusCode: 502,
            body: { message: `Backend investigation unreachable: ${String(err)}` },
          });
        }
      }

      const found = demoIncidents.find((inc) => inc.id === id);
      if (!found) {
        return response.notFound({
          body: { message: `Incident not found: ${id}` },
        });
      }
      return response.ok({
        body: {
          mode: 'demo',
          incident: found,
          toolsCalled: [],
          verifiedEvidenceCount: found.evidence.length,
          rejectedHallucinatedDocIds: [],
        },
      });
    },
  );

  router.post(
    {
      path: '/api/soc_investigations/grouping/run',
      validate: false,
    },
    async (_context, _request, response) => {
      const backendUrl = getBackendUrl();
      if (backendUrl) {
        try {
          const upstream = await fetchJsonWithTimeout(
            `${backendUrl}/api/grouping/run`,
            { method: 'POST' },
            30000,
          );
          if (upstream.ok) {
            const payload = await upstream.json();
            return response.ok({ body: { mode: 'proxy', ...payload } });
          }
          const detail = await upstream.text();
          logger.warn(
            `socInvestigations: upstream grouping/run returned HTTP ${upstream.status}: ${detail.slice(0, 200)}`,
          );
          return response.customError({
            statusCode: 502,
            body: { message: `Backend grouping failed (HTTP ${upstream.status})` },
          });
        } catch (err) {
          logger.warn(
            `socInvestigations: upstream grouping/run failed: ${String(err)}`,
          );
          return response.customError({
            statusCode: 502,
            body: { message: `Backend grouping unreachable: ${String(err)}` },
          });
        }
      }

      return response.ok({
        body: {
          mode: 'demo',
          incidentCount: demoIncidents.length,
          mergedCount: 0,
          mergeConflicts: 0,
          incidents: demoIncidents,
        },
      });
    },
  );
}
