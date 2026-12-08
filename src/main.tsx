import { defineAddon, logger } from '@pulsesync/addon-sdk'

import addonConfig from '../addon.config.mjs'
import { SpotifyShell } from './components/SpotifyShell'
import { settings } from './settings'
import './styles/spotify.css'
import { applySpotifyTheme, clearSpotifyTheme } from './theme/presets'

export default defineAddon({
    id: addonConfig.id,
    name: addonConfig.name,
    settings,
    mounts: [
        {
            target: () => document.body,
            component: SpotifyShell,
        },
    ],
    start(api) {
        applySpotifyTheme(settings.store)

        const unsubscribe = api.settings.onChange(() => {
            applySpotifyTheme(settings.store)
        })

        api.onCleanup(() => {
            unsubscribe()
            clearSpotifyTheme()
        })

        logger.info('[Spotify Design] Полная оболочка Spotify Desktop запущена')
    },
})
