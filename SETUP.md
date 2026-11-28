# Установка Wiki-платформы

## Быстрый старт

```bash
# 1. Клонировать репозиторий
git clone https://github.com/donneleab-bot/wiki-personazhei.git
cd wiki-personazhei

# 2. Установить зависимости
bun install

# 3. Создать .env файл
cp .env.example .env

# 4. Применить схему БД
bun run db:push

# 5. Заполнить демо-данными
bun run scripts/seed.ts

# 6. Запустить dev-сервер
bun run dev
```

Откройте http://localhost:3000

## Установка shadcn/ui компонентов

Компоненты shadcn/ui НЕ включены в репозиторий (они генерируются автоматически). Установите их одной командой:

```bash
npx shadcn@latest add accordion alert alert-dialog aspect-ratio avatar badge \
  breadcrumb button calendar card carousel chart checkbox collapsible command \
  context-menu dialog drawer dropdown-menu form hover-card input input-otp label \
  menubar navigation-menu pagination popover progress radio-group resizable \
  scroll-area select separator sheet sidebar skeleton slider sonner switch table \
  tabs textarea toast toaster toggle toggle-group tooltip
```

## Демо-коды доступа

| Роль | Код | Доступ |
|------|-----|--------|
| Супер-админ | `MASTER-2026-WIKI` | Панель админа |
| Автор 1 | `AUTH-QKZK` | Раздел + редактор |
| Автор 2 | `AUTH-LKUE` | Раздел + редактор |

## Технологии

- Next.js 16 (App Router)
- TypeScript 5
- Tailwind CSS 4
- shadcn/ui (New York style)
- Prisma + SQLite
- @dnd-kit (drag-and-drop)
- docx (экспорт в Word)
- LibreOffice/soffice (экспорт в PDF)
- sonner (тосты)

## Структура

См. README.md для подробного описания структуры проекта и возможностей.
