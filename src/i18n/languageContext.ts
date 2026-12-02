import { createContext, useContext } from "react"
import type { Language, TranslationKey } from "./translations"

type LanguageContextValue = {
    language: Language
    setLanguage: (language: Language) => void
    t: (key: TranslationKey) => string
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)

export function useLanguage() {
    const context = useContext(LanguageContext)
    if (!context) throw new Error("useLanguage must be used inside <LanguageProvider>")
    return context
}
