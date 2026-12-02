import type { Language } from "../i18n/translations"
import { COMMANDS, runCommand, type CommandActions } from "./commands"

const HELP_TEXT: Record<Language, { title: string; footer: string }> = {
    en: {
        title: "🕹️ Commands",
        footer: "Psst: there's also a terminal in the corner of the card, some of these work by typing on the page, and there's a Konami code somewhere…",
    },
    pt: {
        title: "🕹️ Comandos",
        footer: "Psiu: tem também um terminal no canto do card, alguns desses funcionam digitando na página, e tem um código Konami escondido…",
    },
}

const DONE = "👍"

declare global {
    interface Window {
        luccas?: Record<string, (argument?: unknown) => string>
    }
}

/** A small API for curious developers who open the console: `luccas.help()` */
export function installConsoleCommands(getLanguage: () => Language, getActions: () => CommandActions | null) {
    const help = () => {
        const language = getLanguage()
        const { title, footer } = HELP_TEXT[language]
        const rows = COMMANDS.map((command) => [`luccas.${command.names[language]}(${command.argument ?? ""})`, command.description[language]])
        const width = Math.max(...rows.map(([call]) => call.length))
        console.log(
            `%c${title}\n\n${rows.map(([call, description]) => `${call.padEnd(width)}  ${description}`).join("\n")}\n\n%c${footer}`,
            "font: 13px monospace; line-height: 1.6",
            "font: italic 12px monospace; color: gray"
        )
        return DONE
    }

    const luccas: Record<string, (argument?: unknown) => string> = { help, ajuda: help }
    for (const command of COMMANDS) {
        const run = (argument?: unknown) => {
            const actions = getActions()
            if (actions) runCommand(actions, command.action, argument)
            return DONE
        }
        luccas[command.names.en] = run
        luccas[command.names.pt] = run
    }
    window.luccas = luccas

    return () => {
        delete window.luccas
    }
}
