export type SpotifyPresetId = 'classic' | 'oled' | 'midnight'

export interface SpotifyPalette {
    bgShell: string
    bgSurface: string
    bgElevated: string
    bgCard: string
    bgCardHover: string
    bgPopover: string
    bgPlayer: string
    bgBlur: string
    borderSubtle: string
    textPrimary: string
    textSecondary: string
    textMuted: string
    defaultAccent: string
}

export const SPOTIFY_PRESETS: Record<SpotifyPresetId, SpotifyPalette> = {
    classic: {
        bgShell: '#000000',
        bgSurface: '#121212',
        bgElevated: '#1f1f1f',
        bgCard: '#181818',
        bgCardHover: '#282828',
        bgPopover: '#282828',
        bgPlayer: '#000000',
        bgBlur: 'rgba(18, 18, 18, 0.88)',
        borderSubtle: 'rgba(255, 255, 255, 0.08)',
        textPrimary: '#ffffff',
        textSecondary: '#b3b3b3',
        textMuted: '#6a6a6a',
        defaultAccent: '#1db954',
    },
    oled: {
        bgShell: '#000000',
        bgSurface: '#050505',
        bgElevated: '#111111',
        bgCard: '#0c0c0c',
        bgCardHover: '#1a1a1a',
        bgPopover: '#181818',
        bgPlayer: '#000000',
        bgBlur: 'rgba(0, 0, 0, 0.92)',
        borderSubtle: 'rgba(255, 255, 255, 0.07)',
        textPrimary: '#ffffff',
        textSecondary: '#a7a7a7',
        textMuted: '#5e5e5e',
        defaultAccent: '#1db954',
    },
    midnight: {
        bgShell: '#06080d',
        bgSurface: '#0d1117',
        bgElevated: '#161b22',
        bgCard: '#131820',
        bgCardHover: '#1f2630',
        bgPopover: '#1c222b',
        bgPlayer: '#06080d',
        bgBlur: 'rgba(13, 17, 23, 0.9)',
        borderSubtle: 'rgba(255, 255, 255, 0.09)',
        textPrimary: '#f0f6fc',
        textSecondary: '#9aa5b1',
        textMuted: '#616e7c',
        defaultAccent: '#1ed760',
    },
}

export interface SpotifyThemeConfig {
    enabled: boolean
    fullSpotifyShell: boolean
    showRightPanel: boolean
    cleanSidebar: boolean
    preset: string
    useCustomAccent: boolean
    accentColor: string
    floatingPanels: boolean
    spotifyPlayerBar: boolean
    spotifyTypography: boolean
    spotifyVibeGlow: boolean
    cardRadius: number
}

const CSS_VARS = [
    '--sp-bg-shell',
    '--sp-bg-surface',
    '--sp-bg-elevated',
    '--sp-bg-card',
    '--sp-bg-card-hover',
    '--sp-bg-popover',
    '--sp-bg-player',
    '--sp-bg-blur',
    '--sp-border-subtle',
    '--sp-text-primary',
    '--sp-text-secondary',
    '--sp-text-muted',
    '--sp-accent',
    '--sp-accent-hover',
    '--sp-accent-pressed',
    '--sp-accent-soft',
    '--sp-on-accent',
    '--sp-radius',
] as const

const DATA_ATTRS = [
    'data-ps-spotify',
    'data-ps-spotify-shell',
    'data-ps-spotify-right-panel',
    'data-ps-spotify-expanded',
    'data-ps-spotify-clean-sidebar',
    'data-ps-spotify-preset',
    'data-ps-spotify-panels',
    'data-ps-spotify-player',
    'data-ps-spotify-type',
    'data-ps-spotify-vibe',
] as const

function parseHex(hex: string): [number, number, number] | null {
    const clean = hex.trim().replace(/^#/, '')
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
        return [
            parseInt(clean[0] + clean[0], 16),
            parseInt(clean[1] + clean[1], 16),
            parseInt(clean[2] + clean[2], 16),
        ]
    }
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
        return [
            parseInt(clean.slice(0, 2), 16),
            parseInt(clean.slice(2, 4), 16),
            parseInt(clean.slice(4, 6), 16),
        ]
    }
    return null
}

function clampByte(n: number): number {
    return Math.max(0, Math.min(255, Math.round(n)))
}

function rgbToHex(r: number, g: number, b: number): string {
    return (
        '#' +
        [clampByte(r), clampByte(g), clampByte(b)]
            .map(v => v.toString(16).padStart(2, '0'))
            .join('')
    )
}

function shiftColor(hex: string, amount: number): string {
    const rgb = parseHex(hex)
    if (!rgb) return hex
    const [r, g, b] = rgb
    if (amount >= 0) {
        return rgbToHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount)
    }
    const factor = 1 + amount
    return rgbToHex(r * factor, g * factor, b * factor)
}

function getContrastInk(hex: string): string {
    const rgb = parseHex(hex)
    if (!rgb) return '#000000'
    const [r, g, b] = rgb
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance > 0.52 ? '#000000' : '#ffffff'
}

function toRgba(hex: string, alpha: number): string {
    const rgb = parseHex(hex)
    if (!rgb) return `rgba(29, 185, 84, ${alpha})`
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

export function clearSpotifyTheme(): void {
    const root = document.documentElement
    for (const attr of DATA_ATTRS) {
        root.removeAttribute(attr)
    }
    for (const variable of CSS_VARS) {
        root.style.removeProperty(variable)
    }
}

export function applySpotifyTheme(
    config: SpotifyThemeConfig,
    overrides?: {
        enabled?: boolean | null
        shell?: boolean | null
        rightPanel?: boolean | null
        expanded?: boolean | null
    },
): void {
    const isEnabled = overrides?.enabled ?? config.enabled ?? true
    if (!isEnabled) {
        clearSpotifyTheme()
        return
    }

    const presetId: SpotifyPresetId =
        config.preset === 'oled' || config.preset === 'midnight' ? config.preset : 'classic'
    const palette = SPOTIFY_PRESETS[presetId]

    const rawAccent =
        config.useCustomAccent && parseHex(config.accentColor)
            ? config.accentColor
            : palette.defaultAccent
    const accentHover = shiftColor(rawAccent, 0.14)
    const accentPressed = shiftColor(rawAccent, -0.16)
    const onAccent = getContrastInk(rawAccent)
    const radius = Number.isFinite(config.cardRadius) ? Math.max(0, Math.min(24, config.cardRadius)) : 8
    const shellOn = overrides?.shell ?? config.fullSpotifyShell ?? true
    const expandedOn = shellOn && Boolean(overrides?.expanded)
    const rightPanelOn = shellOn && !expandedOn && (overrides?.rightPanel ?? config.showRightPanel ?? false)
    const cleanSidebarOn = config.cleanSidebar ?? true

    const root = document.documentElement
    root.setAttribute('data-ps-spotify', 'on')
    root.setAttribute('data-ps-spotify-shell', shellOn ? 'on' : 'off')
    root.setAttribute('data-ps-spotify-right-panel', rightPanelOn ? 'on' : 'off')
    root.setAttribute('data-ps-spotify-expanded', expandedOn ? 'on' : 'off')
    root.setAttribute('data-ps-spotify-clean-sidebar', cleanSidebarOn ? 'on' : 'off')
    root.setAttribute('data-ps-spotify-preset', presetId)
    root.setAttribute('data-ps-spotify-panels', config.floatingPanels ? 'on' : 'off')
    root.setAttribute('data-ps-spotify-player', config.spotifyPlayerBar ? 'on' : 'off')
    root.setAttribute('data-ps-spotify-type', config.spotifyTypography ? 'on' : 'off')
    root.setAttribute('data-ps-spotify-vibe', config.spotifyVibeGlow ? 'on' : 'off')

    root.style.setProperty('--sp-bg-shell', palette.bgShell)
    root.style.setProperty('--sp-bg-surface', palette.bgSurface)
    root.style.setProperty('--sp-bg-elevated', palette.bgElevated)
    root.style.setProperty('--sp-bg-card', palette.bgCard)
    root.style.setProperty('--sp-bg-card-hover', palette.bgCardHover)
    root.style.setProperty('--sp-bg-popover', palette.bgPopover)
    root.style.setProperty('--sp-bg-player', palette.bgPlayer)
    root.style.setProperty('--sp-bg-blur', palette.bgBlur)
    root.style.setProperty('--sp-border-subtle', palette.borderSubtle)
    root.style.setProperty('--sp-text-primary', palette.textPrimary)
    root.style.setProperty('--sp-text-secondary', palette.textSecondary)
    root.style.setProperty('--sp-text-muted', palette.textMuted)
    root.style.setProperty('--sp-accent', rawAccent)
    root.style.setProperty('--sp-accent-hover', accentHover)
    root.style.setProperty('--sp-accent-pressed', accentPressed)
    root.style.setProperty('--sp-accent-soft', toRgba(rawAccent, 0.18))
    root.style.setProperty('--sp-on-accent', onAccent)
    root.style.setProperty('--sp-radius', `${radius}px`)
}
