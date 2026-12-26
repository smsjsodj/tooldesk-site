# ToolDesk PWA (GitHub Pages)

Готовый статический SPA/PWA-сайт на Vanilla HTML/CSS/JS с 7 утилитами, кэшем курсов валют на 6 часов, тёмной темой, SEO-разметкой, оффлайн-режимом и слотами Monetag.

## Состав архива
- `index.html` — точка входа, SEO (meta, Open Graph, JSON-LD `WebApplication`), `<script>` Monetag и cookie-баннер.
- `app.js` — единый `Config`, хэш-роутинг (`#/`, `#/currency`, `#/units`, `#/qr`, `#/password`, `#/tip`, `#/todo`, `#/text`), все 7 инструментов и 3 JS-слота рекламы.
- `styles.css` — адаптивная вёрстка, тёмная тема по умолчанию и переключатель светлой темы.
- `manifest.json` и `icons/icon-192.png`, `icons/icon-512.png` — манифест и иконки PWA.
- `service-worker.js` — кэширование App Shell для оффлайн-работы.
- `privacy.html`, `sitemap.xml`, `robots.txt` — политика конфиденциальности и индексация.

## 1. Как вставить Zone ID Monetag
1. Откройте `app.js` и в объекте `Config` в самом начале файла замените `"PLACEHOLDER"` на ваши реальные Zone ID из кабинета Monetag:
   ```js
   MONETAG_ZONE_ID: "ВАШ_ОСНОВНОЙ_ZONE_ID",
   MONETAG_SLOTS: {
     topBannerZoneId: "ZONE_ID_ПОД_ШАПКОЙ",
     inFeedZoneId: "ZONE_ID_МЕЖДУ_КАРТОЧКАМИ",
     stickyBottomZoneId: "ZONE_ID_МОБИЛЬНЫЙ_НИЗ"
   }
   ```
2. При необходимости также замените `data-zone="PLACEHOLDER"` в `<head>` файла `index.html` (скрипт `app.js` автоматически подставляет `Config.MONETAG_ZONE_ID` при загрузке).

## 2. Как залить на GitHub Pages
1. Создайте публичный репозиторий на GitHub (например, `tooldesk`).
2. Распакуйте содержимое `tooldesk-pwa.zip` в корень репозитория (чтобы `index.html` лежал в корне ветки `main`).
3. *(Рекомендуется для SEO)* Замените `USERNAME/tooldesk` в `sitemap.xml` и `robots.txt` на ваш адрес GitHub Pages (`https://<ваш-логин>.github.io/<имя-репо>/`).
4. Выполните commit и push в ветку `main`.
5. В репозитории откройте **Settings → Pages → Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / `/ (root)` → нажмите **Save**.
6. Через 1–2 минуты сайт откроется по адресу `https://<ваш-логин>.github.io/<имя-репо>/`.
