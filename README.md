# Group 02 Frontend

Repository: `seng_491_team02_frontend`

## Wazuh 5.0 Dashboard Eklentisi (`socInvestigations`)

Yeni **SRS 2.0** mimarimiz kapsamında Wazuh 5.0 Dashboard (OpenSearch Dashboards `3.6.0`) içine kurulabilen native eklenti [`wazuh-soc-plugin/`](wazuh-soc-plugin/) altındadır.

- `opensearch_dashboards.json` — Eklenti kimliği (`socInvestigations`, `5.0.0`, OSD `3.6.0`).
- `public/` — Sol menü sekmesi (*Security operations → SOC Investigations*) ve üst çubuktan sağa kayarak açılan yan panel (React + OUI/EUI).
- `server/` — Tarayıcı isteklerini `SOC_AI_BACKEND_URL` üzerinden FastAPI servisine yönlendiren ince Node.js proxy katmanı (backend yoksa otomatik demo veriye düşer).
- `common/` — Paylaşılan TypeScript tipleri.
- `scripts/build.mjs` — `esbuild` tabanlı paketleyici (`target/public/socInvestigations.plugin.js` + `server/index.js`).
- `scripts/deploy-local.ps1` — Docker (`node:22-alpine`) içinde `.zip` üretip çalışan `single-node-wazuh.dashboard` konteynerine kurma ve yeniden başlatma betiği.

**Tam yerel kurulum (Wazuh 5.0 + SOC-AI Backend + Eklenti) için:** [`seng_491_team02_backend`](https://github.com/mertbrl/seng_491_team02_backend) reposundaki `deploy/wazuh-5.0/` kurulum betiğini çalıştırın.

### Sadece eklentiyi yeniden derleyip `.zip` üretmek (Docker)

```bash
cd wazuh-soc-plugin
docker run --rm -v "$(pwd):/plugin" -w /plugin node:22-alpine sh -c "apk add --no-cache zip && npm install --no-audit --no-fund && node scripts/build.mjs && mkdir -p dist && rm -f dist/socInvestigations-5.0.0.zip && (cd build && zip -qr ../dist/socInvestigations-5.0.0.zip opensearch-dashboards)"
```

Windows'ta UI değişikliği yaptıktan sonra tek komutla kurmak için:

```powershell
powershell -ExecutionPolicy Bypass -File wazuh-soc-plugin\scripts\deploy-local.ps1
```

---

## Legacy Analyst UI (SRS v1.2)

React analyst dashboard for the Group 02 alert-triage system. It signs in through the backend, lists and submits alerts, displays the returned route and explanation, records analyst verdicts, and generates/downloads HTML alert summaries.

## Project Links & Demo

- **Backend Repository:** https://github.com/mertbrl/seng_491_team02_backend
- **Interactive UI Prototype (Figma):** https://www.figma.com/make/dDHQtbVhxulbQG1WyqME6u/SOC-Triage-Platform?t=k7cxeK53A33KXWSz-20&fullscreen=1
- **Demo Video (Google Drive):** https://drive.google.com/file/d/1GYSi0QWhhhisfX8Oacy4YYIKE8rinF-o/view?usp=sharing

## Run locally

Requirements: Node.js 18+ and npm. Start the backend in its separate repository first.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Set `VITE_API_BASE_URL` to the backend URL when it is not `http://localhost:8000`; `.env.example` shows the local default.

Use the backend's analyst demo account for alert review. Administrator screens and data-science jobs are exposed by the backend API; this small analyst UI does not implement those screens.

## Build for production

```bash
npm run build
```

The optimized static files are written to `dist/`. Run `npm run preview` to check the production build locally at `http://localhost:4173`, or serve that folder with any static web server. Note that the provided `Dockerfile` runs the Vite dev server on port 5173, not the production build.
