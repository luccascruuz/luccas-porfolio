export function prefersReducedMotion() {
    return matchMedia("(prefers-reduced-motion: reduce)").matches
}

export const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)"

export const SLIDE_DURATION = 300
