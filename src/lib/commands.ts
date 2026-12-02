import type { Language } from "../i18n/translations"

/** What the commands do on the page; the App provides them */
export type CommandActions = {
    hire: () => void
    cap: () => void
    pix: () => void
    night: () => void
    gravity: () => void
    balls: (count: number) => void
    sleep: () => void
    contact: () => void
}

export type CommandAction = keyof CommandActions

type Command = {
    action: CommandAction
    /** The command's name in each language; both names work in both */
    names: Record<Language, string>
    description: Record<Language, string>
    /** Example argument, shown in the help */
    argument?: string
}

/** The commands of the terminal and of the `luccas` object in the console */
export const COMMANDS: Command[] = [
    { action: "hire", names: { en: "hire", pt: "contratar" }, description: { en: "suit and tie 💼", pt: "terno e gravata 💼" } },
    { action: "cap", names: { en: "ufs", pt: "ufs" }, description: { en: "graduation cap 🎓", pt: "capelo de formatura 🎓" } },
    { action: "pix", names: { en: "pix", pt: "pix" }, description: { en: "make it rain 💸", pt: "chuva de moedas 💸" } },
    { action: "night", names: { en: "night", pt: "noite" }, description: { en: "lights on / off 🌙", pt: "acende / apaga a luz 🌙" } },
    { action: "gravity", names: { en: "gravity", pt: "gravidade" }, description: { en: "flip gravity 🙃", pt: "inverte a gravidade 🙃" } },
    {
        action: "balls",
        names: { en: "balls", pt: "bolas" },
        description: { en: "throw some balls ⚽", pt: "joga umas bolas ⚽" },
        argument: "20",
    },
    { action: "sleep", names: { en: "sleep", pt: "dormir" }, description: { en: "nap time 😴", pt: "hora da soneca 😴" } },
    { action: "contact", names: { en: "contact", pt: "contato" }, description: { en: "let's talk 🤝", pt: "bora conversar 🤝" } },
]

export const DEFAULT_BALL_COUNT = 10
const MAX_BALL_COUNT = 50

export function findCommand(name: string) {
    const lowerName = name.toLowerCase()
    return COMMANDS.find((command) => command.names.en === lowerName || command.names.pt === lowerName)
}

/** Runs a command with its argument, if it takes one */
export function runCommand(actions: CommandActions, action: CommandAction, argument?: unknown) {
    if (action === "balls") {
        const count = Math.floor(Number(argument)) || DEFAULT_BALL_COUNT
        actions.balls(Math.max(1, Math.min(MAX_BALL_COUNT, count)))
        return
    }
    actions[action]()
}
