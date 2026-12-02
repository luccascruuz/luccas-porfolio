import { useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from "react"
import { useLanguage } from "../i18n/languageContext"
import { createBallSimulation, type BallKind, type BallSimulation, type Gravity } from "../lib/ballSimulation"
import { prefersReducedMotion } from "../lib/motion"

export type BallObstacle = {
    ref: RefObject<HTMLElement | null>
    cornerRadius: number
    /** Hard hits on an obstacle with an id are reported through onImpact */
    id?: string
}

export type BallCanvasHandle = {
    /** Adds balls at random spots on the screen */
    addBalls: (count: number) => void
    rain: (kind: BallKind, count: number) => void
    popAll: () => void
    setGravity: (gravity: Gravity) => void
    getGravity: () => Gravity
    countBalls: () => number
}

type BallCanvasProps = {
    ref?: Ref<BallCanvasHandle>
    obstacles: BallObstacle[]
    /** While true the balls pass through the obstacles, e.g. while the page slides away */
    ignoreObstaclesRef: RefObject<boolean>
    onImpact?: (id: string, speed: number) => void
    onLimit?: () => void
}

/** A click that lands on these does its own thing: it never adds or grabs a ball */
const INTERACTIVE = "button, a, dialog, .container-info"
/** The click that follows letting go of a ball must not add a new one */
const CLICK_AFTER_RELEASE = 300

/**
 * Balls added on each click, bouncing in the background:
 * soccer balls in Portuguese, American footballs in English. They can be grabbed and thrown.
 */
export function BallCanvas({ ref, obstacles, ignoreObstaclesRef, onImpact, onLimit }: BallCanvasProps) {
    const { language } = useLanguage()
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const simulationRef = useRef<BallSimulation | null>(null)
    const languageRef = useRef(language)
    const obstaclesRef = useRef(obstacles)
    const onImpactRef = useRef(onImpact)
    const onLimitRef = useRef(onLimit)
    const isDisabled = prefersReducedMotion()

    useEffect(() => {
        languageRef.current = language
        obstaclesRef.current = obstacles
        onImpactRef.current = onImpact
        onLimitRef.current = onLimit
    })

    useImperativeHandle(ref, () => ({
        addBalls(count) {
            const simulation = simulationRef.current
            if (!simulation) return
            for (let index = 0; index < count; index++) {
                simulation.addBall(
                    window.innerWidth * (0.05 + Math.random() * 0.9),
                    window.innerHeight * (0.05 + Math.random() * 0.9)
                )
            }
        },
        rain: (kind, count) => simulationRef.current?.rain(kind, count),
        popAll: () => simulationRef.current?.popAll(),
        setGravity: (gravity) => simulationRef.current?.setGravity(gravity),
        getGravity: () => simulationRef.current?.getGravity() ?? 0,
        countBalls: () => simulationRef.current?.countBalls() ?? 0,
    }), [])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas || isDisabled) return

        const root = document.documentElement
        const simulation = createBallSimulation(canvas, {
            getLanguage: () => languageRef.current,
            getObstacles: () => {
                if (ignoreObstaclesRef.current) return []
                return obstaclesRef.current.flatMap(({ ref, cornerRadius, id }) =>
                    ref.current ? [{ rect: ref.current.getBoundingClientRect(), cornerRadius, id }] : []
                )
            },
            onImpact: (id, speed) => onImpactRef.current?.(id, speed),
            onLimit: () => onLimitRef.current?.(),
        })
        simulationRef.current = simulation

        const resizeObserver = new ResizeObserver(simulation.resize)
        resizeObserver.observe(canvas)

        const portrait = matchMedia("(orientation: portrait)")
        portrait.addEventListener("change", simulation.removeAllBalls)

        let heldPointer: number | null = null
        let releasedAt = -Infinity

        function isOnBackground(event: Event) {
            return !(event.target as Element).closest(INTERACTIVE)
        }

        function handlePointerDown(event: PointerEvent) {
            if (event.button !== 0 || !isOnBackground(event)) return
            if (!simulation.grab(event.clientX, event.clientY)) return
            // No text selection or native drag while holding a ball
            event.preventDefault()
            heldPointer = event.pointerId
            root.classList.add("is-holding-ball")
        }

        function handlePointerMove(event: PointerEvent) {
            if (heldPointer === event.pointerId) {
                simulation.drag(event.clientX, event.clientY)
                return
            }
            // An open hand over a ball hints that it can be picked up
            if (event.pointerType === "mouse") {
                root.classList.toggle(
                    "is-over-ball",
                    isOnBackground(event) && simulation.isBallAt(event.clientX, event.clientY)
                )
            }
        }

        function handlePointerUp(event: PointerEvent) {
            if (heldPointer !== event.pointerId) return
            heldPointer = null
            simulation.release()
            releasedAt = performance.now()
            root.classList.remove("is-holding-ball")
        }

        function handleClick(event: MouseEvent) {
            // detail is 0 for clicks made with the keyboard
            if (event.detail === 0 || (event.target as Element).closest("dialog, .wiped-page")) return
            if (performance.now() - releasedAt < CLICK_AFTER_RELEASE) return
            simulation.addBall(event.clientX, event.clientY)
        }

        document.addEventListener("pointerdown", handlePointerDown)
        window.addEventListener("pointermove", handlePointerMove)
        window.addEventListener("pointerup", handlePointerUp)
        window.addEventListener("pointercancel", handlePointerUp)
        document.addEventListener("click", handleClick)

        return () => {
            resizeObserver.disconnect()
            portrait.removeEventListener("change", simulation.removeAllBalls)
            document.removeEventListener("pointerdown", handlePointerDown)
            window.removeEventListener("pointermove", handlePointerMove)
            window.removeEventListener("pointerup", handlePointerUp)
            window.removeEventListener("pointercancel", handlePointerUp)
            document.removeEventListener("click", handleClick)
            root.classList.remove("is-holding-ball", "is-over-ball")
            simulation.destroy()
            simulationRef.current = null
        }
    }, [ignoreObstaclesRef, isDisabled])

    return <canvas ref={canvasRef} className="background-ball" aria-hidden="true" hidden={isDisabled} />
}
