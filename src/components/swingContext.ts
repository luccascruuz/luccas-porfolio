import { createContext, useContext, useMemo } from "react"
import { hangOnString } from "../lib/swing"

/** Id of the swing currently playing, or null when the card is still. A new id rerolls every element. */
export const SwingContext = createContext<number | null>(null)

export function useSwingId() {
    return useContext(SwingContext)
}

/** Random swing variables for an element hanging on the card, while a swing is playing */
export function useSwingStyle(weight: number, beat = 0) {
    const swingId = useSwingId()
    return useMemo(() => (swingId === null ? undefined : hangOnString(weight, beat)), [swingId, weight, beat])
}
