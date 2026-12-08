import { useEffect, useRef, useState } from 'react'

import type { AddonApi } from '@pulsesync/addon-sdk'
import { useCurrentTrack, usePlayer } from '@pulsesync/addon-sdk'

import { formatTime, getArtistNames, getCoverUrl, getDurationSec, getProgressSec } from '../utils/music'

interface SpotifyBottomPlayerProps {
    api: AddonApi
    rightPanelOpen: boolean
    expandedOpen: boolean
    lyricsOpen: boolean
    onToggleRightPanel: () => void
    onToggleLyrics: () => void
    onToggleExpanded: () => void
}

export function SpotifyBottomPlayer({
    api,
    rightPanelOpen,
    expandedOpen,
    lyricsOpen,
    onToggleRightPanel,
    onToggleLyrics,
    onToggleExpanded,
}: SpotifyBottomPlayerProps) {
    const player = usePlayer()
    const track = useCurrentTrack()

    const [liked, setLiked] = useState(false)
    const [seekingValue, setSeekingValue] = useState<number | null>(null)
    const [localVolume, setLocalVolume] = useState<number | null>(null)
    const lastNonZeroVolumeRef = useRef(0.75)

    const isPlaying = Boolean(player?.isPlaying)
    const shuffle = Boolean(player?.shuffle)
    const repeatMode = player?.repeatMode ?? 'none'
    const albumId = track?.albums?.[0]?.id != null ? String(track.albums[0].id) : undefined
    const primaryArtist = track?.artists?.[0]

    const progressSec = getProgressSec(player)
    const durationSec = getDurationSec(player, track)
    const displayProgress = seekingValue ?? progressSec
    const progressPct = durationSec > 0 ? Math.max(0, Math.min(100, (displayProgress / durationSec) * 100)) : 0

    const rawVolume = typeof player?.volume === 'number' ? player.volume : 1
    const effectiveVolume = localVolume ?? rawVolume
    const volumePct = Math.max(0, Math.min(100, effectiveVolume * 100))

    useEffect(() => {
        if (effectiveVolume > 0.01) {
            lastNonZeroVolumeRef.current = effectiveVolume
        }
    }, [effectiveVolume])

    useEffect(() => {
        if (!track?.id) {
            setLiked(false)
            return
        }
        let active = true
        api.client
            .isTrackLiked(track.id, albumId)
            .then(value => {
                if (active) setLiked(Boolean(value))
            })
            .catch(() => {})
        return () => {
            active = false
        }
    }, [api, track?.id, albumId])

    const handleToggleLike = async () => {
        if (!track?.id) return
        try {
            if (liked) {
                await api.client.unlikeTrack(track.id, albumId ? { albumId } : undefined)
                setLiked(false)
            } else {
                await api.client.likeTrack(track.id, albumId ? { albumId } : undefined)
                setLiked(true)
            }
        } catch {
            // ignore
        }
    }

    const handleCycleRepeat = () => {
        const nextMode = repeatMode === 'none' ? 'all' : repeatMode === 'all' ? 'one' : 'none'
        void api.client.setRepeatMode(nextMode)
    }

    const handleSeekCommit = (value: number) => {
        setSeekingValue(null)
        void api.client.setProgress(value)
    }

    const handleVolumeChange = (value: number) => {
        setLocalVolume(value)
        void api.client.setVolume(value)
    }

    const handleToggleMute = () => {
        if (effectiveVolume > 0.01) {
            lastNonZeroVolumeRef.current = effectiveVolume
            handleVolumeChange(0)
        } else {
            handleVolumeChange(lastNonZeroVolumeRef.current || 0.7)
        }
        window.setTimeout(() => setLocalVolume(null), 200)
    }

    const coverUrl = getCoverUrl(track?.coverUri, '200x200')
    const artistNames = getArtistNames(track)

    return (
        <footer className="sp-player-bar" role="contentinfo" aria-label="Плеер Spotify">
            {/* LEFT: Current track */}
            <div className="sp-player-left">
                {track ? (
                    <div key={track.id} className="sp-player-track-wrap">
                        <button
                            type="button"
                            className="sp-player-cover-btn"
                            title={rightPanelOpen ? 'Скрыть панель «Сейчас играет»' : 'Открыть панель «Сейчас играет»'}
                            onClick={onToggleRightPanel}
                        >
                            {coverUrl ? (
                                <img src={coverUrl} alt={track.title ?? ''} className="sp-player-cover" />
                            ) : (
                                <div className="sp-player-cover sp-player-cover-empty">♪</div>
                            )}
                        </button>
                        <div className="sp-player-track-info">
                            <button
                                type="button"
                                className="sp-player-title"
                                title={track.title || ''}
                                onClick={() => {
                                    if (albumId) void api.client.navigate(`/album?albumId=${encodeURIComponent(albumId)}`)
                                }}
                            >
                                {track.title || 'Без названия'}
                            </button>
                            <button
                                type="button"
                                className="sp-player-artist"
                                title={artistNames}
                                onClick={() => {
                                    if (primaryArtist?.id != null) {
                                        void api.client.navigate(`/artist?artistId=${encodeURIComponent(String(primaryArtist.id))}`)
                                    }
                                }}
                            >
                                {artistNames}
                            </button>
                        </div>
                        <button
                            type="button"
                            className={`sp-like-circle sp-like-circle-sm ${liked ? 'is-liked' : ''}`}
                            aria-label={liked ? 'Убрать из любимого' : 'Добавить в любимое'}
                            title={liked ? 'Убрать из любимого' : 'Добавить в любимое'}
                            onClick={() => void handleToggleLike()}
                        >
                            {liked ? (
                                <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
                                    <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm11.748-1.97a.75.75 0 0 0-1.06-1.06l-4.47 4.47-1.405-1.406a.75.75 0 1 0-1.061 1.06l2.466 2.467 5.53-5.53z" />
                                </svg>
                            ) : (
                                <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
                                    <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z" />
                                    <path d="M11.75 8a.75.75 0 0 1-.75.75H8.75V11a.75.75 0 0 1-1.5 0V8.75H5a.75.75 0 0 1 0-1.5h2.25V5a.75.75 0 0 1 1.5 0v2.25H11a.75.75 0 0 1 .75.75z" />
                                </svg>
                            )}
                        </button>
                    </div>
                ) : (
                    <div className="sp-player-idle">Выбери трек, чтобы начать слушать</div>
                )}
            </div>

            {/* CENTER: Controls + Progress bar */}
            <div className="sp-player-center">
                <div className="sp-player-controls">
                    <button
                        type="button"
                        className={`sp-ctrl-btn ${shuffle ? 'is-active' : ''}`}
                        aria-label="Перемешать"
                        title="Перемешать"
                        onClick={() => void api.client.toggleShuffle()}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M13.151.922a.75.75 0 1 0-1.06 1.06L13.109 3H11.16a3.75 3.75 0 0 0-2.873 1.34l-6.173 7.356A2.25 2.25 0 0 1 .39 12.5H0V14h.391a3.75 3.75 0 0 0 2.873-1.34l6.173-7.356a2.25 2.25 0 0 1 1.724-.804h1.947l-1.017 1.018a.75.75 0 0 0 1.06 1.06L15.98 3.75 13.15.922zM.391 3.5H0V2h.391c1.109 0 2.16.49 2.873 1.34L4.89 5.277l-.979 1.167-1.796-2.14A2.25 2.25 0 0 0 .39 3.5z" />
                            <path d="m7.5 10.723.98-1.167.957 1.14a2.25 2.25 0 0 0 1.724.804h1.947l-1.017-1.018a.75.75 0 1 1 1.06-1.06l2.829 2.828-2.829 2.828a.75.75 0 1 1-1.06-1.06L13.109 13H11.16a3.75 3.75 0 0 1-2.873-1.34l-.787-.938z" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        className="sp-ctrl-btn"
                        aria-label="Предыдущий трек"
                        title="Предыдущий трек"
                        onClick={() => void api.client.previous()}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M3.3 1a.7.7 0 0 1 .7.7v5.15l9.95-5.744a.7.7 0 0 1 1.05.606v12.575a.7.7 0 0 1-1.05.607L4 9.149V14.3a.7.7 0 0 1-.7.7H1.7a.7.7 0 0 1-.7-.7V1.7a.7.7 0 0 1 .7-.7h1.6z" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        className="sp-play-circle-white"
                        aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
                        title={isPlaying ? 'Пауза' : 'Воспроизвести'}
                        onClick={() => void api.client.togglePlayPause()}
                    >
                        {isPlaying ? (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M2.7 1a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7H2.7zm8 0a.7.7 0 0 0-.7.7v12.6a.7.7 0 0 0 .7.7h2.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-2.6z" />
                            </svg>
                        ) : (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ marginLeft: '2px' }}>
                                <path d="M3 1.713a.7.7 0 0 1 1.05-.607l10.89 6.288a.7.7 0 0 1 0 1.212L4.05 14.894A.7.7 0 0 1 3 14.288V1.713z" />
                            </svg>
                        )}
                    </button>

                    <button
                        type="button"
                        className="sp-ctrl-btn"
                        aria-label="Следующий трек"
                        title="Следующий трек"
                        onClick={() => void api.client.next()}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M12.7 1a.7.7 0 0 0-.7.7v5.15L2.05 1.107A.7.7 0 0 0 1 1.712v12.575a.7.7 0 0 0 1.05.607L12 9.149V14.3a.7.7 0 0 0 .7.7h1.6a.7.7 0 0 0 .7-.7V1.7a.7.7 0 0 0-.7-.7h-1.6z" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        className={`sp-ctrl-btn ${repeatMode !== 'none' ? 'is-active' : ''}`}
                        aria-label="Повтор"
                        title={repeatMode === 'one' ? 'Повтор трека' : repeatMode === 'all' ? 'Повтор очереди' : 'Повтор выкл'}
                        onClick={handleCycleRepeat}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M0 4.75A3.75 3.75 0 0 1 3.75 1h8.5A3.75 3.75 0 0 1 16 4.75v5a3.75 3.75 0 0 1-3.75 3.75H9.81l1.018 1.018a.75.75 0 1 1-1.06 1.06L6.939 12.75l2.829-2.828a.75.75 0 1 1 1.06 1.06L9.811 12h2.439a2.25 2.25 0 0 0 2.25-2.25v-5a2.25 2.25 0 0 0-2.25-2.25h-8.5A2.25 2.25 0 0 0 1.5 4.75v5A2.25 2.25 0 0 0 3.75 12H5v1.5H3.75A3.75 3.75 0 0 1 0 9.75v-5z" />
                        </svg>
                        {repeatMode === 'one' && <span className="sp-repeat-one">1</span>}
                    </button>
                </div>

                <div className="sp-progress-row">
                    <span className="sp-time">{formatTime(displayProgress)}</span>
                    <div className="sp-slider-wrap" style={{ '--sp-pct': `${progressPct}%` } as React.CSSProperties}>
                        <div className="sp-slider-track">
                            <div className="sp-slider-fill" />
                        </div>
                        <input
                            type="range"
                            className="sp-slider-input"
                            min={0}
                            max={Math.max(durationSec, 1)}
                            step={0.5}
                            value={Math.min(displayProgress, Math.max(durationSec, 1))}
                            aria-label="Перемотка трека"
                            onChange={e => setSeekingValue(Number(e.target.value))}
                            onMouseUp={e => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                            onTouchEnd={e => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                            onKeyUp={e => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                        />
                    </div>
                    <span className="sp-time">{formatTime(durationSec)}</span>
                </div>
            </div>

            {/* RIGHT: Now Playing toggle, Lyrics, Volume, Fullscreen */}
            <div className="sp-player-right">
                <button
                    type="button"
                    className={`sp-ctrl-btn ${rightPanelOpen ? 'is-active' : ''}`}
                    title="Панель «Сейчас играет»"
                    aria-label="Панель «Сейчас играет»"
                    onClick={onToggleRightPanel}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M11.196 8 6 5v6l5.196-3z" />
                        <path d="M15.002 1.75A1.75 1.75 0 0 0 13.252 0h-10.5a1.75 1.75 0 0 0-1.75 1.75v12.5c0 .966.783 1.75 1.75 1.75h10.5a1.75 1.75 0 0 0 1.75-1.75V1.75zm-1.75-.25a.25.25 0 0 1 .25.25v12.5a.25.25 0 0 1-.25.25h-10.5a.25.25 0 0 1-.25-.25V1.75a.25.25 0 0 1 .25-.25h10.5z" />
                    </svg>
                </button>

                <button
                    type="button"
                    className={`sp-ctrl-btn ${lyricsOpen ? 'is-active' : ''}`}
                    title="Текст песни"
                    aria-label="Текст песни"
                    onClick={onToggleLyrics}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M13.426 2.574a2.831 2.831 0 0 0-4.797 1.55l3.247 3.247a2.831 2.831 0 0 0 1.55-4.797zM10.5 8.118l-2.619-2.62A63303.13 63303.13 0 0 0 4.74 9.075L2.065 12.12a1.287 1.287 0 0 0 1.816 1.816l3.06-2.688 3.56-3.129zM7.12 4.094a4.331 4.331 0 1 1 4.786 4.786l-3.974 3.493-3.06 2.689a2.787 2.787 0 0 1-3.933-3.933l2.676-3.045 3.505-3.99z" />
                    </svg>
                </button>

                <div className="sp-volume-group">
                    <button
                        type="button"
                        className="sp-ctrl-btn"
                        aria-label={effectiveVolume <= 0.01 ? 'Включить звук' : 'Выключить звук'}
                        title="Громкость"
                        onClick={handleToggleMute}
                    >
                        {effectiveVolume <= 0.01 ? (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M13.86 5.47a.75.75 0 0 0-1.061 0l-1.47 1.47-1.47-1.47A.75.75 0 0 0 8.8 6.53L10.269 8l-1.47 1.47a.75.75 0 1 0 1.06 1.06l1.47-1.47 1.47 1.47a.75.75 0 0 0 1.06-1.06L12.39 8l1.47-1.47a.75.75 0 0 0 0-1.06z" />
                                <path d="M10.116 1.5A.75.75 0 0 0 8.991.85l-6.925 4a3.642 3.642 0 0 0-1.33 4.967 3.639 3.639 0 0 0 1.33 1.332l6.925 4a.75.75 0 0 0 1.125-.649v-1.906a4.73 4.73 0 0 1-1.5-.694v1.3L2.817 9.852a2.141 2.141 0 0 1-.781-2.92c.187-.324.456-.594.78-.782l5.8-3.35v1.3c.45-.313.956-.55 1.5-.694V1.5z" />
                            </svg>
                        ) : (
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                <path d="M9.741.85a.75.75 0 0 1 .375.65v13a.75.75 0 0 1-1.125.65l-6.925-4a3.642 3.642 0 0 1-1.33-4.967 3.639 3.639 0 0 1 1.33-1.332l6.925-4a.75.75 0 0 1 .75 0zm-6.924 5.3a2.139 2.139 0 0 0 0 3.7l5.8 3.35V2.8l-5.8 3.35zm8.683 4.29V5.56a2.75 2.75 0 0 1 0 4.88z" />
                                <path d="M11.5 13.614a5.752 5.752 0 0 0 0-11.228v1.55a4.252 4.252 0 0 1 0 8.127v1.55z" />
                            </svg>
                        )}
                    </button>
                    <div className="sp-slider-wrap sp-volume-slider" style={{ '--sp-pct': `${volumePct}%` } as React.CSSProperties}>
                        <div className="sp-slider-track">
                            <div className="sp-slider-fill" />
                        </div>
                        <input
                            type="range"
                            className="sp-slider-input"
                            min={0}
                            max={1}
                            step={0.02}
                            value={effectiveVolume}
                            aria-label="Громкость"
                            onChange={e => handleVolumeChange(Number(e.target.value))}
                            onMouseUp={() => setLocalVolume(null)}
                            onTouchEnd={() => setLocalVolume(null)}
                        />
                    </div>
                </div>

                <button
                    type="button"
                    className={`sp-ctrl-btn ${expandedOpen ? 'is-active' : ''}`}
                    title={expandedOpen ? 'Свернуть трек (Esc)' : 'Развернуть трек на весь экран'}
                    aria-label={expandedOpen ? 'Свернуть трек' : 'Развернуть трек'}
                    onClick={onToggleExpanded}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M6.53 9.47a.75.75 0 0 1 0 1.06l-2.72 2.72h1.018a.75.75 0 0 1 0 1.5H1.25v-3.579a.75.75 0 0 1 1.5 0v1.018l2.72-2.72a.75.75 0 0 1 1.06 0zm2.94-2.94a.75.75 0 0 1 0-1.06l2.72-2.72h-1.018a.75.75 0 1 1 0-1.5h3.578v3.579a.75.75 0 0 1-1.5 0V3.81l-2.72 2.72a.75.75 0 0 1-1.06 0z" />
                    </svg>
                </button>
            </div>
        </footer>
    )
}
