import { DEFAULT_LOOK, loadPixelArt, lookPixel, type Color, type Look } from "./pixelArt"

/** Each art pixel becomes 2×2 favicon pixels: 44×44, sharp at the usual 16 to 32px */
const FAVICON_SCALE = 2
/** Open, open, closed: a blink */
const BLINK_FRAMES = [0, 0, 1]
const FRAME_DURATION = 700
const WELCOME_BACK_DURATION = 2500

function drawFavicon(art: Color[][], look: Look) {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = art.length * FAVICON_SCALE
    const context = canvas.getContext("2d")!
    art.forEach((row, rowIndex) =>
        row.forEach((_, column) => {
            const [red, green, blue] = lookPixel(art, column, rowIndex, look)
            context.fillStyle = `rgb(${red}, ${green}, ${blue})`
            context.fillRect(column * FAVICON_SCALE, rowIndex * FAVICON_SCALE, FAVICON_SCALE, FAVICON_SCALE)
        })
    )
    return canvas.toDataURL()
}

type TabTexts = { away: string; back: string }

/**
 * While the visitor is on another tab, the title calls them back and the favicon takes off its
 * sunglasses and blinks. Coming back, the title thanks them for a moment.
 */
export function watchTabPresence(artSource: string, getTexts: () => TabTexts) {
    const title = document.title
    const icon = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
    const originalIcon = icon?.href
    let frames: string[] = []
    let blinkInterval: number | undefined
    let welcomeTimeout: number | undefined

    loadPixelArt(artSource)
        .then((art) => {
            const look = { ...DEFAULT_LOOK, glassesOff: true, eyes: [{ x: 7, y: 10 }, { x: 14, y: 10 }] }
            frames = [drawFavicon(art, look), drawFavicon(art, { ...look, eyesClosed: true })]
        })
        .catch(() => {})

    function handleVisibilityChange() {
        clearTimeout(welcomeTimeout)
        clearInterval(blinkInterval)

        if (document.hidden) {
            document.title = getTexts().away
            if (!icon || frames.length === 0) return
            let step = 0
            icon.href = frames[BLINK_FRAMES[0]]
            blinkInterval = window.setInterval(() => {
                step = (step + 1) % BLINK_FRAMES.length
                icon.href = frames[BLINK_FRAMES[step]]
            }, FRAME_DURATION)
            return
        }

        if (icon && originalIcon) icon.href = originalIcon
        document.title = getTexts().back
        welcomeTimeout = window.setTimeout(() => {
            document.title = title
        }, WELCOME_BACK_DURATION)
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => {
        document.removeEventListener("visibilitychange", handleVisibilityChange)
        clearTimeout(welcomeTimeout)
        clearInterval(blinkInterval)
        document.title = title
        if (icon && originalIcon) icon.href = originalIcon
    }
}
