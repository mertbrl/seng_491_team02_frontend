# Contributing to SENG 491 Team 02 — Frontend

Bu doküman `mertbrl/seng_491_team02_frontend` deposunda **tüm ekip üyeleri ve AI asistanlar** için zorunlu çalışma ve PR kurallarını tanımlar.

---

## Zorunlu Kurallar

1. **`main`'e direkt push yasaktır:** `main` branch'ine doğrudan commit veya push yapma. Her zaman kendi branch'inde çalış ve iş bitince **Pull Request (PR)** aç.
2. **Merge yetkisi:** Merge işlemlerini **yalnızca Mert (`mertbrl`)** yapar. Diğer ekip üyeleri ve AI asistanlar PR merge edemez.
3. **Branch adı formatı:** `<tür>/<isim>-<konu>`
   - Tamamı küçük harf, kelimeler `-` ile ayrılmış, yalnızca ASCII karakter (Türkçe harf yok).
   - **İzin verilen `<tür>` değerleri:** `feature`, `fix`, `refactor`, `docs`, `test`, `chore`
   - **Ekip `<isim>` değerleri:** `mert`, `zeynep`, `yusuf`, `utku`
   - **Örnekler:**
     - `feature/zeynep-evidence-cards`
     - `fix/yusuf-score-bug`
     - `refactor/utku-table`
     - `docs/mert-ui-guide`
     - `test/zeynep-chat`
     - `chore/mert-github-pages`
4. **Commit mesajı ve PR başlığı:** [Conventional Commits](https://www.conventionalcommits.org/) formatını kullan (örn. `feat(ui): add evidence card`, `fix(plugin): handle empty state`). Commit mesajında küçük farklar sorun değil; **PR başlığı temiz ve açıklayıcı olmalıdır.**
5. **PR öncesi build ve açıklama:** PR açmadan önce `npm run build` çalışıyor mu kontrol et (`wazuh-soc-plugin/` değiştiyse `docker run --rm -v "<abs-path>/wazuh-soc-plugin:/plugin" -w /plugin node:22-alpine node scripts/build.mjs`). PR açıklamasında ne yaptığını kısaca yaz; **UI değişikliği ise ekran görüntüsü ekle.**
6. **Secret güvenliği ve mevcut kodu koruma:** `.env`, `.env.*`, API anahtarı veya şifreleri asla commit/push etme. Mevcut frontend bileşenlerini, görünümlerini veya state akışlarını koordinasyonsuz silme veya bozma.

---

## Ekip Üyeleri

- **Mert** (`mertbrl`) — *Tek merge yetkilisi*
- **Zeynep** (`ZNurK`)
- **Yusuf** (`yusuf06p`)
- **Utku** (`sutkucanverdi`)

---

## Git Akışı

```bash
git checkout main
git pull origin main
git checkout -b <tur>/<isim>-<konu>

# değişiklikleri yap
npm run build

git add <ilgili-dosyalar>
git commit -m "feat(<scope>): concise summary of change"
git push -u origin <tur>/<isim>-<konu>
```

Ardından GitHub üzerinde `main` branch'ine hedefleyen bir **Pull Request** açın ve **Mert (`mertbrl`)**'in onay/merge etmesini bekleyin.
