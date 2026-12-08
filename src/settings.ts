import { defineAddonSettings, SettingType } from '@pulsesync/addon-sdk'

export const settings = defineAddonSettings([
    {
        title: 'Основные',
        items: {
            enabled: {
                type: SettingType.BOOLEAN,
                name: 'Включить дизайн Spotify',
                description: 'Включает оболочку и оформление Spotify Desktop в Яндекс Музыке.',
                default: true,
            },
            fullSpotifyShell: {
                type: SettingType.BOOLEAN,
                name: 'Полная оболочка Spotify Desktop',
                description: 'Верхний поиск, правая панель «Сейчас играет» и фирменный нижний плеер Spotify.',
                default: true,
            },
            showRightPanel: {
                type: SettingType.BOOLEAN,
                name: 'Открывать панель «Сейчас играет» при старте',
                description: 'Если выключено, правая панель скрыта при запуске и открывается по кнопке или клику на обложку.',
                default: false,
            },
            cleanSidebar: {
                type: SettingType.BOOLEAN,
                name: 'Убрать лишнее из бокового меню',
                description: 'Скрывает «Концерты», «Книги и подкасты» и дублирующий «Поиск» слева.',
                default: true,
            },
            preset: {
                type: SettingType.SELECT,
                name: 'Цветовая схема',
                description: 'Базовая палитра поверхностей и фонов.',
                default: 'classic',
                options: [
                    { value: 'classic', label: 'Spotify Classic (#121212)' },
                    { value: 'oled', label: 'Spotify OLED (#000000)' },
                    { value: 'midnight', label: 'Spotify Midnight (#0D1117)' },
                ],
            },
            useCustomAccent: {
                type: SettingType.BOOLEAN,
                name: 'Свой цвет акцента',
                description: 'Заменяет фирменный зелёный цвет Spotify (#1DB954) на выбранный ниже.',
                default: false,
            },
            accentColor: {
                type: SettingType.COLOR,
                name: 'Цвет акцента',
                description: 'Используется для кнопок Play, активных элементов и прогресс-бара.',
                default: '#1db954',
            },
        },
    },
    {
        title: 'Детали интерфейса',
        items: {
            floatingPanels: {
                type: SettingType.BOOLEAN,
                name: 'Плавающие скруглённые панели',
                description: 'Чёрная подложка #000000 и скруглённые карточки сайдбара и контента.',
                default: true,
            },
            spotifyPlayerBar: {
                type: SettingType.BOOLEAN,
                name: 'Стиль плеера Spotify',
                description: 'Чёрная нижняя панель, белая круглая кнопка Play и зелёный прогресс.',
                default: true,
            },
            spotifyTypography: {
                type: SettingType.BOOLEAN,
                name: 'Типографика Spotify',
                description: 'Контрастные жирные заголовки с плотным трекингом.',
                default: true,
            },
            spotifyVibeGlow: {
                type: SettingType.BOOLEAN,
                name: 'Атмосфера Spotify на «Моей волне»',
                description: 'Приглушает жёлто-розовое свечение в спокойный изумрудный тон.',
                default: true,
            },
            cardRadius: {
                type: SettingType.NUMBER,
                name: 'Скругление панелей (px)',
                description: 'Радиус скругления панелей и карточек (в оригинальном Spotify — 8 px).',
                default: 8,
                min: 0,
                max: 20,
                step: 2,
            },
        },
    },
])
