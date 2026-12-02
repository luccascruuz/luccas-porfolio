import { useMemo, type CSSProperties } from "react"
import { hangOnString } from "../lib/swing"
import { useSwingId } from "./swingContext"

export type LetterDrop = { distance: number }

type SwingTextProps = {
    text: string
    weight: number
    beat: number
    drop?: LetterDrop | null
}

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
