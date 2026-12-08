<div align="center">

# Spotify Design for Yandex Music

**Полноценная оболочка и дизайн Spotify Desktop для Яндекс Музыки (PulseSync Addon)**

[![Version](https://img.shields.io/github/v/release/tulyt/pulsesync-spotify-design?style=flat-square&color=1db954&label=release)](https://github.com/tulyt/pulsesync-spotify-design/releases/latest)
[![License](https://img.shields.io/github/license/tulyt/pulsesync-spotify-design?style=flat-square&color=1db954)](./LICENSE)
[![PulseSync SDK](https://img.shields.io/badge/PulseSync-Addon%20SDK-121212?style=flat-square&logoColor=1db954)](https://pulsesync.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-React%20%2B%20Vite-181818?style=flat-square&logo=typescript&logoColor=3178c6)](https://www.typescriptlang.org/)

[Возможности](#-возможности) • [Скриншот](#-скриншот) • [Установка](#-установка) • [Настройки](#-настройки) • [Разработка](#-разработка-и-сборка)

</div>

---

## 📸 Скриншот

<p align="center">
  <img src="./docs/screenshot.png" alt="Spotify Design for Yandex Music screenshot" width="100%" />
</p>

---

## ✨ Возможности

### 4-панельная оболочка Spotify Desktop
- **Верхняя панель** — нативный логотип Яндекс Музыки, стрелки навигации `< / >`, круглая кнопка «Домой», поиск *«Что хочешь включить?»*, быстрый переход в «Коллекцию» и профиль.
- **Чистое боковое меню** — плавающие скруглённые панели `#121212` на чёрной подложке `#000000`, зелёный индикатор активной вкладки и скрытие лишних пунктов («Концерты», «Книги и подкасты», дубль «Поиска»).
- **Правая панель «Сейчас играет»** — скрыта при запуске и плавно выезжает по кнопке `[▶]` или клику на обложку трека: крупная обложка, лайк, карточка «Об исполнителе» и «Далее в очереди».
- **Фирменный нижний плеер Spotify** — обложка `56×56`, белая круглая кнопка Play/Pause, интерактивные слайдеры прогресса и громкости (`#FFFFFF → #1DB954`), Shuffle, Repeat, кнопка текста песни и разворачивания.

### Развёрнутый экран трека
- **Динамический градиент** под цвет обложки текущего трека (`track.derivedColors`).
- **3 встроенные вкладки** прямо внутри экрана:
  - **Обложка** — крупная обложка по центру + карточки *«Об исполнителе»* и *«Сведения»*;
  - **Очередь** — текущий трек и полный список следующих треков с переключением по клику;
  - **Текст песни** — синхронизированный текст в стиле Spotify с автоскроллом и перемоткой по клику на строку.

### Плавные анимации
- Синхронное выдвижение правой панели и сдвиг контента (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Мягкое появление обложки и названия при смене трека, пружинистый отклик кнопок и карточек.

---

## 📦 Установка

1. Перейдите в раздел **[Releases](https://github.com/tulyt/pulsesync-spotify-design/releases/latest)** и скачайте архив `spotify-ui-theme-v1.0.0.zip`.
2. Распакуйте папку `spotify-ui-theme` в директорию аддонов PulseSync:
   ```text
   %APPDATA%\PulseSync\addons\
   ```
3. Откройте **PulseSync**, включите аддон **Spotify Design** и запустите Яндекс Музыку.

> [!TIP]
> Если у вас включены другие темы (например, `Colorize 2`), временно отключите их, чтобы цвета и фоны не конфликтовали.

---

## ⚙️ Настройки

Все параметры меняются в реальном времени без перезапуска Яндекс Музыки прямо в настройках аддона в PulseSync:

| Параметр | Описание | По умолчанию |
| --- | --- | --- |
| **Включить дизайн Spotify** | Полное вкл/выкл темы и оболочки | `Вкл` |
| **Полная оболочка Spotify Desktop** | Верхний поиск, правая панель и нижний плеер | `Вкл` |
| **Открывать «Сейчас играет» при старте** | Автооткрытие правой панели при запуске | `Выкл` |
| **Убрать лишнее из бокового меню** | Скрывает «Концерты», «Книги и подкасты», дубль «Поиска» | `Вкл` |
| **Цветовая схема** | `Spotify Classic (#121212)`, `Spotify OLED (#000000)`, `Spotify Midnight (#0D1117)` | `Classic` |
| **Свой цвет акцента** | Замена фирменного `#1DB954` на любой цвет | `Выкл` |
| **Скругление панелей** | Радиус скругления панелей и карточек (`0–20 px`) | `8 px` |
| **Атмосфера Spotify на «Моей волне»** | Приглушает жёлто-розовое свечение в спокойный изумрудный тон | `Вкл` |

---

## 🛠 Разработка и сборка

Требуется **Node.js 20.19+** (ветка `20.x`) или **22.12+**.

```bash
# Клонировать репозиторий
git clone https://github.com/tulyt/pulsesync-spotify-design.git
cd pulsesync-spotify-design

# Установить зависимости
npm install

# Проверить типы и собрать бандл в dist/spotify-ui-theme
npx tsc --noEmit
npm run build

# Установить собранный аддон в локальный PulseSync
node ./scripts/sync-addon.mjs
```

### Структура проекта

```text
├── addon.config.mjs                 # Манифест аддона (id, cssScope: 'global', capabilities)
├── src/
│   ├── main.tsx                     # Точка входа и регистрация defineAddon
│   ├── settings.ts                  # Типизированные настройки для PulseSync
│   ├── theme/presets.ts             # Цветовые схемы и расчёт оттенков акцента
│   ├── styles/spotify.css           # Стили оболочки, анимации и переопределение --ym-* токенов
│   ├── utils/music.ts               # Хелперы обложек, времени и метаданных
│   └── components/
│       ├── SpotifyShell.tsx         # Корневой слой оболочки и перехват fullscreen
│       ├── SpotifyTopBar.tsx        # Верхняя панель, поиск и определитель активной вкладки
│       ├── SpotifyNowPlaying.tsx    # Выдвижная правая панель «Сейчас играет»
│       ├── SpotifyBottomPlayer.tsx  # Нижний плеер Spotify
│       └── SpotifyExpandedView.tsx  # Развёрнутый экран (Обложка / Очередь / Текст)
└── vite.config.ts                   # Конфигурация Vite + @pulsesync/addon-sdk/vite
```

---

## 📄 Лицензия

Распространяется под лицензией **MIT** — подробности в файле [LICENSE](./LICENSE).  
Copyright © 2026 [tulyt](https://github.com/tulyt).
