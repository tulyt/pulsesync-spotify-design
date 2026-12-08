import { useEffect, useRef, useState } from 'react'

import type { AddonApi, NativeLyricsLine } from '@pulsesync/addon-sdk'
import { useCurrentTrack, usePlayer, useQueue } from '@pulsesync/addon-sdk'

import { formatTime, getArtistNames, getCoverUrl, getDurationSec, getProgressSec } from '../utils/music'

export type ExpandedTab = 'cover' | 'queue' | 'lyrics'

interface SpotifyExpandedViewProps {
    api: AddonApi
    isOpen: boolean
    activeTab: ExpandedTab
    onTabChange: (tab: ExpandedTab) => void
    onClose: () => void
}

export function SpotifyExpandedView({
    api,
    isOpen,
    activeTab,
    onTabChange,
    onClose,
}: SpotifyExpandedViewProps) {
    const track = useCurrentTrack()
    const player = usePlayer()
    const queue = useQueue()
    const [lyricLines, setLyricLines] = useState<readonly NativeLyricsLine[]>([])
    const scrollRef = useRef<HTMLDivElement | null>(null)
    const activeLineRef = useRef<HTMLButtonElement | null>(null)

    useEffect(() => {
        if (!isOpen || activeTab !== 'lyrics') return
        let alive = true
        let unsub: (() => void) | undefined

        try {
            const nativeApi = api.nativeLyrics
            if (nativeApi?.getSnapshot) {
                void nativeApi
                    .getSnapshot()
                    .then(snap => {
                        if (alive && snap?.lines) setLyricLines(snap.lines)
                    })
                    .catch(() => {})
            }
            if (nativeApi?.onChange) {
                unsub = nativeApi.onChange(snap => {
                    if (alive && snap?.lines) setLyricLines(snap.lines)
                })
            }
        } catch {
            // Host may not expose nativeLyrics in this version
        }

        return () => {
            alive = false
            try {
                unsub?.()
            } catch {
                // ignore
            }
        }
    }, [api, isOpen, activeTab, track?.id])

    useEffect(() => {
        if (!isOpen) return
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose()
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [isOpen, onClose])

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }, [activeTab])

    const albumId = track?.albums?.[0]?.id != null ? String(track.albums[0].id) : undefined
    const albumTitle = track?.albums?.[0]?.title || track?.title || 'Сейчас играет'
    const primaryArtist = track?.artists?.[0]
    const artistNames = getArtistNames(track)
    const coverUrl = getCoverUrl(track?.coverUri, '1000x1000')
    const durationSec = getDurationSec(player, track)
    const progressMs = getProgressSec(player) * 1000

    const derived = track?.derivedColors
    const bgTop = derived?.average || derived?.accent || '#124c78'
    const bgMid = derived?.miniPlayer || '#0b2c47'

    const nextItems = (() => {
        if (!queue?.items || queue.items.length === 0) return []
        const start = typeof queue.currentIndex === 'number' && queue.currentIndex >= 0 ? queue.currentIndex + 1 : 1
        return queue.items.slice(start, start + 30)
    })()

    const activeLineIndex = (() => {
        if (lyricLines.length === 0) return -1
        let idx = -1
        for (let i = 0; i < lyricLines.length; i++) {
            if (progressMs >= lyricLines[i].startMs) {
                idx = i
            } else {
                break
            }
        }
        return idx
    })()

    useEffect(() => {
        if (activeTab === 'lyrics' && isOpen && activeLineRef.current) {
            activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
    }, [activeTab, isOpen, activeLineIndex])

    const handleNavigate = (path: string) => {
        onClose()
        void api.client.navigate(path)
    }

    return (
        <section
            className="sp-expanded-view"
            data-open={isOpen ? 'true' : 'false'}
            aria-hidden={!isOpen}
            aria-label="Развёрнутый просмотр трека"
            style={
                {
                    '--sp-exp-top': bgTop,
                    '--sp-exp-mid': bgMid,
                } as React.CSSProperties
            }
        >
            <div className="sp-expanded-header">
                <button
                    type="button"
                    className="sp-expanded-context"
                    title={albumTitle}
                    onClick={() => {
                        if (albumId) handleNavigate(`/album?albumId=${encodeURIComponent(albumId)}`)
                    }}
                >
                    {albumTitle}
                </button>

                <div className="sp-expanded-actions">
                    <button
                        type="button"
                        className={`sp-exp-icon-btn ${activeTab === 'cover' ? 'is-current' : ''}`}
                        title="Обложка"
                        aria-label="Обложка"
                        onClick={() => onTabChange('cover')}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z" />
                            <circle cx="8" cy="8" r="2.5" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        className={`sp-exp-icon-btn ${activeTab === 'queue' ? 'is-current' : ''}`}
                        title="Очередь"
                        aria-label="Очередь"
                        onClick={() => onTabChange('queue')}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M15 15H1v-1.5h14V15zm0-4.5H1V9h14v1.5zm-14-7A2.5 2.5 0 0 1 3.5 1h9a2.5 2.5 0 0 1 0 5h-9A2.5 2.5 0 0 1 1 3.5zm2.5-1a1 1 0 0 0 0 2h9a1 1 0 1 0 0-2h-9z" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        className={`sp-exp-icon-btn ${activeTab === 'lyrics' ? 'is-current' : ''}`}
                        title="Текст песни"
                        aria-label="Текст песни"
                        onClick={() => onTabChange('lyrics')}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M13.426 2.574a2.831 2.831 0 0 0-4.797 1.55l3.247 3.247a2.831 2.831 0 0 0 1.55-4.797zM10.5 8.118l-2.619-2.62A63303.13 63303.13 0 0 0 4.74 9.075L2.065 12.12a1.287 1.287 0 0 0 1.816 1.816l3.06-2.688 3.56-3.129zM7.12 4.094a4.331 4.331 0 1 1 4.786 4.786l-3.974 3.493-3.06 2.689a2.787 2.787 0 0 1-3.933-3.933l2.676-3.045 3.505-3.99z" />
                        </svg>
                    </button>

                    <span className="sp-exp-divider" />

                    <button
                        type="button"
                        className="sp-exp-icon-btn"
                        title="Свернуть (Esc)"
                        aria-label="Свернуть"
                        onClick={onClose}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M6.53 9.47a.75.75 0 0 1 0 1.06l-2.72 2.72h1.018a.75.75 0 0 1 0 1.5H1.25v-3.579a.75.75 0 0 1 1.5 0v1.018l2.72-2.72a.75.75 0 0 1 1.06 0zm2.94-2.94a.75.75 0 0 1 0-1.06l2.72-2.72h-1.018a.75.75 0 1 1 0-1.5h3.578v3.579a.75.75 0 0 1-1.5 0V3.81l-2.72 2.72a.75.75 0 0 1-1.06 0z" />
                        </svg>
                    </button>
                </div>
            </div>

            <div className="sp-expanded-scroll" ref={scrollRef}>
                {activeTab === 'cover' && (
                    <>
                        <div key={track?.id ?? 'empty'} className="sp-expanded-stage">
                            <div className="sp-expanded-cover-wrap">
                                {coverUrl ? (
                                    <img src={coverUrl} alt={track?.title ?? ''} className="sp-expanded-cover" />
                                ) : (
                                    <div className="sp-expanded-cover sp-expanded-cover-empty">♪</div>
                                )}
                            </div>
                        </div>

                        <div className="sp-expanded-cards">
                            {/* Left Card: Об исполнителе */}
                            <div className="sp-exp-card sp-exp-artist-card">
                                {coverUrl && (
                                    <div
                                        className="sp-exp-artist-bg"
                                        style={{ backgroundImage: `url("${coverUrl}")` }}
                                    />
                                )}
                                <div className="sp-exp-artist-overlay">
                                    <div className="sp-exp-card-title">Об исполнителе</div>
                                    <div className="sp-exp-artist-footer">
                                        <div className="sp-exp-artist-name-row">
                                            <span className="sp-exp-artist-name">
                                                {primaryArtist?.name || artistNames || 'Исполнитель'}
                                            </span>
                                            {primaryArtist?.name && (
                                                <span className="sp-verified-dot" title="Исполнитель">✓</span>
                                            )}
                                        </div>
                                        {primaryArtist?.id != null && (
                                            <button
                                                type="button"
                                                className="sp-outline-pill"
                                                onClick={() =>
                                                    handleNavigate(`/artist?artistId=${encodeURIComponent(String(primaryArtist.id))}`)
                                                }
                                            >
                                                Открыть профиль
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Right Card: Сведения */}
                            <div className="sp-exp-card sp-exp-credits-card">
                                <div className="sp-exp-card-header">
                                    <span className="sp-exp-card-title">Сведения</span>
                                    {albumId && (
                                        <button
                                            type="button"
                                            className="sp-exp-show-all"
                                            onClick={() => handleNavigate(`/album?albumId=${encodeURIComponent(albumId)}`)}
                                        >
                                            Открыть альбом
                                        </button>
                                    )}
                                </div>

                                <div className="sp-exp-credit-list">
                                    <div className="sp-exp-credit-row">
                                        <div>
                                            <div className="sp-exp-credit-main">{track?.title || 'Нет трека'}</div>
                                            <div className="sp-exp-credit-sub">Название трека</div>
                                        </div>
                                        <span className="sp-exp-credit-meta">{formatTime(durationSec)}</span>
                                    </div>

                                    {artistNames && (
                                        <div className="sp-exp-credit-row">
                                            <div>
                                                <div className="sp-exp-credit-main">{artistNames}</div>
                                                <div className="sp-exp-credit-sub">Основной исполнитель</div>
                                            </div>
                                        </div>
                                    )}

                                    {track?.albums?.[0]?.title && (
                                        <div className="sp-exp-credit-row">
                                            <div>
                                                <div className="sp-exp-credit-main">{track.albums[0].title}</div>
                                                <div className="sp-exp-credit-sub">Альбом</div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {nextItems.length > 0 && (
                                    <div className="sp-exp-next-block">
                                        <div className="sp-exp-next-label">Далее в очереди</div>
                                        <div className="sp-queue-list">
                                            {nextItems.slice(0, 3).map((item, idx) => {
                                                const itemCover = getCoverUrl(item.coverUri, '100x100')
                                                const itemAlbumId =
                                                    item.albums?.[0]?.id != null ? String(item.albums[0].id) : undefined
                                                return (
                                                    <button
                                                        key={`${item.id}-${idx}`}
                                                        type="button"
                                                        className="sp-queue-item"
                                                        onClick={() =>
                                                            void api.client.playTrackById(
                                                                item.id,
                                                                itemAlbumId ? { albumId: itemAlbumId } : undefined,
                                                            )
                                                        }
                                                    >
                                                        {itemCover ? (
                                                            <img src={itemCover} alt="" className="sp-queue-thumb" />
                                                        ) : (
                                                            <div className="sp-queue-thumb sp-queue-thumb-empty">♪</div>
                                                        )}
                                                        <div className="sp-queue-meta">
                                                            <div className="sp-queue-title">{item.title || 'Трек'}</div>
                                                            <div className="sp-queue-artist">{getArtistNames(item)}</div>
                                                        </div>
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </>
                )}

                {activeTab === 'queue' && (
                    <div className="sp-exp-pane">
                        <h2 className="sp-exp-pane-title">Очередь</h2>

                        {track && (
                            <div className="sp-exp-queue-section">
                                <div className="sp-exp-queue-label">Сейчас играет</div>
                                <div className="sp-exp-queue-row is-playing">
                                    {coverUrl ? (
                                        <img src={coverUrl} alt="" className="sp-queue-thumb" />
                                    ) : (
                                        <div className="sp-queue-thumb sp-queue-thumb-empty">♪</div>
                                    )}
                                    <div className="sp-queue-meta">
                                        <div className="sp-queue-title">{track.title || 'Трек'}</div>
                                        <div className="sp-queue-artist">{artistNames}</div>
                                    </div>
                                    <span className="sp-exp-credit-meta">{formatTime(durationSec)}</span>
                                </div>
                            </div>
                        )}

                        <div className="sp-exp-queue-section">
                            <div className="sp-exp-queue-label">Далее</div>
                            {nextItems.length > 0 ? (
                                <div className="sp-exp-queue-full">
                                    {nextItems.map((item, idx) => {
                                        const itemCover = getCoverUrl(item.coverUri, '100x100')
                                        const itemAlbumId =
                                            item.albums?.[0]?.id != null ? String(item.albums[0].id) : undefined
                                        const itemDur =
                                            typeof item.durationMs === 'number'
                                                ? item.durationMs / 1000
                                                : typeof item.duration === 'number'
                                                  ? item.duration > 10000
                                                      ? item.duration / 1000
                                                      : item.duration
                                                  : 0
                                        return (
                                            <button
                                                key={`${item.id}-${idx}`}
                                                type="button"
                                                className="sp-exp-queue-row"
                                                onClick={() =>
                                                    void api.client.playTrackById(
                                                        item.id,
                                                        itemAlbumId ? { albumId: itemAlbumId } : undefined,
                                                    )
                                                }
                                            >
                                                <span className="sp-exp-queue-num">{idx + 1}</span>
                                                {itemCover ? (
                                                    <img src={itemCover} alt="" className="sp-queue-thumb" />
                                                ) : (
                                                    <div className="sp-queue-thumb sp-queue-thumb-empty">♪</div>
                                                )}
                                                <div className="sp-queue-meta">
                                                    <div className="sp-queue-title">{item.title || 'Трек'}</div>
                                                    <div className="sp-queue-artist">{getArtistNames(item)}</div>
                                                </div>
                                                {itemDur > 0 && (
                                                    <span className="sp-exp-credit-meta">{formatTime(itemDur)}</span>
                                                )}
                                            </button>
                                        )
                                    })}
                                </div>
                            ) : (
                                <div className="sp-exp-empty-msg">Очередь пуста</div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'lyrics' && (
                    <div className="sp-exp-pane sp-exp-lyrics-pane">
                        {lyricLines.length > 0 ? (
                            <div className="sp-exp-lyrics-list">
                                {lyricLines.map((line, index) => {
                                    const isActive = index === activeLineIndex
                                    const isPassed = activeLineIndex >= 0 && index < activeLineIndex
                                    return (
                                        <button
                                            key={`${line.startMs}-${index}`}
                                            ref={isActive ? activeLineRef : null}
                                            type="button"
                                            className={`sp-exp-lyric-line ${isActive ? 'is-active' : ''} ${isPassed ? 'is-passed' : ''}`}
                                            onClick={() => void api.client.setProgress(line.startMs / 1000)}
                                        >
                                            {line.text || '♪'}
                                        </button>
                                    )
                                })}
                            </div>
                        ) : (
                            <div className="sp-exp-lyrics-empty">
                                <div className="sp-exp-empty-title">Текст песни не найден</div>
                                <div className="sp-exp-empty-msg">
                                    Для этого трека нет синхронизированного текста или он ещё загружается.
                                </div>
                                <button
                                    type="button"
                                    className="sp-outline-pill"
                                    onClick={() => {
                                        onClose()
                                        void api.client.openFullscreenPlayer('lyrics')
                                    }}
                                >
                                    Открыть нативный экран текста
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    )
}
