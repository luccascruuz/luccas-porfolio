import type { CSSProperties } from "react"
import { SLIDE_DURATION } from "./motion"

/** The swing is the card's reaction to landing, so it starts just before the slide ends */
const SWING_START_DELAY = SLIDE_DURATION - 50

/**
 * The jolt runs down the card in reading order, with gaps that shrink as it goes (30, 30, 20, 20ms).
 * The avatar sits next to the name, so it moves with the name.
 */
export const SWING_BEATS = {
    title: 0,
    subtitle: 30,
    skills: 60,
    education: 80,
    buttons: 100,
}

/** How far each element swings. The name is the lead and moves most; heavier objects move least. */
export const SWING_WEIGHTS = {
    title: 1,
    subtitle: 0.8,
    text: 0.65,
    object: 0.4,
}

const MAX_BEAT = Math.max(...Object.values(SWING_BEATS))
// Small random spread inside each row: enough to feel organic, small enough to keep the rows in order
const BOUNCE_JITTER = 60
const SWAY_JITTER = 100

const BOUNCE_MAX_END = SWING_START_DELAY + MAX_BEAT + BOUNCE_JITTER + 770 + 630
const SWAY_MAX_END = SWING_START_DELAY + MAX_BEAT + SWAY_JITTER + 910 + 700
/** Time until every element hanging on a string has surely stopped, plus a small margin */
export const SWING_TOTAL_DURATION = Math.max(BOUNCE_MAX_END, SWAY_MAX_END) + 400

/**
 * Random bounce and sway for one element hanging on a string.
 * `weight` scales the movement (see SWING_WEIGHTS); `beat` delays it (see SWING_BEATS).
 */
export function hangOnString(weight: number, beat = 0): CSSProperties {
    const start = SWING_START_DELAY + beat
    return {
        "--swing-delay": `${start + Math.random() * BOUNCE_JITTER}ms`,
        "--swing-duration": `${770 + Math.random() * 630}ms`,
        "--swing-strength": (4 + Math.random() * 9) * weight,
        "--sway-delay": `${start + Math.random() * SWAY_JITTER}ms`,
        "--sway-duration": `${910 + Math.random() * 700}ms`,
        "--sway-angle": (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 5) * weight,
    }
}
