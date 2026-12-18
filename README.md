# Air Client
Запуск с Node.js 24. С распакованным проектом выполните node server.mjs и откройте http://localhost:3000. Для окружения с HTTPS-прокси используйте node --use-env-proxy --use-system-ca server.mjs.

Аккаунты хранятся в Supabase Auth (Authentication → Users, auth.users). Никнейм хранится в user_metadata.nickname и может повторяться. Вход по почте и паролю. При перезапуске сервера нужно войти заново. SQLite не используется.

Для публикации задайте SITE_URL с полным HTTPS-адресом сайта и SECURE=1. В Supabase → Authentication → URL Configuration укажите Site URL и добавьте адрес сайта с путём /confirm в Redirect URLs. Тогда подтверждение в том же браузере сможет открыть кабинет автоматически. Без SITE_URL ссылка ведёт на адрес из настроек Supabase, после подтверждения войдите вручную. Прокси должен передавать исходный Host.

Поместите сборку в releases/AirClient.zip для загрузки из кабинета.
