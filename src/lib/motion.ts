export function prefersReducedMotion() {
    return matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Strong ease-out for anything entering or leaving: starts fast, so it feels responsive */
export const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)"

/** The page dropping in, or leaving and coming back when the language changes */
export const SLIDE_DURATION = 300
