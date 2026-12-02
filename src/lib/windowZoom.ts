import { EASE_OUT } from "./motion"

export const ZOOM_OPEN_DURATION = 350
export const ZOOM_CLOSE_DURATION = 250
export const ZOOM_OPEN_EASING = "cubic-bezier(.65, 0, .35, 1)"
export const ZOOM_CLOSE_EASING = EASE_OUT

const ZOOM_TRAIL_SIZE = 3
const ZOOM_TRAIL_DELAY = 45
const OUTLINE_RADIUS = 8
const SVG_NAMESPACE = "http://www.w3.org/2000/svg"

export type ZoomAnimation = {
    finished: Promise<boolean>
    cancel: () => void
}

export function playWindowZoom(fromRect: DOMRect, toRect: DOMRect, duration: number, easing: string): ZoomAnimation {
    const layer = document.createElement("div")
    layer.className = "zoom-layer"
    layer.setAttribute("aria-hidden", "true")
    const svg = document.createElementNS(SVG_NAMESPACE, "svg")
    layer.append(svg)
    document.body.append(layer)
    if ("showPopover" in layer) {
        layer.popover = "manual"
        layer.showPopover()
    }

    const base = fromRect.width * fromRect.height > toRect.width * toRect.height ? fromRect : toRect
    const transformTo = (rect: DOMRect) =>
        `translate(${rect.left - base.left}px, ${rect.top - base.top}px) ` +
        `scale(${rect.width / base.width}, ${rect.height / base.height})`

    const animations = Array.from({ length: ZOOM_TRAIL_SIZE }, (_, index) => {
        const opacity = 1 - index * 0.3
        const outline = document.createElementNS(SVG_NAMESPACE, "rect")
        outline.setAttribute("class", "zoom-outline")
        outline.setAttribute("x", String(base.left))
        outline.setAttribute("y", String(base.top))
        outline.setAttribute("width", String(base.width))
        outline.setAttribute("height", String(base.height))
        outline.setAttribute("rx", String(OUTLINE_RADIUS))
        outline.style.transformOrigin = `${base.left}px ${base.top}px`
        svg.append(outline)

        const animation = outline.animate(
            [
                { transform: transformTo(fromRect), opacity: 0 },
                { opacity, offset: 0.15 },
                { opacity, offset: 0.8 },
                { transform: transformTo(toRect), opacity: 0 },
            ],
            { duration, delay: index * ZOOM_TRAIL_DELAY, easing, fill: "both" }
        )
        animation.finished.then(() => outline.remove(), () => outline.remove())
        return animation
    })

    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => layer.remove())

    return {
        finished: animations[0].finished.then(() => true, () => false),
        cancel: () => animations.forEach((animation) => animation.cancel()),
    }
}
