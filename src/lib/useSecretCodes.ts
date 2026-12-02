import { useEffect, useRef } from "react"

const KONAMI_CODE = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"]

/** Words typed anywhere on the page, in either language, and the easter egg each one plays */
const SECRET_WORDS = {
    hire: "tie",
    contrata: "tie",
    ufs: "cap",
    pix: "pix",
    night: "night",
    noite: "night",
    sudo: "sudo",
} as const

export type SecretWord = (typeof SECRET_WORDS)[keyof typeof SECRET_WORDS]

const LONGEST_WORD = Math.max(...Object.keys(SECRET_WORDS).map((word) => word.length))

type SecretCodeHandlers = {
    onKonami: () => void
    onWord: (word: SecretWord) => void
}

/** Listens for the Konami code and for secret words typed on the page (there are no text fields) */
export function useSecretCodes(handlers: SecretCodeHandlers) {
    const handlersRef = useRef(handlers)
    useEffect(() => {
        handlersRef.current = handlers
    })

    useEffect(() => {
        let konamiProgress = 0
        let typed = ""

        function handleKeyDown(event: KeyboardEvent) {
            if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
            const target = event.target as HTMLElement
            if (target.isContentEditable || target.closest("input, textarea, select")) return

            const key = event.key.toLowerCase()

            if (key === KONAMI_CODE[konamiProgress]) {
                konamiProgress += 1
                if (konamiProgress === KONAMI_CODE.length) {
                    konamiProgress = 0
                    handlersRef.current.onKonami()
                }
            } else {
                // A wrong key can still be the start of a new attempt
                konamiProgress = key === KONAMI_CODE[0] ? 1 : 0
            }

            if (!/^[a-z]$/.test(key)) return
            typed = (typed + key).slice(-LONGEST_WORD)
            const word = Object.keys(SECRET_WORDS).find((candidate) => typed.endsWith(candidate)) as
                | keyof typeof SECRET_WORDS
                | undefined
            if (!word) return
            typed = ""
            handlersRef.current.onWord(SECRET_WORDS[word])
        }

        window.addEventListener("keydown", handleKeyDown)
        return () => window.removeEventListener("keydown", handleKeyDown)
    }, [])
}
