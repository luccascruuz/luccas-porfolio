import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref, type RefObject } from "react"
import { AI_CHAT, AI_NAME, aiChatMessages, parseAnswer, type StepId } from "../data/aiChat"
import { easterEggMessages } from "../data/easterEggMessages"
import { LINKS, NAME, ROLE } from "../data/profile"
import { TERMINAL_COMMANDS, terminalMessages, type TerminalCommand } from "../data/terminalMessages"
import { useLanguage } from "../i18n/languageContext"
import type { Language } from "../i18n/translations"
import { COMMANDS, findCommand, runCommand, type CommandActions } from "../lib/commands"
import { ZoomDialog, type ZoomDialogHandle } from "./ZoomDialog"

export type TerminalHandle = {
    /** Opens the terminal, or closes it when it is already open */
    toggle: () => void
}

type TextLineKind = "input" | "output" | "error" | "muted" | "ai" | "hack"
type Line =
    | { id: number; kind: TextLineKind; text: string; prompt?: string }
    | { id: number; kind: "help"; language: Language }

type TerminalProps = {
    ref?: Ref<TerminalHandle>
    /** The button that opens it: the window grows out of it */
    openerRef: RefObject<HTMLElement | null>
    actionsRef: RefObject<CommandActions | null>
    /** LUC.IA wipes the page; resolves once the page is back */
    onTakeOver: () => Promise<void>
}

const PROMPT = "$"
/** The only folder, where LUC.IA lives */
const AI_FOLDER = "ia"
const AI_PROMPT = `~/${AI_FOLDER} $`
const AI_PROGRAM = "luc-ia.exe"
/** LUC.IA "types" each line, so the conversation reads like one */
const AI_LINE_DELAY = 700
const TAKEOVER_LINE_DELAY = 300
/** `luccas.balls(20)`, `balls(20)` and `balls 20` all work, so what's learned in the console works here */
const COMMAND_PATTERN = /^(?:luccas\.)?([^\s(]+)\s*(?:\(\s*["']?([^)"']*?)["']?\s*\))?\s*(.*)$/i

function findTerminalCommand(name: string) {
    return (Object.keys(TERMINAL_COMMANDS) as TerminalCommand[]).find(
        (command) => TERMINAL_COMMANDS[command].en === name || TERMINAL_COMMANDS[command].pt === name
    )
}

/** Every command, named in both languages, for the Tab completion */
const COMPLETIONS: Record<Language, string>[] = [
    ...COMMANDS.map((command) => command.names),
    ...Object.values(TERMINAL_COMMANDS),
    { en: "sudo", pt: "sudo" },
]

function commonPrefix(words: string[]) {
    return words.reduce((prefix, word) => {
        let length = 0
        while (length < prefix.length && prefix[length] === word[length]) length++
        return prefix.slice(0, length)
    })
}

/**
 * A pixel-art terminal that floats over the page, so the commands can be seen working as they run.
 * It understands the same commands as the `luccas` object in the console.
 */
export function Terminal({ ref, openerRef, actionsRef, onTakeOver }: TerminalProps) {
    const { language, t } = useLanguage()
    const messages = terminalMessages[language]
    const windowRef = useRef<ZoomDialogHandle>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const screenRef = useRef<HTMLDivElement>(null)
    const nextIdRef = useRef(0)
    const historyRef = useRef<string[]>([])
    const historyIndexRef = useRef(0)

    const [lines, setLines] = useState<Line[]>([])
    const [value, setValue] = useState("")
    const [cursor, setCursor] = useState(0)
    const [isFocused, setIsFocused] = useState(false)

    // The conversation with LUC.IA: inside its folder, every line typed is an answer
    const [folder, setFolder] = useState<typeof AI_FOLDER | null>(null)
    const [isAiTyping, setIsAiTyping] = useState(false)
    const stepRef = useRef<StepId>("start")
    /** While LUC.IA talks or takes over, what's typed waits */
    const isBusyRef = useRef(false)
    const timersRef = useRef<number[]>([])
    useEffect(() => () => timersRef.current.forEach(clearTimeout), [])

    useImperativeHandle(ref, () => ({
        toggle() {
            const terminalWindow = windowRef.current
            if (terminalWindow?.isOpen()) terminalWindow.close()
            else terminalWindow?.open()
        },
    }))

    // The newest line is always in view
    useEffect(() => {
        const screen = screenRef.current
        if (screen) screen.scrollTop = screen.scrollHeight
    }, [lines, isAiTyping])

    function line(kind: TextLineKind, text: string, prompt?: string): Line {
        nextIdRef.current += 1
        return { id: nextIdRef.current, kind, text, prompt }
    }

    function later(delay: number, callback: () => void) {
        timersRef.current.push(window.setTimeout(callback, delay))
    }

    /** LUC.IA says each line after a pause, then `then` runs */
    function aiSay(texts: string[], then?: () => void) {
        isBusyRef.current = true
        setIsAiTyping(true)
        texts.forEach((text, index) =>
            later(AI_LINE_DELAY * (index + 1), () => {
                print(line("ai", text))
                if (index < texts.length - 1) return
                isBusyRef.current = false
                setIsAiTyping(false)
                then?.()
            })
        )
    }

    function enterAiFolder() {
        setFolder(AI_FOLDER)
        print(line("muted", aiChatMessages[language].connecting))
        goTo("start")
    }

    function leaveAiFolder() {
        setFolder(null)
        print(line("muted", aiChatMessages[language].disconnected))
    }

    function goTo(stepId: StepId) {
        stepRef.current = stepId
        const step = AI_CHAT[stepId]
        aiSay(step.say[language], () => {
            if (!("end" in step)) return
            if (step.effect) actionsRef.current?.[step.effect]()
            if (step.end === "leave") leaveAiFolder()
            else takeOver()
        })
    }

    /** The terminal prints the hack while the page glitches; once it's back, LUC.IA owns up */
    function takeOver() {
        isBusyRef.current = true
        const pageIsBack = onTakeOver()
        aiChatMessages[language].takeover.forEach((text, index) =>
            later(TAKEOVER_LINE_DELAY * index, () => print(line("hack", text)))
        )
        pageIsBack.then(() => aiSay(aiChatMessages[language].restored, leaveAiFolder))
    }

    /** Inside LUC.IA's folder: a few commands still work, anything else is an answer */
    function answer(typed: string, terminalCommand: TerminalCommand | undefined) {
        if (terminalCommand === "clear") {
            setLines([])
        } else if (terminalCommand === "ls") {
            print(line("output", AI_PROGRAM))
        } else if (terminalCommand === "cd" || terminalCommand === "exit") {
            aiSay([aiChatMessages[language].goodbye], leaveAiFolder)
        } else {
            const reply = parseAnswer(typed)
            const step = AI_CHAT[stepRef.current]
            if (!reply || !("yes" in step)) aiSay([aiChatMessages[language].notUnderstood])
            else goTo(step[reply])
        }
    }

    function changeFolder(target: string) {
        const folderName = target.trim().replace(/\/$/, "").toLowerCase()
        // Already at home
        if (!folderName || folderName === "~" || folderName === ".." || folderName === "/") return
        if (folderName === AI_FOLDER) enterAiFolder()
        else print(line("error", messages.folderNotFound(target.trim())))
    }

    function print(...newLines: Line[]) {
        setLines((current) => [...current, ...newLines])
    }

    function handleOpen() {
        inputRef.current?.focus({ preventScroll: true })
        if (lines.length === 0) print(...messages.welcome.map((text) => line("muted", text)))
    }

    function updateValue(nextValue: string, nextCursor = nextValue.length) {
        setValue(nextValue)
        setCursor(nextCursor)
        // The input keeps its own caret: move it too, so typing continues at the block cursor
        requestAnimationFrame(() => inputRef.current?.setSelectionRange(nextCursor, nextCursor))
    }

    function run(input: string) {
        if (isBusyRef.current) return
        const typed = input.trim()
        print(line("input", typed, folder ? AI_PROMPT : PROMPT))
        updateValue("")
        if (!typed) return

        historyRef.current = [...historyRef.current.filter((entry) => entry !== typed), typed]
        historyIndexRef.current = historyRef.current.length

        const [, rawName = "", parenthesesArgument, spaceArgument] = typed.match(COMMAND_PATTERN) ?? []
        const name = rawName.toLowerCase()
        const argument = parenthesesArgument || spaceArgument

        const terminalCommand = findTerminalCommand(name)
        if (folder) {
            answer(typed, terminalCommand)
        } else if (terminalCommand === "help") {
            nextIdRef.current += 1
            print({ id: nextIdRef.current, kind: "help", language })
        } else if (terminalCommand === "clear") {
            setLines([])
        } else if (terminalCommand === "ls") {
            print(line("output", `${AI_FOLDER}/`))
        } else if (terminalCommand === "cd") {
            changeFolder(argument ?? "")
        } else if (terminalCommand === "whoami") {
            print(line("output", `${NAME} — ${ROLE}`))
        } else if (terminalCommand === "exit") {
            windowRef.current?.close()
        } else if (name === "sudo") {
            print(line("output", easterEggMessages[language].sudo))
        } else {
            const command = findCommand(name)
            const actions = actionsRef.current
            if (!command || !actions) {
                print(line("error", messages.notFound(rawName)))
                return
            }
            runCommand(actions, command.action, argument)
            print(line("output", messages.done(command.description[language])))
            if (command.action === "contact") print(line("muted", messages.contact(LINKS.linkedin)))
        }
    }

    /** Completes the command; one command matching in both languages counts as one match */
    function complete() {
        const prefix = value.trim().toLowerCase()
        if (!prefix) return
        // The name in the page's language when it matches, otherwise the one in the other language
        const names = COMPLETIONS.flatMap((names) => {
            if (names[language].startsWith(prefix)) return [names[language]]
            const other = names[language === "pt" ? "en" : "pt"]
            return other.startsWith(prefix) ? [other] : []
        })
        if (names.length === 0) return
        if (names.length === 1) {
            updateValue(names[0])
            return
        }
        const shared = commonPrefix(names)
        if (shared.length > prefix.length) updateValue(shared)
        else print(line("input", value), line("muted", `${messages.suggestions} ${names.join("  ")}`))
    }

    function browseHistory(step: -1 | 1) {
        const history = historyRef.current
        if (history.length === 0) return
        historyIndexRef.current = Math.max(0, Math.min(history.length, historyIndexRef.current + step))
        updateValue(history[historyIndexRef.current] ?? "")
    }

    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter") {
            event.preventDefault()
            run(value)
        } else if (event.key === "Tab") {
            event.preventDefault()
            complete()
        } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault()
            browseHistory(event.key === "ArrowUp" ? -1 : 1)
        }
    }

    function syncCursor() {
        setCursor(inputRef.current?.selectionStart ?? value.length)
    }

    /** The command list, with every command clickable: typing is optional */
    function renderHelp(helpLanguage: Language) {
        const helpMessages = terminalMessages[helpLanguage]
        const rows = [
            ...COMMANDS.map((command) => ({
                name: command.names[helpLanguage],
                run: command.argument ? `${command.names[helpLanguage]} ${command.argument}` : command.names[helpLanguage],
                description: command.description[helpLanguage],
                isFirstOfTerminal: false,
            })),
            ...(Object.keys(TERMINAL_COMMANDS) as TerminalCommand[]).map((command, index) => ({
                name: TERMINAL_COMMANDS[command][helpLanguage],
                // The only folder there is, so a click goes somewhere
                run: command === "cd" ? `cd ${AI_FOLDER}` : TERMINAL_COMMANDS[command][helpLanguage],
                description: helpMessages.descriptions[command],
                isFirstOfTerminal: index === 0,
            })),
        ]

        return (
            <div className="terminal-help">
                <p className="terminal-heading">{helpMessages.pageCommands}</p>
                {rows.map((row) => (
                    <div key={row.name}>
                        {row.isFirstOfTerminal && <p className="terminal-heading">{helpMessages.terminalCommands}</p>}
                        <p className="terminal-help-row">
                            <button className="terminal-command" onClick={() => run(row.run)}>
                                {row.run}
                            </button>
                            <span>{row.description}</span>
                        </p>
                    </div>
                ))}
                <p className="terminal-line is-muted">{helpMessages.helpFooter}</p>
            </div>
        )
    }

    return (
        <ZoomDialog
            ref={windowRef}
            title={t("terminalTitle")}
            openerRef={openerRef}
            modal={false}
            className="terminal"
            onOpen={handleOpen}
        >
            {/* Clicking anywhere on the screen goes back to typing, unless some text is being selected */}
            <div
                ref={screenRef}
                className="terminal-screen"
                onClick={() => {
                    if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true })
                }}
            >
                {lines.map((entry) =>
                    entry.kind === "help" ? (
                        <div key={entry.id}>{renderHelp(entry.language)}</div>
                    ) : (
                        <p key={entry.id} className={`terminal-line is-${entry.kind}`}>
                            {entry.kind === "input" && <span className="terminal-prompt">{entry.prompt} </span>}
                            {entry.kind === "ai" && <span className="terminal-ai-name">{AI_NAME}: </span>}
                            {entry.text}
                        </p>
                    )
                )}

                {isAiTyping && (
                    <p className="terminal-line is-ai" aria-hidden="true">
                        <span className="terminal-ai-name">{AI_NAME}: </span>
                        <span className="terminal-typing" />
                    </p>
                )}

                <label className="terminal-input-line">
                    <span className="terminal-prompt" aria-hidden="true">{folder ? AI_PROMPT : PROMPT} </span>
                    {/* The visible text, with a block cursor; the real input sits on top of it, invisible */}
                    <span className="terminal-typed" aria-hidden="true">
                        {value.slice(0, cursor)}
                        <span className={isFocused ? "terminal-cursor is-blinking" : "terminal-cursor"}>
                            {value[cursor] ?? " "}
                        </span>
                        {value.slice(cursor + 1)}
                    </span>
                    <input
                        ref={inputRef}
                        className="terminal-input"
                        value={value}
                        aria-label={messages.inputLabel}
                        autoComplete="off"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="send"
                        onChange={(event) => {
                            setValue(event.target.value)
                            setCursor(event.target.selectionStart ?? event.target.value.length)
                        }}
                        onKeyDown={handleKeyDown}
                        onSelect={syncCursor}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                    />
                </label>
            </div>
        </ZoomDialog>
    )
}
