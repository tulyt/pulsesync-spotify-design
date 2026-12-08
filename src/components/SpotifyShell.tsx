import { useEffect, useState } from 'react'

import type { AddonComponentProps } from '@pulsesync/addon-sdk'
import { useFullscreenPlayer } from '@pulsesync/addon-sdk'

import { settings } from '../settings'
import { applySpotifyTheme } from '../theme/presets'
import { SpotifyBottomPlayer } from './SpotifyBottomPlayer'
import { type ExpandedTab, SpotifyExpandedView } from './SpotifyExpandedView'
import { SpotifyNowPlaying } from './SpotifyNowPlaying'
import { SpotifyTopBar } from './SpotifyTopBar'

export function SpotifyShell({ api }: AddonComponentProps) {
    const config = settings.use()
    const fullscreen = useFullscreenPlayer()
    const [rightPanelOverride, setRightPanelOverride] = useState<boolean | null>(null)
    const [expandedOpen, setExpandedOpen] = useState(false)
    const [expandedTab, setExpandedTab] = useState<ExpandedTab>('cover')

    const isEnabled = config.enabled ?? true
    const isShellOn = config.fullSpotifyShell ?? true
    const isNativeLyricsFullscreen = Boolean(fullscreen?.isOpen && fullscreen?.mode === 'lyrics')
    const defaultRightPanel = config.showRightPanel ?? false
    const isRightPanelOpen = !expandedOpen && (rightPanelOverride ?? defaultRightPanel)

    // Intercept Yandex Music's native cover fullscreen player and show Spotify's Expanded View instead
    useEffect(() => {
        if (isEnabled && isShellOn && fullscreen?.isOpen && fullscreen?.mode !== 'lyrics') {
            setExpandedOpen(true)
            void api.client.closeFullscreenPlayer()
        }
    }, [api, isEnabled, isShellOn, fullscreen?.isOpen, fullscreen?.mode])

    useEffect(() => {
        applySpotifyTheme(config, {
            enabled: isEnabled,
            shell: isShellOn && !isNativeLyricsFullscreen,
            rightPanel: isRightPanelOpen && !isNativeLyricsFullscreen,
            expanded: expandedOpen && !isNativeLyricsFullscreen,
        })
    }, [config, isEnabled, isShellOn, isNativeLyricsFullscreen, isRightPanelOpen, expandedOpen])

    useEffect(() => {
        setRightPanelOverride(null)
    }, [config.showRightPanel])

    if (!isEnabled || !isShellOn || isNativeLyricsFullscreen) {
        return null
    }

    const handleToggleRightPanel = () => {
        if (expandedOpen) {
            setExpandedOpen(false)
            setRightPanelOverride(true)
            return
        }
        const next = !isRightPanelOpen
        setRightPanelOverride(next === defaultRightPanel ? null : next)
    }

    const handleToggleExpanded = () => {
        if (expandedOpen) {
            setExpandedOpen(false)
        } else {
            setExpandedTab('cover')
            setExpandedOpen(true)
        }
    }

    const handleToggleLyrics = () => {
        if (expandedOpen && expandedTab === 'lyrics') {
            setExpandedOpen(false)
        } else {
            setExpandedTab('lyrics')
            setExpandedOpen(true)
        }
    }

    return (
        <div className="sp-shell-layer" data-right-panel={isRightPanelOpen ? 'open' : 'closed'}>
            <SpotifyTopBar
                api={api}
                rightPanelOpen={isRightPanelOpen}
                onToggleRightPanel={handleToggleRightPanel}
                onNavigate={() => setExpandedOpen(false)}
            />

            <SpotifyExpandedView
                api={api}
                isOpen={expandedOpen}
                activeTab={expandedTab}
                onTabChange={setExpandedTab}
                onClose={() => setExpandedOpen(false)}
            />

            <SpotifyNowPlaying
                api={api}
                isOpen={isRightPanelOpen}
                onClose={handleToggleRightPanel}
            />

            <SpotifyBottomPlayer
                api={api}
                rightPanelOpen={isRightPanelOpen}
                expandedOpen={expandedOpen}
                lyricsOpen={expandedOpen && expandedTab === 'lyrics'}
                onToggleRightPanel={handleToggleRightPanel}
                onToggleLyrics={handleToggleLyrics}
                onToggleExpanded={handleToggleExpanded}
            />
        </div>
    )
}
