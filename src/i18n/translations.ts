export type Language = "en" | "pt"

/** Text that changes with the language. Plain strings are the same in both. */
type Localized = Record<Language, string>
export type Text = string | Localized

export function localize(text: Text, language: Language) {
    return typeof text === "string" ? text : text[language]
}

const en = {
    avatarLabel: "Pixel art of Luccas. Click to say hi",
    switchLanguage: "Mudar para português",
    skillsLabel: "Skills:",
    educationLabel: "Education:",
    education: "Bachelor’s in Information Systems",
    experiences: "Experiences",
    projects: "Projects",
    close: "Close",
    openTerminal: "Open the terminal",
    terminalTitle: "terminal",
    consoleGreeting: "Curious about the code? Type luccas.help() 👀 or let's talk → https://www.linkedin.com/in/luccas-ribeiro-cruz/",
}

export type TranslationKey = keyof typeof en

export const translations: Record<Language, Record<TranslationKey, string>> = {
    en,
    pt: {
        avatarLabel: "Pixel art do Luccas. Clique pra dar oi",
        switchLanguage: "Switch to English",
        skillsLabel: "Habilidades:",
        educationLabel: "Educação:",
        education: "Bacharel em Sistemas de Informação",
        experiences: "Experiências",
        projects: "Projetos",
        close: "Fechar",
        openTerminal: "Abrir o terminal",
        terminalTitle: "terminal",
        consoleGreeting: "Curioso com o código? Digite luccas.ajuda() 👀 ou bora conversar → https://www.linkedin.com/in/luccas-ribeiro-cruz/",
    },
}
