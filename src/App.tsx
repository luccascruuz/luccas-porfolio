import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react"
import { flushSync } from "react-dom"
import pixelArtMe from "./assets/pixelArtMe.png"
import { Avatar, type AvatarHandle } from "./components/Avatar"
import { BallCanvas, type BallCanvasHandle, type BallObstacle } from "./components/BallCanvas"
import { ExperienceList } from "./components/ExperienceList"
import { HangingButton, HangingLink } from "./components/HangingLink"
import { LanguageButton } from "./components/LanguageButton"
import { ProjectList } from "./components/ProjectList"
import { SwingContext } from "./components/swingContext"
import { SwingText, type LetterDrop } from "./components/SwingText"
import { Terminal, type TerminalHandle } from "./components/Terminal"
import { TerminalIcon } from "./components/TerminalIcon"
import { ZoomDialog, type ZoomDialogHandle } from "./components/ZoomDialog"
import { easterEggMessages } from "./data/easterEggMessages"
import { LINKS, NAME, ROLE, SKILLS } from "./data/profile"
import { useLanguage } from "./i18n/languageContext"
import { translations } from "./i18n/translations"
import type { CommandActions } from "./lib/commands"
import { installConsoleCommands } from "./lib/consoleCommands"
import { printConsoleGreeting } from "./lib/consoleGreeting"
import { EASE_OUT, prefersReducedMotion, SLIDE_DURATION } from "./lib/motion"
import { SWING_BEATS, SWING_TOTAL_DURATION, SWING_WEIGHTS } from "./lib/swing"
import { watchTabPresence } from "./lib/tabPresence"
import { useSecretCodes, type SecretWord } from "./lib/useSecretCodes"

type Swing = { id: number; direction: 1 | -1 }

/** Switching the language this many times in a row breaks the elevator down */
const ELEVATOR_SPAM_CLICKS = 5
const ELEVATOR_SPAM_WINDOW = 8000
/** Where the page gets stuck, in vh, and how long the sign stays up after the shaking */
const ELEVATOR_STUCK_AT = 40
const ELEVATOR_STUCK_PAUSE = 700
/** Thrown balls that hit the card this many times, close together, make the avatar juggle */
const CARD_HITS_FOR_KICK_UPS = 5
const CARD_HITS_WINDOW = 20_000
/** Hard hits closer than this swing the card only once */
const IMPACT_SWING_COOLDOWN = 450
/** The fall of the name's letters, see letter-fall in style.css, plus the longest delay */
const LETTER_DROP_DURATION = 2800 + 180
/** Coins in the "pix" rain, and balls added if there are too few to show the gravity flip */
const PIX_COINS = 40
const MIN_BALLS_FOR_GRAVITY = 8
/** LUC.IA's takeover: the page glitches while the terminal prints the hack, then it's gone for 3s */
const TAKEOVER_GLITCH_DURATION = 2000
const TAKEOVER_WIPE_DURATION = 3000

const wait = (duration: number) => new Promise((resolve) => setTimeout(resolve, duration))

let hasGreeted = false

export default function App() {
    const { language, setLanguage, t } = useLanguage()
    const messages = easterEggMessages[language]
    const languageRef = useRef(language)

    const homeRef = useRef<HTMLElement>(null)
    const cardRef = useRef<HTMLDivElement>(null)
    const flagRef = useRef<HTMLImageElement>(null)
    const experienceButtonRef = useRef<HTMLButtonElement>(null)
    const projectsButtonRef = useRef<HTMLButtonElement>(null)
    const experienceDialogRef = useRef<ZoomDialogHandle>(null)
    const projectsDialogRef = useRef<ZoomDialogHandle>(null)
    const avatarRef = useRef<AvatarHandle>(null)
    const ballsRef = useRef<BallCanvasHandle>(null)
    const nameRef = useRef<HTMLHeadingElement>(null)
    const terminalRef = useRef<TerminalHandle>(null)
    const terminalButtonRef = useRef<HTMLButtonElement>(null)

    // True while the page slides in or out; also makes the balls ignore the card and the flag
    const isTransitioningRef = useRef(false)

    const [swing, setSwing] = useState<Swing | null>(null)
    const swingIdRef = useRef(0)
    const stopSwingTimeoutRef = useRef<number | undefined>(undefined)

    const languageClicksRef = useRef<number[]>([])
    const [isElevatorBroken, setIsElevatorBroken] = useState(false)
    const [nameDrop, setNameDrop] = useState<LetterDrop | null>(null)
    const [isWiped, setIsWiped] = useState(false)
    const isTakenOverRef = useRef(false)
    const cardHitsRef = useRef<number[]>([])
    const lastImpactSwingRef = useRef(-Infinity)

    const ballObstacles = useMemo<BallObstacle[]>(
        () => [
            { ref: cardRef, cornerRadius: 16, id: "card" },
            { ref: flagRef, cornerRadius: 0 },
        ],
        []
    )

    const stopSwing = useCallback(() => {
        clearTimeout(stopSwingTimeoutRef.current)
        setSwing(null)
    }, [])

    /** Everything on the card bounces and sways for a moment, as if hanging on strings */
    const startSwing = useCallback((direction: Swing["direction"]) => {
        clearTimeout(stopSwingTimeoutRef.current)
        swingIdRef.current += 1
        setSwing({ id: swingIdRef.current, direction })
        stopSwingTimeoutRef.current = window.setTimeout(() => setSwing(null), SWING_TOTAL_DURATION)
    }, [])

    useEffect(() => () => clearTimeout(stopSwingTimeoutRef.current), [])

    useEffect(() => {
        languageRef.current = language
    }, [language])

    /** A thrown ball that hits the card hard makes it swing; a few in a row and the avatar juggles */
    function handleBallImpact(id: string) {
        if (id !== "card" || isTransitioningRef.current) return
        const now = performance.now()
        if (now - lastImpactSwingRef.current > IMPACT_SWING_COOLDOWN) {
            lastImpactSwingRef.current = now
            startSwing(1)
        }

        // Only thrown balls count: with gravity on, every ball landing on the card hits it hard
        if (ballsRef.current?.getGravity() !== 0) return
        const hits = [...cardHitsRef.current.filter((time) => now - time < CARD_HITS_WINDOW), now]
        if (hits.length < CARD_HITS_FOR_KICK_UPS) {
            cardHitsRef.current = hits
            return
        }
        cardHitsRef.current = []
        avatarRef.current?.kickUps(messages.kickUps)
    }

    /** Past 50 balls the avatar gets scared and they all pop */
    function handleBallLimit() {
        avatarRef.current?.scare()
        avatarRef.current?.say(messages.tooManyBalls)
        ballsRef.current?.popAll()
    }

    function toggleGravity() {
        const balls = ballsRef.current
        if (!balls) return
        const isFlipping = balls.getGravity() === 0
        if (isFlipping && balls.countBalls() < MIN_BALLS_FOR_GRAVITY) balls.addBalls(12)
        balls.setGravity(isFlipping ? -1 : 0)
        if (!isTransitioningRef.current) startSwing(-1)
        avatarRef.current?.say(isFlipping ? messages.gravityUp : messages.gravityBack)
    }

    function toggleTie() {
        const isOn = avatarRef.current?.toggleTie()
        avatarRef.current?.say(isOn ? messages.tieOn : messages.tieOff)
    }

    function toggleCap() {
        const isOn = avatarRef.current?.toggleCap()
        avatarRef.current?.say(isOn ? messages.capOn : messages.capOff)
    }

    function makeItRain() {
        ballsRef.current?.rain("coin", PIX_COINS)
        avatarRef.current?.say(messages.pix)
    }

    function toggleNight() {
        const isNight = avatarRef.current?.toggleNight()
        avatarRef.current?.say(isNight ? messages.nightOn : messages.dayOn)
    }

    /**
     * LUC.IA takes the site over: the page glitches, then it's replaced by a bare 404 for a few
     * seconds, and everything comes back. Resolves once the page is back.
     */
    async function takeOver() {
        if (isTakenOverRef.current) return
        isTakenOverRef.current = true
        const root = document.documentElement
        const title = document.title

        if (!prefersReducedMotion()) root.classList.add("is-glitching")
        ballsRef.current?.popAll()
        avatarRef.current?.scare()
        avatarRef.current?.say(messages.takeoverHelp)
        await wait(TAKEOVER_GLITCH_DURATION)

        setIsWiped(true)
        root.classList.remove("is-glitching")
        document.title = "404"
        await wait(TAKEOVER_WIPE_DURATION)

        setIsWiped(false)
        document.title = title
        isTakenOverRef.current = false
        // Spoken in the language of when it's back
        avatarRef.current?.say(easterEggMessages[languageRef.current].takeoverRelief)
    }

    function handleSecretWord(word: SecretWord) {
        if (word === "tie") toggleTie()
        else if (word === "cap") toggleCap()
        else if (word === "pix") makeItRain()
        else if (word === "night") toggleNight()
        else avatarRef.current?.say(messages.sudo)
    }

    useSecretCodes({ onKonami: toggleGravity, onWord: handleSecretWord })

    // The console and the terminal always call the handlers of the latest render, in the current language
    const commandActionsRef = useRef<CommandActions | null>(null)
    useEffect(() => {
        commandActionsRef.current = {
            hire: toggleTie,
            cap: toggleCap,
            pix: makeItRain,
            night: toggleNight,
            gravity: toggleGravity,
            balls: (count) => ballsRef.current?.addBalls(count),
            sleep: () => avatarRef.current?.sleep(),
            contact: () => window.open(LINKS.linkedin, "_blank", "noopener"),
        }
    })

    useEffect(
        () => installConsoleCommands(() => languageRef.current, () => commandActionsRef.current),
        []
    )

    useEffect(
        () => watchTabPresence(pixelArtMe, () => {
            const { tabAway, tabBack } = easterEggMessages[languageRef.current]
            return { away: tabAway, back: tabBack }
        }),
        []
    )

    /** A triple click on the name snaps the strings: the letters fall to the floor and climb back */
    function handleNameClick(event: ReactMouseEvent) {
        const name = nameRef.current
        if (event.detail !== 3 || nameDrop || !name || prefersReducedMotion()) return
        window.getSelection()?.removeAllRanges()
        const distance = window.innerHeight - name.getBoundingClientRect().bottom - 8
        setNameDrop({ distance })
        window.setTimeout(() => setNameDrop(null), LETTER_DROP_DURATION)
    }

    useEffect(() => {
        if (hasGreeted) return
        hasGreeted = true
        printConsoleGreeting(pixelArtMe, translations[language].consoleGreeting)
        // Only once, in the language of the first visit
    }, [])

    // The page drops in from the top. The class was added by a script in index.html, before React loaded.
    useEffect(() => {
        const root = document.documentElement
        const home = homeRef.current
        if (!home || !root.classList.contains("is-entering")) return

        isTransitioningRef.current = true
        const entrance = home.animate(
            [{ transform: "translateY(-100vh)" }, { transform: "translateY(0)" }],
            { duration: SLIDE_DURATION, easing: EASE_OUT }
        )
        startSwing(1)

        let isCancelled = false
        entrance.ready
            .then(() => {
                if (!isCancelled) root.classList.remove("is-entering")
            })
            .catch(() => {})
        entrance.finished
            .then(() => {
                isTransitioningRef.current = false
            })
            .catch(() => {})

        return () => {
            isCancelled = true
            entrance.cancel()
            isTransitioningRef.current = false
            stopSwing()
        }
    }, [startSwing, stopSwing])

    /** The page leaves the screen like an elevator and comes back in the other language */
    async function handleLanguageClick() {
        const home = homeRef.current
        if (!home || isTransitioningRef.current) return

        stopSwing()
        const nextLanguage = language === "pt" ? "en" : "pt"

        const now = performance.now()
        const recentClicks = [...languageClicksRef.current.filter((time) => now - time < ELEVATOR_SPAM_WINDOW), now]
        const breaksDown = recentClicks.length >= ELEVATOR_SPAM_CLICKS
        languageClicksRef.current = breaksDown ? [] : recentClicks

        if (prefersReducedMotion()) {
            setLanguage(nextLanguage)
            return
        }

        const root = document.documentElement
        isTransitioningRef.current = true
        root.classList.add("is-switching-language")

        const direction = nextLanguage === "pt" ? -1 : 1

        try {
            const slideOut = breaksDown
                ? await breakDownElevator(home, direction)
                : home.animate(
                    [{ transform: "translateY(0)" }, { transform: `translateY(${direction * 100}vh)` }],
                    { duration: SLIDE_DURATION, easing: EASE_OUT, fill: "forwards" }
                )
            await slideOut.finished

            // Render the new language before the page comes back
            flushSync(() => {
                setLanguage(nextLanguage)
                startSwing(direction)
            })

            const slideIn = home.animate(
                [{ transform: `translateY(${-direction * 100}vh)` }, { transform: "translateY(0)" }],
                { duration: SLIDE_DURATION, easing: EASE_OUT }
            )
            slideOut.cancel()
            await slideIn.finished
        } finally {
            root.classList.remove("is-switching-language")
            isTransitioningRef.current = false
            setIsElevatorBroken(false)
        }
    }

    /**
     * Too many trips: the elevator jams halfway, shakes, shows a sign, then drops the rest of the way.
     * Returns that last drop, so the switch carries on from there.
     */
    async function breakDownElevator(home: HTMLElement, direction: 1 | -1) {
        const stuckAt = `translateY(${direction * ELEVATOR_STUCK_AT}vh)`
        const jam = home.animate([{ transform: "translateY(0)" }, { transform: stuckAt }], {
            duration: SLIDE_DURATION * 2,
            easing: EASE_OUT,
            fill: "forwards",
        })
        await jam.finished

        setIsElevatorBroken(true)
        const shake = home.animate(
            [0, -6, 6, -4, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px) ${stuckAt}` })),
            { duration: 500, iterations: 2, fill: "forwards" }
        )
        jam.cancel()
        await shake.finished
        await wait(ELEVATOR_STUCK_PAUSE)
        setIsElevatorBroken(false)

        // Gives way: speeds up as it falls instead of easing out
        const drop = home.animate([{ transform: stuckAt }, { transform: `translateY(${direction * 100}vh)` }], {
            duration: SLIDE_DURATION,
            easing: "cubic-bezier(.55, 0, 1, .45)",
            fill: "forwards",
        })
        shake.cancel()
        return drop
    }

    return (
        <SwingContext value={swing?.id ?? null}>
            <BallCanvas
                ref={ballsRef}
                obstacles={ballObstacles}
                ignoreObstaclesRef={isTransitioningRef}
                onImpact={handleBallImpact}
                onLimit={handleBallLimit}
            />

            {isElevatorBroken && (
                <div className="elevator-sign" role="status">
                    ⚠️ {messages.elevatorSign} ⚠️
                </div>
            )}

            <main className="home-section" ref={homeRef}>
                <LanguageButton onClick={handleLanguageClick} flagRef={flagRef} />

                <div
                    ref={cardRef}
                    className={swing ? "container-info is-swinging" : "container-info"}
                    style={swing ? { "--swing-direction": swing.direction } : undefined}
                >
                    <HangingButton
                        ref={terminalButtonRef}
                        className="terminal-button"
                        aria-label={t("openTerminal")}
                        title={t("openTerminal")}
                        onClick={() => terminalRef.current?.toggle()}
                    >
                        <TerminalIcon />
                    </HangingButton>
                    <div className="container-title">
                        <div>
                            <h1 ref={nameRef} onClick={handleNameClick}>
                                <SwingText text={NAME} weight={SWING_WEIGHTS.title} beat={SWING_BEATS.title} drop={nameDrop} />
                            </h1>
                            <p className="subtitle">
                                <SwingText text={ROLE} weight={SWING_WEIGHTS.subtitle} beat={SWING_BEATS.subtitle} />
                            </p>
                        </div>
                        <Avatar ref={avatarRef} />
                    </div>
                    <p>
                        <b>
                            <SwingText text={t("skillsLabel")} weight={SWING_WEIGHTS.text} beat={SWING_BEATS.skills} />
                        </b>{" "}
                        <SwingText text={SKILLS} weight={SWING_WEIGHTS.text} beat={SWING_BEATS.skills} />
                    </p>
                    <p>
                        <b>
                            <SwingText text={t("educationLabel")} weight={SWING_WEIGHTS.text} beat={SWING_BEATS.education} />
                        </b>{" "}
                        <SwingText text={t("education")} weight={SWING_WEIGHTS.text} beat={SWING_BEATS.education} />
                    </p>
                    <div className="container-button">
                        <HangingLink className="button" href={LINKS.github} target="_blank" rel="noopener">
                            GitHub
                        </HangingLink>
                        <HangingLink className="button" href={LINKS.linkedin} target="_blank" rel="noopener">
                            LinkedIn
                        </HangingLink>
                        <HangingButton
                            ref={experienceButtonRef}
                            className="button"
                            onClick={() => experienceDialogRef.current?.open()}
                        >
                            {t("experiences")}
                        </HangingButton>
                        <HangingButton
                            ref={projectsButtonRef}
                            className="button"
                            onClick={() => projectsDialogRef.current?.open()}
                        >
                            {t("projects")}
                        </HangingButton>
                    </div>
                </div>
            </main>

            <ZoomDialog ref={projectsDialogRef} title={t("projects")} openerRef={projectsButtonRef}>
                <ProjectList />
            </ZoomDialog>

            <Terminal
                ref={terminalRef}
                openerRef={terminalButtonRef}
                actionsRef={commandActionsRef}
                onTakeOver={takeOver}
            />

            {/* What's left after LUC.IA's takeover: a bare page, with no styles at all */}
            {isWiped && (
                <div className="wiped-page" role="alert">
                    <h1>{messages.wipedTitle}</h1>
                    <p>{messages.wipedText}</p>
                    <hr />
                    <p>LUC.IA</p>
                </div>
            )}

            <ZoomDialog ref={experienceDialogRef} title={t("experiences")} openerRef={experienceButtonRef}>
                <ExperienceList />
            </ZoomDialog>
        </SwingContext>
    )
}
