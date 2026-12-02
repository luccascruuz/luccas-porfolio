import { createContext, useContext, useMemo } from "react"
import { hangOnString } from "../lib/swing"

export const SwingContext = createContext<number | null>(null)

export function useSwingId() {
    return useContext(SwingContext)
}

export function useSwingStyle(weight: number, beat = 0) {
    const swingId = useSwingId()
    return useMemo(() => (swingId === null ? undefined : hangOnString(weight, beat)), [swingId, weight, beat])
}
