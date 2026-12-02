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
    /** Resolves with true when the lead outline arrives, or false if it was cancelled */
    finished: Promise<boolean>
    cancel: () => void
}

/**
 * Outlines that grow from one rectangle to another, like opening a window in old operating systems.
 *
 * Each outline is an SVG rect moved with a transform, so no
 * layout runs during the animation. The transform lives inside the SVG because
 * `non-scaling-stroke` only compensates SVG transforms: that keeps the border at 3px at any scale.
 * The layer is a popover so it sits in the top layer, above an open <dialog> and its backdrop.
 */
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

    // Drawn at the larger rectangle and only ever scaled down, so the rounded corners never stretch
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
            // "both" keeps the last frame (invisible) once it ends; without it the rect would fall
            // back to its own attributes, a full-size opaque outline, until the trail finishes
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
