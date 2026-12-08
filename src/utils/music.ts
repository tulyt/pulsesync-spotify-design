import type { CurrentTrack, PlayerSnapshot } from '@pulsesync/addon-sdk'

export function getCoverUrl(coverUri?: string | null, size = '400x400'): string | null {
    if (!coverUri) return null
    const replaced = coverUri.replace('%%', size)
    if (/^(https?:|data:|blob:)/i.test(replaced)) return replaced
    return `https://${replaced.replace(/^\/+/, '')}`
}

export function formatTime(seconds: number | null | undefined): string {
    if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return '0:00'
    const total = Math.floor(seconds)
    const mins = Math.floor(total / 60)
    const secs = total % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function getProgressSec(player: PlayerSnapshot | null): number {
    if (!player || player.progress == null) return 0
    if (typeof player.progress === 'number') return player.progress
    return typeof player.progress.position === 'number' ? player.progress.position : 0
}

export function getDurationSec(player: PlayerSnapshot | null, track: CurrentTrack | null): number {
    if (player && typeof player.duration === 'number' && player.duration > 0) {
        return player.duration
    }
    if (player && player.progress && typeof player.progress === 'object' && typeof player.progress.duration === 'number' && player.progress.duration > 0) {
        return player.progress.duration
    }
    if (track && typeof track.durationMs === 'number' && track.durationMs > 0) {
        return track.durationMs / 1000
    }
    if (track && typeof track.duration === 'number' && track.duration > 0) {
        return track.duration > 10000 ? track.duration / 1000 : track.duration
    }
    return 0
}

export function getArtistNames(track: CurrentTrack | null): string {
    if (!track?.artists || track.artists.length === 0) return ''
    return track.artists
        .map(artist => artist.name)
        .filter(Boolean)
        .join(', ')
}
