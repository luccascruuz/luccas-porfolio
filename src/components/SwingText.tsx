import { useMemo, type CSSProperties } from "react"
import { hangOnString } from "../lib/swing"
import { useSwingId } from "./swingContext"

/** The letters fall this far, in px, and climb back up */
export type LetterDrop = { distance: number }

/**
 * Plain text that, while the card swings, is split into letters hanging on strings.
 * Words are wrapped so they never break in the middle.
 */
type SwingTextProps = {
    text: string
    /** How far the letters swing, see SWING_WEIGHTS */
    weight: number
    /** When this row starts, see SWING_BEATS */
    beat: number
    /** While set, the strings snap and every letter falls to the floor, then climbs back */
    drop?: LetterDrop | null
}

/** Each letter falls a bit off to the side and lands tilted */
function fallStyle(distance: number): CSSProperties {
    return {
        "--fall-delay": `${Math.random() * 180}ms`,
        "--fall-distance": `${distance}px`,
        "--fall-x": `${(Math.random() - 0.5) * 40}px`,
        "--fall-rotate": `${(Math.random() - 0.5) * 160}deg`,
    }
}

export function SwingText({ text, weight, beat, drop = null }: SwingTextProps) {
    const swingId = useSwingId()

    // Drawn once per drop, so a swing starting mid-fall doesn't move the letters
    const fallStyles = useMemo(
        () => (drop ? Array.from(text, () => fallStyle(drop.distance)) : null),
        [drop, text]
    )

    const parts = useMemo(() => {
        if (swingId === null && fallStyles === null) return null
        let letterCount = 0

        return text.split(/(\s+)/).map((part, partIndex) => {
            if (!part.trim()) return part

            return (
                <span className="swing-word" key={partIndex}>
                    {Array.from(part, (character, letterIndex) => {
                        const fall = fallStyles?.[letterCount++]
                        return (
                            <span
                                className={fall ? "swing-letter is-falling" : "swing-letter"}
                                key={letterIndex}
                                style={fall ?? hangOnString(weight, beat)}
                            >
                                {character}
                            </span>
                        )
                    })}
                </span>
            )
        })
    }, [swingId, fallStyles, text, weight, beat])

    return parts ?? text
}
