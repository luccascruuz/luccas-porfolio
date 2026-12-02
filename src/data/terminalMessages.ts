import type { Language } from "../i18n/translations"

/** Commands that only exist in the terminal, named in each language; both names work in both */
export const TERMINAL_COMMANDS = {
    help: { en: "help", pt: "ajuda" },
    clear: { en: "clear", pt: "limpar" },
    whoami: { en: "whoami", pt: "quemsou" },
    ls: { en: "ls", pt: "ls" },
    cd: { en: "cd", pt: "cd" },
    exit: { en: "exit", pt: "sair" },
} satisfies Record<string, Record<Language, string>>

export type TerminalCommand = keyof typeof TERMINAL_COMMANDS

export const terminalMessages: Record<Language, {
    welcome: string[]
    pageCommands: string
    terminalCommands: string
    descriptions: Record<TerminalCommand, string>
    helpFooter: string
    notFound: (name: string) => string
    done: (description: string) => string
    contact: (url: string) => string
    folderNotFound: (name: string) => string
    emptyFolder: string
    suggestions: string
    inputLabel: string
}> = {
    en: {
        welcome: [
            "LUCCAS-OS v1.0 — (c) 2026",
            "Type help to see the commands, or click one of them.",
        ],
        pageCommands: "Page commands",
        terminalCommands: "Terminal",
        descriptions: {
            help: "this list",
            clear: "clear the screen",
            whoami: "who am I?",
            ls: "list the folders",
            cd: "go into a folder",
            exit: "close the terminal",
        },
        helpFooter: "Tab completes, ↑ ↓ go through the history.",
        notFound: (name) => `command not found: ${name}. Type help.`,
        done: (description) => `✔ ${description}`,
        contact: (url) => `opening ${url}…`,
        folderNotFound: (name) => `no such folder: ${name}`,
        emptyFolder: "(empty)",
        suggestions: "Did you mean:",
        inputLabel: "Type a command",
    },
    pt: {
        welcome: [
            "LUCCAS-OS v1.0 — (c) 2026",
            "Digite ajuda pra ver os comandos, ou clique em um deles.",
        ],
        pageCommands: "Comandos da página",
        terminalCommands: "Terminal",
        descriptions: {
            help: "esta lista",
            clear: "limpa a tela",
            whoami: "quem sou eu?",
            ls: "lista as pastas",
            cd: "entra numa pasta",
            exit: "fecha o terminal",
        },
        helpFooter: "Tab completa, ↑ ↓ navegam pelo histórico.",
        notFound: (name) => `comando não encontrado: ${name}. Digite ajuda.`,
        done: (description) => `✔ ${description}`,
        contact: (url) => `abrindo ${url}…`,
        folderNotFound: (name) => `pasta não encontrada: ${name}`,
        emptyFolder: "(vazia)",
        suggestions: "Você quis dizer:",
        inputLabel: "Digite um comando",
    },
}
