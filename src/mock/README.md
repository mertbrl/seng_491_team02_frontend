# Mock UI: Alerts, Incidents, Detail

A clickable mock of SDD screens 2, 3 and 4, to discuss the layout before the real screens are built.
It is separate from the existing app: `index.html` and `src/App.jsx` are unchanged, and no package was added.

```bash
npm install
npm run dev
```

Open `http://localhost:5173/mock.html`. No backend or login is needed. `npm run build` does not include this page.

- **Sample data:** alerts, scores and SHAP values are written by hand (`sampleData.js`, `data/`). Only the Turkish and English explanations of INC-0041 and INC-0042 are real output of Foundation-Sec-8B-Instruct; see `backend/llm` in the backend repository.
- **INC-0042** shows the ML path (SHAP chart). **INC-0041** shows the NLP path (score below θ, caught from the text). The other incidents show the `pending` state.
- Hover or click an evidence ref such as `EVT-1` to highlight its source on the left.
- Verdicts are kept in memory and are lost on reload.

Open question: sorted by risk score, alerts recovered by the NLP path always come last, because their score is below θ. A shared priority score would fix this.
