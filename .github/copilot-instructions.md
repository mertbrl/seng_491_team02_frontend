# GitHub Copilot Instructions — SENG 491 Team 02 Frontend

Follow these mandatory repository rules (see `AGENTS.md` for full details):

1. **No direct push to `main`:** Always create a branch from `main` and open a Pull Request (PR). Never suggest or run `git push origin main`.
2. **Sole merge authority:** Only **Mert (`mertbrl`)** merges PRs into `main`.
3. **Mandatory branch naming:** `<type>/<name>-<topic>` (lowercase, hyphen-separated, ASCII only).
   - Allowed `<type>`: `feature`, `fix`, `refactor`, `docs`, `test`, `chore`
   - Team `<name>`: `mert`, `zeynep`, `yusuf`, `utku`
   - Examples: `feature/zeynep-evidence-cards`, `fix/yusuf-score-bug`, `chore/mert-github-pages`
4. **Commit messages & PR title:** Use Conventional Commits (e.g. `feat(ui): add evidence card`, `fix(plugin): handle empty state`). Keep PR titles clear and descriptive.
5. **Pre-PR check:** Verify `npm run build` passes (and for `wazuh-soc-plugin/`, run the `node:22-alpine` Docker build). Summarize changes in the PR description and **attach a screenshot for any UI change**.
6. **No secrets:** Never commit or push `.env`, `.env.*`, API keys, passwords, or credentials.
