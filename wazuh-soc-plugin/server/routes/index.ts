import { schema } from '@osd/config-schema';
import { IRouter, Logger } from '../../../../src/core/server';

const PLUGIN_VERSION = '5.0.0';
// Dashboards drops idle sockets after 120 s; answer with a clear error before that.
const INVESTIGATE_TIMEOUT_MS = 115000;

function getBackendUrl(): string | null {
  const raw = process.env.SOC_AI_BACKEND_URL?.trim();
  return raw ? raw.replace(/\/+$/, '') : null;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<{ status: number; ok: boolean; text: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    // The body is read inside the time limit too.
    return { status: res.status, ok: res.ok, text: await res.text() };
  } finally {
    clearTimeout(timer);
  }
}

export function registerRoutes(router: IRouter, logger: Logger): void {
  /**
   * Forwards one call to the backend. When that fails the analyst gets an error, never
   * placeholder incidents: invented data on a security screen is worse than no data.
   */
  async function forward(
    response: any,
    path: string,
    options: { method?: 'GET' | 'POST'; body?: unknown; timeoutMs?: number } = {},
  ) {
    const backendUrl = getBackendUrl();
    if (!backendUrl) {
      return response.customError({
        statusCode: 503,
        body: { message: 'SOC_AI_BACKEND_URL tanımlı değil; AI servisine bağlanılamıyor.' },
      });
    }
    const { method = 'GET', body, timeoutMs = 15000 } = options;
    try {
      const upstream = await fetchWithTimeout(
        `${backendUrl}${path}`,
        {
          method,
          ...(body === undefined
            ? {}
            : {
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
              }),
        },
        timeoutMs,
      );
      if (upstream.ok) {
        return response.ok({ body: JSON.parse(upstream.text) });
      }
      logger.warn(
        `socInvestigations: ${method} ${path} returned HTTP ${upstream.status}: ${upstream.text.slice(0, 200)}`,
      );
      if (upstream.status === 409) {
        return response.customError({
          statusCode: 409,
          body: { message: JSON.parse(upstream.text).detail || 'İşlem şu anda yapılamıyor.' },
        });
      }
      if (upstream.status === 404) {
        return response.notFound({ body: { message: 'Kayıt bulunamadı.' } });
      }
      return response.customError({
        statusCode: 502,
        body: { message: `AI servisi hata döndürdü (HTTP ${upstream.status}).` },
      });
    } catch (err) {
      logger.warn(`socInvestigations: ${method} ${path} failed: ${String(err)}`);
      const timedOut = (err as Error)?.name === 'AbortError';
      return response.customError({
        statusCode: timedOut ? 504 : 502,
        body: {
          message: timedOut
            ? `AI servisi ${Math.round(timeoutMs / 1000)} saniyede yanıt vermedi.`
            : 'AI servisine ulaşılamıyor. soc-ai-backend çalışıyor mu?',
        },
      });
    }
  }

  const idParams = { params: schema.object({ id: schema.string() }) };
  const incidentPath = (id: string) => `/api/incidents/${encodeURIComponent(id)}`;

  router.get(
    { path: '/api/soc_investigations/health', validate: false },
    async (_context, _request, response) =>
      response.ok({
        body: {
          status: 'ok',
          backendConfigured: getBackendUrl() !== null,
          pluginVersion: PLUGIN_VERSION,
        },
      }),
  );

  router.get(
    { path: '/api/soc_investigations/incidents', validate: false },
    async (_context, _request, response) => forward(response, '/api/incidents'),
  );

  router.get(
    { path: '/api/soc_investigations/incidents/{id}', validate: idParams },
    async (_context, request, response) => forward(response, incidentPath(request.params.id)),
  );

  router.get(
    { path: '/api/soc_investigations/incidents/{id}/alerts', validate: idParams },
    async (_context, request, response) =>
      forward(response, `${incidentPath(request.params.id)}/alerts`),
  );

  router.post(
    {
      path: '/api/soc_investigations/incidents/{id}/feedback',
      validate: {
        ...idParams,
        body: schema.object({
          decision: schema.oneOf([
            schema.literal('true_positive'),
            schema.literal('false_positive'),
            schema.literal('pending'),
          ]),
          note: schema.maybe(schema.string({ maxLength: 1000 })),
        }),
      },
    },
    async (_context, request, response) =>
      forward(response, `${incidentPath(request.params.id)}/feedback`, {
        method: 'POST',
        body: request.body,
      }),
  );

  router.post(
    {
      path: '/api/soc_investigations/incidents/{id}/chat',
      validate: {
        ...idParams,
        body: schema.object({
          message: schema.string({ maxLength: 4000 }),
          history: schema.maybe(
            schema.arrayOf(
              schema.object({
                role: schema.oneOf([schema.literal('user'), schema.literal('assistant')]),
                content: schema.string(),
              }),
            ),
          ),
        }),
      },
    },
    async (_context, request, response) =>
      forward(response, `${incidentPath(request.params.id)}/chat`, {
        method: 'POST',
        body: { message: request.body.message, history: request.body.history || [] },
        timeoutMs: 75000,
      }),
  );

  router.post(
    { path: '/api/soc_investigations/incidents/{id}/investigate', validate: idParams },
    async (_context, request, response) =>
      forward(response, `${incidentPath(request.params.id)}/investigate`, {
        method: 'POST',
        timeoutMs: INVESTIGATE_TIMEOUT_MS,
      }),
  );

  router.post(
    { path: '/api/soc_investigations/incidents/{id}/explain', validate: idParams },
    async (_context, request, response) =>
      forward(response, `${incidentPath(request.params.id)}/explain`, {
        method: 'POST',
        timeoutMs: 75000,
      }),
  );

  router.post(
    {
      path: '/api/soc_investigations/automation',
      validate: { body: schema.object({ enabled: schema.boolean() }) },
    },
    async (_context, request, response) =>
      forward(response, '/api/automation', { method: 'POST', body: request.body }),
  );

  router.post(
    { path: '/api/soc_investigations/grouping/run', validate: false },
    async (_context, _request, response) =>
      forward(response, '/api/grouping/run', { method: 'POST', timeoutMs: 60000 }),
  );
}
