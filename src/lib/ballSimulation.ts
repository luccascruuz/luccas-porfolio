import type { Language } from "../i18n/translations"
import {
    BALL_SPRITE_SIZE,
    getAmericanFootballPixel,
    getCoinPixel,
    getSoccerBallPixel,
    type BallPixel,
} from "./ballSprites"

const BALL_SPEED = 220
const BALL_LIMIT = 50
/** A new ball grows in from 60% of its size instead of appearing out of nowhere */
const SPAWN_DURATION = 0.15
const SPAWN_SCALE = 0.6
/** Popped balls shrink away instead of vanishing */
const POP_DURATION = 0.2
/** Rotations drawn ahead of time for each ball: 64 steps of 5.6°, finer than the 24px sprite can show */
const SPRITE_ANGLES = 64
const SPRITE_ANGLE_STEP = (Math.PI * 2) / SPRITE_ANGLES

/** Gravity, in px/s², when the Konami code turns it on (and for the coins that rain down) */
const GRAVITY = 1400
/** Share of the speed a ball keeps when it bounces with gravity on, so it settles down */
const RESTITUTION = 0.78
/** Slows the balls down with gravity on, so they come to rest */
const AIR_DRAG = 0.35
/** How fast a thrown ball goes back to cruising speed, per second */
const SPEED_RECOVERY = 1.2
/** A thrown ball never goes faster than this */
const MAX_THROW_SPEED = 1800
/** How much of the pointer's recent path is used to measure the throw */
const THROW_SAMPLE_WINDOW = 90
/** A hit harder than this is reported, so the card can react to it */
const IMPACT_SPEED = 480

export type BallKind = "soccer" | "football" | "coin"

const SPRITE_PIXELS: Record<BallKind, BallPixel> = {
    soccer: getSoccerBallPixel,
    football: getAmericanFootballPixel,
    coin: getCoinPixel,
}

const spriteSheets = new Map<BallKind, HTMLCanvasElement>()

/**
 * Every rotation of a ball side by side in one canvas, built once per ball type on first use.
 * Drawing a ball is then a single drawImage instead of computing its 576 pixels on every frame.
 */
function getSpriteSheet(kind: BallKind) {
    const cached = spriteSheets.get(kind)
    if (cached) return cached

    const getPixel = SPRITE_PIXELS[kind]
    const sheet = document.createElement("canvas")
    sheet.width = BALL_SPRITE_SIZE * SPRITE_ANGLES
    sheet.height = BALL_SPRITE_SIZE
    const sheetContext = sheet.getContext("2d")!
    const image = sheetContext.createImageData(sheet.width, sheet.height)
    const pixels = image.data

    for (let frame = 0; frame < SPRITE_ANGLES; frame++) {
        const cos = Math.cos(frame * SPRITE_ANGLE_STEP)
        const sin = Math.sin(frame * SPRITE_ANGLE_STEP)

        for (let row = 0; row < BALL_SPRITE_SIZE; row++) {
            for (let column = 0; column < BALL_SPRITE_SIZE; column++) {
                const x = column + 0.5 - BALL_SPRITE_SIZE / 2
                const y = row + 0.5 - BALL_SPRITE_SIZE / 2
                const color = getPixel(x, y, x * cos + y * sin, y * cos - x * sin)
                if (!color) continue

                const index = (row * sheet.width + frame * BALL_SPRITE_SIZE + column) * 4
                pixels[index] = color[0]
                pixels[index + 1] = color[1]
                pixels[index + 2] = color[2]
                pixels[index + 3] = 255
            }
        }
    }

    sheetContext.putImageData(image, 0, 0)
    spriteSheets.set(kind, sheet)
    return sheet
}

/** One upright ball as an image URL, for the ball the avatar juggles */
export function getBallSpriteUrl(kind: BallKind) {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = BALL_SPRITE_SIZE
    canvas.getContext("2d")!.drawImage(getSpriteSheet(kind), 0, 0, BALL_SPRITE_SIZE, BALL_SPRITE_SIZE, 0, 0, BALL_SPRITE_SIZE, BALL_SPRITE_SIZE)
    return canvas.toDataURL()
}

export function ballKindFor(language: Language): BallKind {
    return language === "pt" ? "soccer" : "football"
}

type Obstacle = { rect: DOMRect; cornerRadius: number; id?: string }

/** -1 pulls the balls up, 1 down, 0 lets them float at a constant speed */
export type Gravity = -1 | 0 | 1

type Ball = {
    x: number
    y: number
    velocityX: number
    velocityY: number
    angle: number
    /** Seconds since the ball was added */
    age: number
    /** Null follows the language of the page */
    kind: BallKind | null
    /** Falls from the top and leaves through the bottom of the screen */
    isRain: boolean
    isHeld: boolean
    /** Seconds since it started popping, or null */
    popAge: number | null
}

type PointerSample = { x: number; y: number; time: number }

/** Strong ease-out, close to cubic-bezier(0.23, 1, 0.32, 1) */
function easeOut(progress: number) {
    return 1 - (1 - progress) ** 4
}

/** Diagonal directions only, so a ball never gets stuck bouncing straight up and down */
function randomDiagonal() {
    return Math.PI / 6 + Math.random() * (Math.PI / 6) + Math.floor(Math.random() * 4) * (Math.PI / 2)
}

type BallSimulationOptions = {
    getLanguage: () => Language
    /** Rectangles the balls bounce on, read again on every frame */
    getObstacles: () => Obstacle[]
    /** A ball hit an obstacle with an id hard, e.g. after being thrown */
    onImpact?: (id: string, speed: number) => void
    /** Someone tried to add a ball past the limit */
    onLimit?: () => void
}

/**
 * Pixel art balls bouncing on the screen edges and on the obstacles. They can be grabbed and thrown.
 * Runs outside React: the balls change 60 times per second and never need a render.
 */
export function createBallSimulation(
    canvas: HTMLCanvasElement,
    { getLanguage, getObstacles, onImpact, onLimit }: BallSimulationOptions
) {
    const context = canvas.getContext("2d")!

    let balls: Ball[] = []
    let ballSize = 48
    let gravity: Gravity = 0
    let lastTime: number | undefined
    let frame: number | undefined
    let heldBall: Ball | null = null
    let pointerSamples: PointerSample[] = []

    const getBallRadius = () => ballSize * 0.47

    function resize() {
        const ratio = window.devicePixelRatio || 1
        canvas.width = Math.round(canvas.clientWidth * ratio)
        canvas.height = Math.round(canvas.clientHeight * ratio)
        context.setTransform(ratio, 0, 0, ratio, 0, 0)
        context.imageSmoothingEnabled = false
        ballSize = canvas.clientWidth < 600 ? 36 : 48
    }

    function start() {
        if (frame === undefined) frame = requestAnimationFrame(update)
    }

    function drawBall(ball: Ball, kind: BallKind) {
        const frame = ((Math.round(ball.angle / SPRITE_ANGLE_STEP) % SPRITE_ANGLES) + SPRITE_ANGLES) % SPRITE_ANGLES
        const growth = Math.min(1, ball.age / SPAWN_DURATION)
        let size = ballSize * (SPAWN_SCALE + (1 - SPAWN_SCALE) * easeOut(growth))
        // Picked up, it comes a little closer
        if (ball.isHeld) size *= 1.15
        if (ball.popAge !== null) {
            const progress = Math.min(1, ball.popAge / POP_DURATION)
            size *= 1 - easeOut(progress)
            context.globalAlpha = 1 - progress
        }
        context.drawImage(
            getSpriteSheet(kind),
            frame * BALL_SPRITE_SIZE, 0, BALL_SPRITE_SIZE, BALL_SPRITE_SIZE,
            ball.x - size / 2, ball.y - size / 2, size, size
        )
        context.globalAlpha = 1
    }

    /** Bounces the velocity off a surface with normal (normalX, normalY), returning the impact speed */
    function reflect(ball: Ball, normalX: number, normalY: number, restitution: number) {
        const dot = ball.velocityX * normalX + ball.velocityY * normalY
        if (dot >= 0) return 0
        ball.velocityX -= (1 + restitution) * dot * normalX
        ball.velocityY -= (1 + restitution) * dot * normalY
        return -dot
    }

    function bounceOnScreenEdges(ball: Ball, restitution: number) {
        const radius = getBallRadius()
        const width = canvas.clientWidth
        const height = canvas.clientHeight

        if (ball.x < radius) {
            ball.x = radius
            reflect(ball, 1, 0, restitution)
        } else if (ball.x > width - radius) {
            ball.x = width - radius
            reflect(ball, -1, 0, restitution)
        }

        // Raining coins come in from above the screen and leave through the bottom
        if (ball.isRain) return

        if (ball.y < radius) {
            ball.y = radius
            reflect(ball, 0, 1, restitution)
        } else if (ball.y > height - radius) {
            ball.y = height - radius
            reflect(ball, 0, -1, restitution)
        }
    }

    function bounceOnRectangle(ball: Ball, { rect, cornerRadius, id }: Obstacle, restitution: number) {
        const radius = getBallRadius()
        const closestX = Math.min(Math.max(ball.x, rect.left + cornerRadius), rect.right - cornerRadius)
        const closestY = Math.min(Math.max(ball.y, rect.top + cornerRadius), rect.bottom - cornerRadius)
        let normalX = ball.x - closestX
        let normalY = ball.y - closestY
        const distance = Math.hypot(normalX, normalY)

        if (distance >= radius + cornerRadius) return

        if (distance > 0) {
            normalX /= distance
            normalY /= distance
            ball.x = closestX + normalX * (radius + cornerRadius)
            ball.y = closestY + normalY * (radius + cornerRadius)
        } else {
            // The center is inside the rectangle: push it out through the closest side
            const sides = [
                { distance: ball.x - rect.left, normalX: -1, normalY: 0 },
                { distance: rect.right - ball.x, normalX: 1, normalY: 0 },
                { distance: ball.y - rect.top, normalX: 0, normalY: -1 },
                { distance: rect.bottom - ball.y, normalX: 0, normalY: 1 },
            ]
            const closestSide = sides.reduce((closest, side) => (side.distance < closest.distance ? side : closest))
            normalX = closestSide.normalX
            normalY = closestSide.normalY
            ball.x += normalX * (closestSide.distance + radius)
            ball.y += normalY * (closestSide.distance + radius)
        }

        const impactSpeed = reflect(ball, normalX, normalY, restitution)
        if (id && impactSpeed > IMPACT_SPEED && !ball.isRain) onImpact?.(id, impactSpeed)
    }

    function updateBallAngle(ball: Ball, deltaTime: number, kind: BallKind) {
        // A soccer ball (or a coin) rolls; an American football points where it is going
        if (kind !== "football") {
            ball.angle += (ball.velocityX / getBallRadius()) * 0.5 * deltaTime
            return
        }

        const targetAngle = Math.atan2(ball.velocityY, ball.velocityX)
        const difference = Math.atan2(Math.sin(targetAngle - ball.angle), Math.cos(targetAngle - ball.angle))
        ball.angle += difference * Math.min(1, deltaTime * 8)
    }

    /** Without gravity every ball cruises at the same speed: a thrown one slows back down to it */
    function recoverCruisingSpeed(ball: Ball, deltaTime: number) {
        const speed = Math.hypot(ball.velocityX, ball.velocityY)
        if (speed < 1) {
            const angle = randomDiagonal()
            ball.velocityX = Math.cos(angle) * BALL_SPEED
            ball.velocityY = Math.sin(angle) * BALL_SPEED
            return
        }
        const nextSpeed = speed + (BALL_SPEED - speed) * Math.min(1, deltaTime * SPEED_RECOVERY)
        ball.velocityX *= nextSpeed / speed
        ball.velocityY *= nextSpeed / speed
    }

    function hasRoomAround(rect: DOMRect) {
        return rect.left >= ballSize || canvas.clientWidth - rect.right >= ballSize
    }

    function isOverlapping(ball: Ball, { rect, cornerRadius }: Obstacle) {
        const closestX = Math.min(Math.max(ball.x, rect.left + cornerRadius), rect.right - cornerRadius)
        const closestY = Math.min(Math.max(ball.y, rect.top + cornerRadius), rect.bottom - cornerRadius)
        return Math.hypot(ball.x - closestX, ball.y - closestY) < getBallRadius() + cornerRadius - 0.5
    }

    function escapeIfTrapped(ball: Ball, obstacles: Obstacle[]) {
        const trappedIn = obstacles
            .filter((obstacle) => isOverlapping(ball, obstacle))
            .sort((first, second) => first.rect.width - second.rect.width)[0]
        if (!trappedIn) return

        const { rect } = trappedIn
        const goesLeft = ball.x < (rect.left + rect.right) / 2
        ball.x = goesLeft ? rect.left - getBallRadius() : rect.right + getBallRadius()
        ball.velocityX = goesLeft ? -Math.abs(ball.velocityX) : Math.abs(ball.velocityX)
    }

    function moveBall(ball: Ball, deltaTime: number, obstacles: Obstacle[]) {
        const ballGravity = ball.isRain ? 1 : gravity
        let restitution = 1

        if (ballGravity === 0) {
            recoverCruisingSpeed(ball, deltaTime)
        } else {
            ball.velocityY += ballGravity * GRAVITY * deltaTime
            const drag = 1 - Math.min(1, AIR_DRAG * deltaTime)
            ball.velocityX *= drag
            ball.velocityY *= drag
            restitution = RESTITUTION
        }

        ball.x += ball.velocityX * deltaTime
        ball.y += ball.velocityY * deltaTime
        obstacles.forEach((obstacle) => bounceOnRectangle(ball, obstacle, restitution))
        escapeIfTrapped(ball, obstacles)
        bounceOnScreenEdges(ball, restitution)
    }

    function update(time: number) {
        const deltaTime = Math.min((time - (lastTime ?? time)) / 1000, 1 / 30)
        lastTime = time

        const languageKind = ballKindFor(getLanguage())
        const obstacles = getObstacles().filter(({ rect }) => hasRoomAround(rect))
        const height = canvas.clientHeight

        context.clearRect(0, 0, canvas.clientWidth, height)

        balls.forEach((ball) => {
            const kind = ball.kind ?? languageKind
            ball.age += deltaTime
            if (ball.popAge !== null) ball.popAge += deltaTime
            else if (!ball.isHeld) moveBall(ball, deltaTime, obstacles)
            updateBallAngle(ball, deltaTime, kind)
            drawBall(ball, kind)
        })

        balls = balls.filter((ball) => {
            if (ball.popAge !== null && ball.popAge >= POP_DURATION) return false
            if (ball.isRain && ball.y - ballSize > height) return false
            return true
        })
        if (heldBall && !balls.includes(heldBall)) heldBall = null

        if (balls.length > 0) {
            frame = requestAnimationFrame(update)
        } else {
            frame = undefined
            lastTime = undefined
        }
    }

    function countBouncingBalls() {
        return balls.filter((ball) => !ball.isRain && ball.popAge === null).length
    }

    function addBall(x: number, y: number) {
        if (countBouncingBalls() >= BALL_LIMIT) {
            onLimit?.()
            return
        }

        const angle = randomDiagonal()
        balls.push({
            x,
            y,
            velocityX: Math.cos(angle) * BALL_SPEED,
            velocityY: Math.sin(angle) * BALL_SPEED,
            angle,
            age: 0,
            kind: null,
            isRain: false,
            isHeld: false,
            popAge: null,
        })
        start()
    }

    /** Things falling from the top of the screen, bouncing on the card on the way down */
    function rain(kind: BallKind, count: number) {
        const width = canvas.clientWidth
        for (let index = 0; index < count; index++) {
            balls.push({
                x: ballSize / 2 + Math.random() * (width - ballSize),
                // Staggered above the screen, so they don't all land at once
                y: -ballSize - Math.random() * canvas.clientHeight * 1.2,
                velocityX: (Math.random() - 0.5) * 160,
                velocityY: Math.random() * 120,
                angle: Math.random() * Math.PI * 2,
                age: SPAWN_DURATION,
                kind,
                isRain: true,
                isHeld: false,
                popAge: null,
            })
        }
        start()
    }

    /** Every ball shrinks away */
    function popAll() {
        balls.forEach((ball) => {
            if (ball.popAge === null) ball.popAge = 0
            ball.isHeld = false
        })
        heldBall = null
        start()
    }

    function findBallAt(x: number, y: number) {
        const reach = getBallRadius() * 1.2
        // The last ball drawn is the one on top
        return [...balls].reverse().find(
            (candidate) => candidate.popAge === null && Math.hypot(candidate.x - x, candidate.y - y) < reach
        )
    }

    /** Picks up the ball under the pointer, if any. Returns whether one was picked up. */
    function grab(x: number, y: number) {
        const ball = findBallAt(x, y)
        if (!ball) return false

        heldBall = ball
        ball.isHeld = true
        ball.isRain = false
        ball.x = x
        ball.y = y
        pointerSamples = [{ x, y, time: performance.now() }]
        start()
        return true
    }

    function drag(x: number, y: number) {
        if (!heldBall) return
        heldBall.x = x
        heldBall.y = y
        const now = performance.now()
        pointerSamples.push({ x, y, time: now })
        pointerSamples = pointerSamples.filter((sample) => now - sample.time <= THROW_SAMPLE_WINDOW)
    }

    /** Lets go of the ball, throwing it with the speed the pointer had */
    function release() {
        const ball = heldBall
        if (!ball) return
        heldBall = null
        ball.isHeld = false

        const now = performance.now()
        const recent = pointerSamples.filter((sample) => now - sample.time <= THROW_SAMPLE_WINDOW)
        const first = recent[0]
        const last = recent[recent.length - 1]
        const elapsed = first && last ? (last.time - first.time) / 1000 : 0
        let velocityX = elapsed > 0.01 ? (last.x - first.x) / elapsed : 0
        let velocityY = elapsed > 0.01 ? (last.y - first.y) / elapsed : 0
        const speed = Math.hypot(velocityX, velocityY)
        if (speed > MAX_THROW_SPEED) {
            velocityX *= MAX_THROW_SPEED / speed
            velocityY *= MAX_THROW_SPEED / speed
        }
        ball.velocityX = velocityX
        ball.velocityY = velocityY
        pointerSamples = []
        start()
    }

    function setGravity(nextGravity: Gravity) {
        gravity = nextGravity
        start()
    }

    function removeAllBalls() {
        balls.length = 0
        heldBall = null
    }

    function destroy() {
        if (frame !== undefined) cancelAnimationFrame(frame)
        frame = undefined
        removeAllBalls()
    }

    resize()

    return {
        addBall,
        rain,
        popAll,
        grab,
        drag,
        release,
        setGravity,
        getGravity: () => gravity,
        isBallAt: (x: number, y: number) => findBallAt(x, y) !== undefined,
        countBalls: countBouncingBalls,
        removeAllBalls,
        resize,
        destroy,
    }
}

export type BallSimulation = ReturnType<typeof createBallSimulation>
