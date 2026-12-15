---

### 2. Frontend Reposu İçin `CONTRIBUTING.md` (`mertbrl/seng_491_team02_frontend`)

```markdown
# Contributing to SENG 491 Team 02 — Frontend

This guide defines how the team collaborates on `mertbrl/seng_491_team02_frontend` while keeping `main` clean, stable, and traceable.

---

## Golden Rules

1. **Preserve existing work:** Do not delete, rename, or break existing frontend components, views, or state flows without coordination.
2. **Do not push unfinished changes directly to `main`:** Always work on a dedicated branch for new features, fixes, or documentation updates.
3. **Use Pull Requests (PRs):** Open a PR into `main` when your changes are ready, review the diff, and merge cleanly.

---

## Branch Naming Convention

Use clear, lowercase branch names with hyphens (`-`):

- `feature/<name>-<topic>` — new features or UI/UX enhancements
  - Examples: `feature/zeynep-triage-dashboard`, `feature/mert-explainability-view`, `feature/yusuf-api-integration`, `feature/utku-incident-filters`
- `fix/<name>-<issue>` — targeted bug fixes
  - Example: `fix/zeynep-table-layout`
- `docs/<topic>` — `README.md`, `CONTRIBUTING.md`, or UI/setup notes
  - Example: `docs/add-contributing-guide`
- `chore/<task>` — configuration, dependencies, or repository housekeeping

---

## Team Members

- **Mert** (`mertbrl`)
- **Zeynep** (`ZNurK`)
- **Yusuf** (`yusuf06p`)
- **Utku** (`sutkucanverdi`)

---

## Basic Git Workflow

```bash
git checkout main
git pull origin main
git checkout -b feature/<name>-<topic>

# make your changes
git add .
git commit -m "feat(<scope>): concise summary of change"
git push -u origin feature/<name>-<topic>
