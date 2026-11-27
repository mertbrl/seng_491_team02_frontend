# Group 02 Frontend

Repository: `seng_491_team02_frontend`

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
