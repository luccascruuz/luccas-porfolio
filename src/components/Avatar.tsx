import { useEffect, useImperativeHandle, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type Ref } from "react"
import { flushSync } from "react-dom"
import { avatarMessages } from "../data/avatarMessages"
import { easterEggMessages } from "../data/easterEggMessages"
import { useLanguage } from "../i18n/languageContext"
import type { Language } from "../i18n/translations"
import { createAvatarScene, lightAt, type AvatarScene, type RoomLight } from "../lib/avatarScene"
import { ballKindFor, getBallSpriteUrl } from "../lib/ballSimulation"
import { prefersReducedMotion } from "../lib/motion"
import { ART_GRID, DEFAULT_LOOK } from "../lib/pixelArt"
import pixelArtMe from "../assets/pixelArtMe.png"
import { SWING_BEATS, SWING_WEIGHTS } from "../lib/swing"
import { useSwingStyle } from "./swingContext"

/** Pixel the eyes rest on, in the 22×22 grid of the pixel art */
const EYE_CENTERS = [
    { column: 7, row: 10 },
    { column: 14, row: 10 },
]
const SPEECH_BUBBLE_DURATION = 4000
/** Pointer distance, in px, at which the viewpoint reaches its widest angle into the window */
const LOOK_RANGE = 500
/** Without any input for this long, he falls asleep */
const IDLE_BEFORE_SLEEP = 30_000
/** Hovering him for this long makes him take off the sunglasses */
const STARE_BEFORE_GLASSES_OFF = 10_000
const GLASSES_OFF_DURATION = 5000
/** How often the room checks the clock to change its light */
const CLOCK_CHECK_INTERVAL = 60_000

type Eye = { x: number; y: number }
type SpeechBubble = {
    text: string
    language: Language
    /** Changes with every message, so the text remounts and plays its swap animation */
    id: number
    /** True when it replaced a message that was already on screen */
    isSwap: boolean
}
type Reaction = "scared" | "kick-ups"

export type AvatarHandle = {
    say: (text: string) => void
    /** Shakes, startled */
    scare: () => void
    /** Juggles a ball on his head a few times, then says `message` */
    kickUps: (message: string) => void
    /** Each returns whether the accessory is on now */
    toggleTie: () => boolean
    toggleCap: () => boolean
    /** Switches the room between night and day; returns whether it is night now */
    toggleNight: () => boolean
    sleep: () => void
}

function sameEyes(first: Eye[], second: Eye[]) {
    return first.every((eye, index) => eye.x === second[index].x && eye.y === second[index].y)
}

const currentClockLight = () => lightAt(new Date().getHours())

export function Avatar({ ref }: { ref?: Ref<AvatarHandle> }) {
    const { language, t } = useLanguage()
    const swingStyle = useSwingStyle(SWING_WEIGHTS.object, SWING_BEATS.title)
    const avatarRef = useRef<HTMLButtonElement>(null)
    const sceneCanvasRef = useRef<HTMLCanvasElement>(null)
    const sceneRef = useRef<AvatarScene | null>(null)
    const messageIndexRef = useRef(0)
    const hideSpeechBubbleTimeoutRef = useRef<number | undefined>(undefined)
    const isSleepingRef = useRef(false)
    const languageRef = useRef(language)

    const [eyes, setEyes] = useState(DEFAULT_LOOK.eyes)
    const [isBlinking, setIsBlinking] = useState(false)
    const [isSleeping, setIsSleeping] = useState(false)
    const [areGlassesOff, setAreGlassesOff] = useState(false)
    const [hasTie, setHasTie] = useState(false)
    const [hasCap, setHasCap] = useState(false)
    const [clockLight, setClockLight] = useState<RoomLight>(currentClockLight)
    const [forcedLight, setForcedLight] = useState<RoomLight | null>(null)
    const [reaction, setReaction] = useState<Reaction | null>(null)
    const [speechBubble, setSpeechBubble] = useState<SpeechBubble | null>(null)
    const [isSpeechBubbleLeaving, setIsSpeechBubbleLeaving] = useState(false)
    // Switching the language hides what was said in the other one
    const visibleSpeechBubble = speechBubble?.language === language ? speechBubble : null
    // He leans out of the window while he talks, and goes back in as the bubble leaves
    const isTalking = visibleSpeechBubble !== null && !isSpeechBubbleLeaving
    const light = forcedLight ?? clockLight
    const kickUpBall = useMemo(() => getBallSpriteUrl(ballKindFor(language)), [language])

    useEffect(() => {
        isSleepingRef.current = isSleeping
        languageRef.current = language
    }, [isSleeping, language])

    useEffect(() => {
        const canvas = sceneCanvasRef.current
        if (!canvas) return
        const scene = createAvatarScene(canvas, pixelArtMe, { reducedMotion: prefersReducedMotion() })
        sceneRef.current = scene
        return () => {
            scene.destroy()
            sceneRef.current = null
        }
    }, [])

    useEffect(() => {
        sceneRef.current?.setLook({
            eyes,
            eyesClosed: isBlinking || isSleeping,
            // He sleeps without the sunglasses, so the closed eyes show
            glassesOff: areGlassesOff || isSleeping,
            tie: hasTie,
            cap: hasCap,
        })
    }, [eyes, isBlinking, isSleeping, areGlassesOff, hasTie, hasCap])
    useEffect(() => sceneRef.current?.setTalking(isTalking), [isTalking])
    useEffect(() => sceneRef.current?.setLight(light), [light])

    // The room follows the visitor's clock
    useEffect(() => {
        const interval = window.setInterval(() => setClockLight(currentClockLight()), CLOCK_CHECK_INTERVAL)
        return () => clearInterval(interval)
    }, [])

    // The eyes follow the pointer, one pixel at a time, inside the sunglasses,
    // and the viewpoint follows it too, so the room behind the window shows from the side
    useEffect(() => {
        let frame: number | undefined

        function lookAt(pointerX: number, pointerY: number) {
            const avatar = avatarRef.current
            if (!avatar) return
            const avatarRect = avatar.getBoundingClientRect()
            const pixelSize = avatarRect.width / ART_GRID

            const nextEyes = EYE_CENTERS.map(({ column, row }) => {
                const distanceX = pointerX - (avatarRect.left + (column + 0.5) * pixelSize)
                const distanceY = pointerY - (avatarRect.top + (row + 0.5) * pixelSize)
                const distance = Math.hypot(distanceX, distanceY) || 1
                const strength = Math.min(1, distance / 150)
                return {
                    x: column + Math.round((distanceX / distance) * 2 * strength),
                    y: row + Math.round((distanceY / distance) * strength),
                }
            })
            setEyes((currentEyes) => (sameEyes(currentEyes, nextEyes) ? currentEyes : nextEyes))

            const clamp = (value: number) => Math.max(-1, Math.min(1, value))
            sceneRef.current?.lookFrom(
                clamp((pointerX - (avatarRect.left + avatarRect.width / 2)) / LOOK_RANGE),
                clamp((pointerY - (avatarRect.top + avatarRect.height / 2)) / LOOK_RANGE)
            )
        }

        function handlePointerMove(event: PointerEvent) {
            if (frame !== undefined) cancelAnimationFrame(frame)
            frame = requestAnimationFrame(() => lookAt(event.clientX, event.clientY))
        }

        window.addEventListener("pointermove", handlePointerMove)
        return () => {
            window.removeEventListener("pointermove", handlePointerMove)
            if (frame !== undefined) cancelAnimationFrame(frame)
        }
    }, [])

    useEffect(() => {
        let timeout: number

        function scheduleBlink() {
            timeout = window.setTimeout(() => {
                setIsBlinking(true)
                timeout = window.setTimeout(() => {
                    setIsBlinking(false)
                    scheduleBlink()
                }, 150)
            }, 3000 + Math.random() * 3000)
        }

        scheduleBlink()
        return () => clearTimeout(timeout)
    }, [])

    useEffect(() => () => clearTimeout(hideSpeechBubbleTimeoutRef.current), [])

    function showMessage(text: string) {
        const id = (speechBubble?.id ?? 0) + 1
        const isOnScreen = visibleSpeechBubble !== null && !isSpeechBubbleLeaving

        if (isOnScreen) {
            // Already talking: keep the bubble and only swap the text, masked by a short blur
            setSpeechBubble({ text, language, id, isSwap: true })
        } else {
            // Hide the bubble, force a reflow, then show it again so its pop animation plays
            flushSync(() => setSpeechBubble(null))
            void avatarRef.current?.offsetWidth
            setSpeechBubble({ text, language, id, isSwap: false })
        }
        setIsSpeechBubbleLeaving(false)

        clearTimeout(hideSpeechBubbleTimeoutRef.current)
        hideSpeechBubbleTimeoutRef.current = window.setTimeout(() => setIsSpeechBubbleLeaving(true), SPEECH_BUBBLE_DURATION)
    }

    // Kept fresh on every render, so the listeners below always reach the current state
    const showMessageRef = useRef(showMessage)
    useEffect(() => {
        showMessageRef.current = showMessage
    })

    // After a while without any input he dozes off; any input wakes him up
    useEffect(() => {
        let lastActivity = performance.now()

        function handleActivity(event: Event) {
            lastActivity = performance.now()
            if (!isSleepingRef.current) return
            setIsSleeping(false)
            // Clicking him already makes him talk
            if (!avatarRef.current?.contains(event.target as Node)) {
                showMessageRef.current(easterEggMessages[languageRef.current].wakeUp)
            }
        }

        const interval = window.setInterval(() => {
            const isDialogOpen = document.querySelector("dialog:modal") !== null
            if (!isSleepingRef.current && !isDialogOpen && performance.now() - lastActivity > IDLE_BEFORE_SLEEP) {
                setIsSleeping(true)
            }
        }, 1000)

        const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const
        events.forEach((name) => window.addEventListener(name, handleActivity, { passive: true }))
        return () => {
            clearInterval(interval)
            events.forEach((name) => window.removeEventListener(name, handleActivity))
        }
    }, [])

    // Hovered for a long time, he takes off the sunglasses to see who is staring
    const stareTimeoutRef = useRef<number | undefined>(undefined)
    const glassesTimeoutRef = useRef<number | undefined>(undefined)
    useEffect(() => () => {
        clearTimeout(stareTimeoutRef.current)
        clearTimeout(glassesTimeoutRef.current)
    }, [])

    function handlePointerEnter(event: ReactPointerEvent) {
        if (event.pointerType !== "mouse") return
        clearTimeout(stareTimeoutRef.current)
        stareTimeoutRef.current = window.setTimeout(() => {
            if (isSleepingRef.current) return
            setAreGlassesOff(true)
            showMessageRef.current(easterEggMessages[language].staredAt)
            clearTimeout(glassesTimeoutRef.current)
            glassesTimeoutRef.current = window.setTimeout(() => setAreGlassesOff(false), GLASSES_OFF_DURATION)
        }, STARE_BEFORE_GLASSES_OFF)
    }

    function handlePointerLeave() {
        clearTimeout(stareTimeoutRef.current)
    }

    const kickUpsMessageRef = useRef<string | null>(null)

    function react(nextReaction: Reaction) {
        if (prefersReducedMotion()) return
        // Removing it first restarts the animation when it is already playing
        flushSync(() => setReaction(null))
        setReaction(nextReaction)
    }

    useImperativeHandle(ref, () => ({
        say: showMessage,
        scare() {
            setIsSleeping(false)
            react("scared")
        },
        kickUps(message) {
            setIsSleeping(false)
            if (prefersReducedMotion()) {
                showMessage(message)
                return
            }
            // He talks after the last kick: the bubble would be in the ball's way, and talking leans him out
            kickUpsMessageRef.current = message
            react("kick-ups")
        },
        toggleTie() {
            setHasTie(!hasTie)
            return !hasTie
        },
        toggleCap() {
            setHasCap(!hasCap)
            return !hasCap
        },
        toggleNight() {
            const isNight = light !== "night"
            setForcedLight(isNight ? "night" : "day")
            return isNight
        },
        sleep: () => setIsSleeping(true),
    }))

    function handleClick() {
        const messages = avatarMessages[language]
        const text = messages[messageIndexRef.current % messages.length]
        messageIndexRef.current = (messageIndexRef.current + 1) % messages.length
        showMessage(text)
    }

    const wrapperClasses = ["avatar-wrapper", reaction && `is-${reaction}`].filter(Boolean).join(" ")

    return (
        <div
            className={wrapperClasses}
            onAnimationEnd={(event) => {
                if (event.animationName === "avatar-shake") setReaction(null)
                if (event.animationName === "kick-up-ball") {
                    setReaction(null)
                    if (kickUpsMessageRef.current) showMessage(kickUpsMessageRef.current)
                    kickUpsMessageRef.current = null
                }
            }}
        >
            <p
                className={isSpeechBubbleLeaving ? "speech-bubble is-leaving" : "speech-bubble"}
                aria-live="polite"
                hidden={!visibleSpeechBubble}
                onAnimationEnd={(event) => {
                    // Removed once its exit animation has played
                    if (event.animationName === "speech-bubble-leave" || event.animationName === "fade-out") {
                        setSpeechBubble(null)
                        setIsSpeechBubbleLeaving(false)
                    }
                }}
            >
                {visibleSpeechBubble && (
                    <span
                        key={visibleSpeechBubble.id}
                        className={visibleSpeechBubble.isSwap ? "speech-text is-swapping" : "speech-text"}
                    >
                        {visibleSpeechBubble.text}
                    </span>
                )}
            </p>
            {isSleeping && !isTalking && (
                <span className="sleep-z" aria-hidden="true">
                    <span>z</span>
                    <span>z</span>
                    <span>Z</span>
                </span>
            )}
            {reaction === "kick-ups" && <img className="kick-up-ball" src={kickUpBall} alt="" draggable={false} />}
            <button
                ref={avatarRef}
                className="avatar"
                style={swingStyle}
                aria-label={t("avatarLabel")}
                onClick={handleClick}
                onPointerEnter={handlePointerEnter}
                onPointerLeave={handlePointerLeave}
            >
                {/* The window, the room behind it and the character, drawn as 3D pixel art (see avatarScene.ts) */}
                <canvas ref={sceneCanvasRef} className="avatar-scene" aria-hidden="true" />
            </button>
        </div>
    )
}
