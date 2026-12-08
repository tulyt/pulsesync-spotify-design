import { useEffect, useState } from 'react'

import type { AddonApi } from '@pulsesync/addon-sdk'
import { YandexMusicIcon, useRoute } from '@pulsesync/addon-sdk'

interface SpotifyTopBarProps {
    api: AddonApi
    rightPanelOpen: boolean
    onToggleRightPanel: () => void
    onNavigate?: () => void
}

export function SpotifyTopBar({
    api,
    rightPanelOpen,
    onToggleRightPanel,
    onNavigate,
}: SpotifyTopBarProps) {
    const route = useRoute()
    const [query, setQuery] = useState('')
    const [userInitial, setUserInitial] = useState('S')

    useEffect(() => {
        let active = true
        api.user
            .getLogin()
            .then(login => {
                if (active && login && login.trim().length > 0) {
                    setUserInitial(login.trim()[0].toUpperCase())
                }
            })
            .catch(() => {})
        return () => {
            active = false
        }
    }, [api])

    const isHome = route?.pathname === '/' || route?.pathname === '/home' || route?.pathname === '/trends'
    const isCollection = route?.pathname?.startsWith('/collection') ?? false

    // Mark the active navigation item in the left sidebar based on live route, native state & clicks
    useEffect(() => {
        const getNavCandidates = (navbar: Element): HTMLElement[] => {
            const navRect = navbar.getBoundingClientRect()
            return Array.from(navbar.querySelectorAll<HTMLElement>('a, button')).filter(el => {
                // Exclude bottom user/Plus card (only check ancestors strictly INSIDE navbar)
                const blocked = el.closest('[class*="User"], [class*="Profile"], [class*="Plus"], [class*="Avatar"], [class*="Logo"]')
                if (blocked && navbar.contains(blocked) && blocked !== navbar) {
                    return false
                }
                const rect = el.getBoundingClientRect()
                if (rect.width < 40 || rect.height < 20) return false
                // Ignore the bottom profile/Plus footer area of the sidebar
                if (navRect.height > 200 && rect.top > navRect.bottom - 88) return false
                const text = (el.textContent || '').trim()
                return text.length > 0
            })
        }

        const applyActive = (navbar: Element, target: HTMLElement | null) => {
            navbar.querySelectorAll('[data-sp-active]').forEach(el => {
                if (el !== target) el.removeAttribute('data-sp-active')
            })
            if (target && target.getAttribute('data-sp-active') !== 'true') {
                target.setAttribute('data-sp-active', 'true')
            }
        }

        const syncActiveNav = () => {
            const navbar = document.querySelector('[class*="Navbar_root__"]')
            if (!navbar) return

            const candidates = getNavCandidates(navbar)
            if (candidates.length === 0) return

            const currentPath = (route?.pathname || window.location.pathname || '/').replace(/\/+$/, '') || '/'

            // 1. Native aria-current="page" or Yandex Music's "_selected" icon sprite
            const nativeMatch = candidates.find(el => {
                if (el.getAttribute('aria-current') === 'page') return true
                const useEl = el.querySelector('use')
                const href = useEl?.getAttribute('href') || useEl?.getAttribute('xlink:href') || ''
                if (href.includes('_selected')) return true
                const cls = typeof el.className === 'string' ? el.className : ''
                return /(?:^|_|-)(?:selected|active|isActive)(?:$|_|-)/i.test(cls)
            })
            if (nativeMatch) {
                applyActive(navbar, nativeMatch)
                return
            }

            // 2. Match real internal href against currentPath
            let bestMatch: HTMLElement | null = null
            let bestScore = 0

            for (const el of candidates) {
                const rawHref = el.getAttribute('href')?.trim()
                if (!rawHref || !rawHref.startsWith('/') || rawHref.startsWith('/#')) continue

                const linkPath = rawHref.split('?')[0].replace(/\/+$/, '') || '/'
                let score = 0
                if (linkPath === currentPath) {
                    score = 100 + linkPath.length
                } else if (linkPath !== '/' && currentPath.startsWith(`${linkPath}/`)) {
                    score = 50 + linkPath.length
                }

                if (score > bestScore) {
                    bestScore = score
                    bestMatch = el
                }
            }

            // 3. Route-to-section fallback for Yandex Music Desktop routes
            if (!bestMatch) {
                const matchByText = (keywords: string[]) =>
                    candidates.find(el => {
                        const text = (el.textContent || '').trim().toLowerCase()
                        return keywords.some(k => text.includes(k))
                    }) ?? null

                if (currentPath === '/' || currentPath.startsWith('/vibe')) {
                    bestMatch = matchByText(['моя волна', 'my vibe'])
                } else if (
                    currentPath.startsWith('/home') ||
                    currentPath.startsWith('/trends') ||
                    currentPath.startsWith('/chart') ||
                    currentPath.startsWith('/for-you') ||
                    currentPath.startsWith('/main')
                ) {
                    bestMatch = matchByText(['для вас', 'тренды', 'for you', 'trends'])
                } else if (
                    currentPath.startsWith('/collection') ||
                    currentPath.startsWith('/library') ||
                    currentPath.startsWith('/playlists')
                ) {
                    bestMatch = matchByText(['коллекция', 'collection', 'library'])
                } else if (currentPath.startsWith('/settings')) {
                    bestMatch = matchByText(['настройки', 'settings'])
                }
            }

            if (bestMatch) {
                applyActive(navbar, bestMatch)
            }
        }

        syncActiveNav()
        const timer1 = window.setTimeout(syncActiveNav, 120)
        const timer2 = window.setTimeout(syncActiveNav, 450)

        const navbar = document.querySelector('[class*="Navbar_root__"]')
        const onNavClick = (event: Event) => {
            if (!navbar) return
            const clicked = (event.target as Element | null)?.closest('a, button') as HTMLElement | null
            if (clicked && getNavCandidates(navbar).includes(clicked)) {
                applyActive(navbar, clicked)
            }
            window.setTimeout(syncActiveNav, 120)
        }
        navbar?.addEventListener('click', onNavClick)

        return () => {
            window.clearTimeout(timer1)
            window.clearTimeout(timer2)
            navbar?.removeEventListener('click', onNavClick)
        }
    }, [route?.pathname, route?.href])

    const handleSearchSubmit = (event: React.FormEvent) => {
        event.preventDefault()
        onNavigate?.()
        const trimmed = query.trim()
        if (trimmed) {
            void api.client.navigate(`/search?text=${encodeURIComponent(trimmed)}`)
        } else {
            void api.client.navigate('/search')
        }
    }

    return (
        <header className="sp-topbar" role="banner">
            <div className="sp-topbar-left">
                <button
                    type="button"
                    className="sp-brand-btn"
                    title="Яндекс Музыка — на главную"
                    aria-label="Яндекс Музыка — на главную"
                    onClick={() => {
                        onNavigate?.()
                        void api.client.navigate('/')
                    }}
                >
                    {/* Official Native Yandex Music Logo */}
                    <YandexMusicIcon
                        name="musicLogo"
                        style={{ width: 34, height: 34 }}
                        aria-hidden="true"
                    />
                </button>
                <div className="sp-nav-arrows">
                    <button
                        type="button"
                        className="sp-icon-circle-sm"
                        aria-label="Назад"
                        title="Назад"
                        onClick={() => window.history.back()}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M11.03.47a.75.75 0 0 1 0 1.06L4.56 8l6.47 6.47a.75.75 0 1 1-1.06 1.06L2.44 8 9.97.47a.75.75 0 0 1 1.06 0z" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        className="sp-icon-circle-sm"
                        aria-label="Вперёд"
                        title="Вперёд"
                        onClick={() => window.history.forward()}
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                            <path d="M4.97.47a.75.75 0 0 0 0 1.06L11.44 8l-6.47 6.47a.75.75 0 1 0 1.06 1.06L13.56 8 6.03.47a.75.75 0 0 0-1.06 0z" />
                        </svg>
                    </button>
                </div>
            </div>

            <div className="sp-topbar-center">
                <button
                    type="button"
                    className={`sp-home-btn ${isHome ? 'is-active' : ''}`}
                    aria-label="Главная"
                    title="Главная"
                    onClick={() => {
                        onNavigate?.()
                        void api.client.navigate('/')
                    }}
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M13.5 1.515a3 3 0 0 0-3 0L3 5.845a2 2 0 0 0-1 1.732V21a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-6h4v6a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V7.577a2 2 0 0 0-1-1.732l-7.5-4.33z" />
                    </svg>
                </button>

                <form className="sp-search-pill" onSubmit={handleSearchSubmit}>
                    <button type="submit" className="sp-search-icon" aria-label="Поиск">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M10.533 1.27893C5.35215 1.27893 1.12598 5.41887 1.12598 10.5579C1.12598 15.697 5.35215 19.8369 10.533 19.8369C12.767 19.8369 14.8235 19.0671 16.4402 17.7794L20.7929 22.132C21.1834 22.5226 21.8166 22.5226 22.2071 22.132C22.5976 21.7415 22.5976 21.1083 22.2071 20.7178L17.8634 16.3741C19.1616 14.7849 19.94 12.7634 19.94 10.5579C19.94 5.41887 15.7138 1.27893 10.533 1.27893ZM3.12598 10.5579C3.12598 6.55226 6.42768 3.27893 10.533 3.27893C14.6383 3.27893 17.94 6.55226 17.94 10.5579C17.94 14.5636 14.6383 17.8369 10.533 17.8369C6.42768 17.8369 3.12598 14.5636 3.12598 10.5579Z" />
                        </svg>
                    </button>
                    <input
                        type="text"
                        className="sp-search-input"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Что хочешь включить?"
                        aria-label="Что хочешь включить?"
                    />
                    {query && (
                        <button
                            type="button"
                            className="sp-search-clear"
                            aria-label="Очистить"
                            onClick={() => setQuery('')}
                        >
                            ×
                        </button>
                    )}
                    <span className="sp-search-divider" />
                    <button
                        type="button"
                        className={`sp-search-browse ${isCollection ? 'is-active' : ''}`}
                        title="Коллекция"
                        aria-label="Коллекция"
                        onClick={() => void api.client.navigate('/collection')}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M4 2a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v4H4V2zM1.513 9.37A1 1 0 0 1 2.291 9H21.71a1 1 0 0 1 .978 1.208l-2.17 10.208A2 2 0 0 1 18.562 22H5.438a2 2 0 0 1-1.956-1.584l-2.17-10.208a1 1 0 0 1 .201-.837zM12 17.834c1.933 0 3.5-1.044 3.5-2.333 0-1.289-1.567-2.333-3.5-2.333S8.5 14.212 8.5 15.5c0 1.289 1.567 2.334 3.5 2.334z" />
                        </svg>
                    </button>
                </form>
            </div>

            <div className="sp-topbar-right">
                <button
                    type="button"
                    className={`sp-icon-circle-sm ${rightPanelOpen ? 'is-accent' : ''}`}
                    title={rightPanelOpen ? 'Скрыть панель «Сейчас играет»' : 'Показать панель «Сейчас играет»'}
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
                    className="sp-avatar-btn"
                    title="Настройки"
                    aria-label="Профиль и настройки"
                    onClick={() => void api.client.navigate('/settings')}
                >
                    <span>{userInitial}</span>
                </button>
            </div>
        </header>
    )
}
