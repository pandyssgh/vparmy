# ГУВП · Информационная система RMRP

Тёмный адаптивный портал для ролевой симуляции. Frontend размещается на GitHub Pages, авторизация и данные — в Supabase, вход — через Discord OAuth2.

## Что уже подготовлено

- Тёмный адаптивный интерфейс с боковой навигацией.
- Вход через Discord OAuth2 (после настройки Supabase).
- Первичная анкета сотрудника и статус ожидания одобрения.
- Разделы: главная, личный состав, база данных, конструктор бланков, мои рапорты, статистика, панель руководства.
- Редактор четырёх видов документов и печать в PDF через браузер.
- SQL-схема таблиц и базовые политики RLS для разграничения доступа.
- GitHub Actions для автоматической публикации на GitHub Pages.

Часть экранов сейчас является интерфейсной основой: реальные списки, сохранение рапортов, управление справочниками, баллы и недельные рейтинги нужно подключить к таблицам Supabase следующим этапом. Не считать пустые заглушки работающими функциями.

## 1. Создать Supabase-проект

1. Откройте https://supabase.com/ и создайте проект.
2. В `Project Settings → API` скопируйте Project URL и `anon` public key.
3. Откройте `SQL Editor`, вставьте содержимое `supabase-schema.sql` и выполните.
4. В `Authentication → Providers → Discord` включите Discord.

## 2. Создать Discord OAuth-приложение

1. Откройте https://discord.com/developers/applications и создайте приложение.
2. В разделе OAuth2 добавьте Redirect URL, который показывает Supabase в настройках Discord-провайдера (обычно `https://<project-ref>.supabase.co/auth/v1/callback`).
3. Скопируйте Client ID и Client Secret в настройки Discord-провайдера Supabase. Секрет храните только в Supabase, не в репозитории.
4. В Supabase `Authentication → URL Configuration` задайте Site URL — адрес GitHub Pages, например `https://USERNAME.github.io/vp-system/`. Добавьте этот адрес в Redirect URLs.

## 3. Подключить frontend к Supabase

Для локального запуска скопируйте `.env.example` в `.env` и заполните:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Затем:

```bash
npm install
npm run dev
```

`anon` key предназначен для клиентского приложения и безопасен только при корректно включённых RLS-политиках. Никогда не публикуйте `service_role` key.

## 4. Назначить руководство

После первого входа нужного Discord-пользователя найдите его строку в `public.profiles` и выполните в SQL Editor:

```sql
update public.profiles
set access_level = 'leadership', application_status = 'approved'
where discord_id = 'DISCORD_USER_ID';
```

ID пользователя Discord можно скопировать в Discord через режим разработчика. Первое назначение руководства делается владельцем Supabase вручную. После этого административный интерфейс можно использовать для дальнейшего управления — его CRUD-операции предстоит подключить.

## 5. Опубликовать на GitHub Pages

1. Создайте публичный GitHub-репозиторий с именем `vp-system`.
2. Загрузите содержимое этой папки в корень репозитория и отправьте в ветку `main`.
3. В `Settings → Secrets and variables → Actions` добавьте secrets `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`.
4. В `Settings → Pages → Build and deployment` выберите `GitHub Actions`.
5. Дождитесь завершения workflow `Deploy to GitHub Pages`.

Сайт будет доступен по адресу `https://USERNAME.github.io/vp-system/`.

Если имя репозитория отличается от `vp-system`, измените `base` в `vite.config.js` на `/<ИМЯ-РЕПОЗИТОРИЯ>/`.

## Важные замечания по безопасности

- Не выдавайте роль `leadership` через клиентский интерфейс. Первичное назначение — только через защищённый SQL Editor; в будущем — через проверенную серверную функцию.
- Никогда не размещайте Discord Client Secret или Supabase `service_role` key в GitHub, `.env` с публичной публикацией или frontend-коде.
- Перед реальным использованием проверьте RLS-политики на отдельном тестовом аккаунте с каждым уровнем доступа.
- Это фанатский интерфейс для RMRP, не официальный сайт государственных органов и не ресурс Минобороны.
