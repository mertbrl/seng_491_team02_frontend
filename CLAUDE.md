# CLAUDE.md — SENG 491 Team 02 Frontend

Detaylı kurallar için bkz. [AGENTS.md](./AGENTS.md). Özetle şu kurallar **kesinlikle zorunludur**:

1. **`main`'e direkt push yok:** Her zaman `main`'den yeni branch aç ve iş bitince **PR** aç. Asla `git push origin main` çalıştırma.
2. **Merge yetkisi:** Yalnızca **Mert (`mertbrl`)** merge eder. Hiçbir AI asistan veya başka ekip üyesi PR merge edemez.
3. **Branch adı:** `<tür>/<isim>-<konu>` (küçük harf, ASCII, `-` ile ayrılmış). Tür: `feature`, `fix`, `refactor`, `docs`, `test`, `chore`. İsim: `mert`, `zeynep`, `yusuf`, `utku`. Örn: `feature/zeynep-evidence-cards`.
4. **Commit mesajı:** Conventional Commits (`feat(ui): add evidence card`, `fix(plugin): ...`). PR başlığı mutlaka düzgün olsun.
5. **PR öncesi kontrol:** `npm run build` (ve `wazuh-soc-plugin/` değiştiyse `node:22-alpine` Docker build'i) çalıştırıp geçtiğini doğrula. PR açıklamasında yaptığını kısaca yaz, **UI değişikliği ise ekran görüntüsü ekle.**
6. **Secret yasağı:** `.env`, `.env.*`, API anahtarı veya şifreleri asla commit/push etme.
