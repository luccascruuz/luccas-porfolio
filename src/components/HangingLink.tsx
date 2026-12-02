import type { ComponentProps } from "react"
import { SWING_BEATS, SWING_WEIGHTS } from "../lib/swing"
import { useSwingStyle } from "./swingContext"

/** Buttons and links of the card: heavier than letters, so they swing less, and last in the wave */
export function HangingLink(props: ComponentProps<"a">) {
    return <a {...props} style={useSwingStyle(SWING_WEIGHTS.object, SWING_BEATS.buttons)} />
}

export function HangingButton(props: ComponentProps<"button">) {
    return <button {...props} style={useSwingStyle(SWING_WEIGHTS.object, SWING_BEATS.buttons)} />
}
