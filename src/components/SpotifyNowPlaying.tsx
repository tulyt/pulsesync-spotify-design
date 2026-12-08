import { useEffect, useState } from 'react'

import type { AddonApi } from '@pulsesync/addon-sdk'
import { useCurrentTrack, useQueue } from '@pulsesync/addon-sdk'

import { getArtistNames, getCoverUrl } from '../utils/music'

interface SpotifyNowPlayingProps {
    api: AddonApi
    isOpen: boolean
    onClose: () => void
}

export function SpotifyNowPlaying({ api, isOpen, onClose }: SpotifyNowPlayingProps) {
    const track = useCurrentTrack()
    const queue = useQueue()
    const [liked, setLiked] = useState(false)

    const albumId = track?.albums?.[0]?.id != null ? String(track.albums[0].id) : undefined
    const primaryArtist = track?.artists?.[0]
    const albumTitle = track?.albums?.[0]?.title || 'Сейчас играет'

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

    const coverUrl = getCoverUrl(track?.coverUri, '600x600')
    const artistNames = getArtistNames(track)

    const nextItems = (() => {
        if (!queue?.items || queue.items.length === 0) return []
        const start = typeof queue.currentIndex === 'number' && queue.currentIndex >= 0 ? queue.currentIndex + 1 : 1
        return queue.items.slice(start, start + 4)
    })()

    return (
        <aside
            className="sp-right-panel"
            data-open={isOpen ? 'true' : 'false'}
            aria-hidden={!isOpen}
            aria-label="Сейчас играет"
        >
            <div className="sp-right-header">
                <button
                    type="button"
                    className="sp-right-context"
                    title={albumTitle}
                    onClick={() => {
                        if (albumId) void api.client.navigate(`/album?albumId=${encodeURIComponent(albumId)}`)
                    }}
                >
                    {albumTitle}
                </button>
                <button
                    type="button"
                    className="sp-right-close"
                    aria-label="Скрыть панель"
                    title="Скрыть панель"
                    onClick={onClose}
                >
                    ×
                </button>
            </div>

            <div className="sp-right-scroll">
                {track ? (
                    <div key={track.id} className="sp-np-content-anim">
                        <div className="sp-np-cover-wrap">
                            {coverUrl ? (
                                <img src={coverUrl} alt={track.title ?? ''} className="sp-np-cover" />
                            ) : (
                                <div className="sp-np-cover sp-np-cover-empty">♪</div>
                            )}
                        </div>

                        <div className="sp-np-meta-row">
                            <div className="sp-np-titles">
                                <button
                                    type="button"
                                    className="sp-np-track-title"
                                    onClick={() => {
                                        if (albumId) void api.client.navigate(`/album?albumId=${encodeURIComponent(albumId)}`)
                                    }}
                                >
                                    {track.title || 'Без названия'}
                                </button>
                                <button
                                    type="button"
                                    className="sp-np-artist"
                                    onClick={() => {
                                        if (primaryArtist?.id != null) {
                                            void api.client.navigate(`/artist?artistId=${encodeURIComponent(String(primaryArtist.id))}`)
                                        }
                                    }}
                                >
                                    {artistNames || 'Неизвестный исполнитель'}
                                </button>
                            </div>

                            <button
                                type="button"
                                className={`sp-like-circle ${liked ? 'is-liked' : ''}`}
                                aria-label={liked ? 'Убрать из любимого' : 'Добавить в любимое'}
                                title={liked ? 'Убрать из любимого' : 'Добавить в любимое'}
                                onClick={() => void handleToggleLike()}
                            >
                                {liked ? (
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                        <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8zm11.748-1.97a.75.75 0 0 0-1.06-1.06l-4.47 4.47-1.405-1.406a.75.75 0 1 0-1.061 1.06l2.466 2.467 5.53-5.53z" />
                                    </svg>
                                ) : (
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                                        <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8z" />
                                        <path d="M11.75 8a.75.75 0 0 1-.75.75H8.75V11a.75.75 0 0 1-1.5 0V8.75H5a.75.75 0 0 1 0-1.5h2.25V5a.75.75 0 0 1 1.5 0v2.25H11a.75.75 0 0 1 .75.75z" />
                                    </svg>
                                )}
                            </button>
                        </div>

                        {primaryArtist?.name && (
                            <section className="sp-card-box">
                                <div className="sp-card-box-label">Об исполнителе</div>
                                <div className="sp-artist-card-row">
                                    {coverUrl && (
                                        <img src={coverUrl} alt={primaryArtist.name} className="sp-artist-avatar" />
                                    )}
                                    <div className="sp-artist-info">
                                        <div className="sp-artist-name">
                                            <span>{primaryArtist.name}</span>
                                            <span className="sp-verified-dot" title="Исполнитель">✓</span>
                                        </div>
                                        {primaryArtist.id != null && (
                                            <button
                                                type="button"
                                                className="sp-outline-pill"
                                                onClick={() => void api.client.navigate(`/artist?artistId=${encodeURIComponent(String(primaryArtist.id))}`)}
                                            >
                                                Открыть профиль
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </section>
                        )}

                        {nextItems.length > 0 && (
                            <section className="sp-card-box">
                                <div className="sp-card-box-header">
                                    <span className="sp-card-box-label">Далее в очереди</span>
                                </div>
                                <div className="sp-queue-list">
                                    {nextItems.map((item, idx) => {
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
                            </section>
                        )}
                    </div>
                ) : (
                    <div className="sp-np-empty">
                        <div className="sp-np-empty-icon">♪</div>
                        <div className="sp-np-empty-title">Ничего не воспроизводится</div>
                        <div className="sp-np-empty-sub">Включи любой трек или плейлист — здесь появится обложка, исполнитель и очередь.</div>
                    </div>
                )}
            </div>
        </aside>
    )
}
