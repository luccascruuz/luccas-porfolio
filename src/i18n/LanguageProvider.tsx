import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { LanguageContext } from "./languageContext"
import { translations, type Language, type TranslationKey } from "./translations"

const STORAGE_KEY = "language"

function getInitialLanguage(): Language {
    try {
        const savedLanguage = localStorage.getItem(STORAGE_KEY)
        if (savedLanguage === "en" || savedLanguage === "pt") return savedLanguage
    } catch {}

    return navigator.language.startsWith("pt") ? "pt" : "en"
}

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguage] = useState(getInitialLanguage)

    useEffect(() => {
        document.documentElement.lang = language === "pt" ? "pt-BR" : "en"
        try {
            localStorage.setItem(STORAGE_KEY, language)
        } catch {}
    }, [language])

    const t = useCallback((key: TranslationKey) => translations[language][key], [language])
    const value = useMemo(() => ({ language, setLanguage, t }), [language, t])

    return <LanguageContext value={value}>{children}</LanguageContext>
}
