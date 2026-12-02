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
const SPAWN_DURATION = 0.15
const SPAWN_SCALE = 0.6
const POP_DURATION = 0.2
const SPRITE_ANGLES = 64
const SPRITE_ANGLE_STEP = (Math.PI * 2) / SPRITE_ANGLES

const GRAVITY = 1400
const RESTITUTION = 0.78
const AIR_DRAG = 0.35
const SPEED_RECOVERY = 1.2
const MAX_THROW_SPEED = 1800
const THROW_SAMPLE_WINDOW = 90
const IMPACT_SPEED = 480

export type BallKind = "soccer" | "football" | "coin"

const SPRITE_PIXELS: Record<BallKind, BallPixel> = {
    soccer: getSoccerBallPixel,
    football: getAmericanFootballPixel,
    coin: getCoinPixel,
}

const spriteSheets = new Map<BallKind, HTMLCanvasElement>()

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

export type Gravity = -1 | 0 | 1

type Ball = {
    x: number
    y: number
    velocityX: number
    velocityY: number
    angle: number
    age: number
    kind: BallKind | null
    isRain: boolean
    isHeld: boolean
    popAge: number | null
}

type PointerSample = { x: number; y: number; time: number }

function easeOut(progress: number) {
    return 1 - (1 - progress) ** 4
}

function randomDiagonal() {
    return Math.PI / 6 + Math.random() * (Math.PI / 6) + Math.floor(Math.random() * 4) * (Math.PI / 2)
}

type BallSimulationOptions = {
    getLanguage: () => Language
    getObstacles: () => Obstacle[]
    onImpact?: (id: string, speed: number) => void
    onLimit?: () => void
}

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
        if (kind !== "football") {
            ball.angle += (ball.velocityX / getBallRadius()) * 0.5 * deltaTime
            return
        }

        const targetAngle = Math.atan2(ball.velocityY, ball.velocityX)
        const difference = Math.atan2(Math.sin(targetAngle - ball.angle), Math.cos(targetAngle - ball.angle))
        ball.angle += difference * Math.min(1, deltaTime * 8)
    }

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

    function rain(kind: BallKind, count: number) {
        const width = canvas.clientWidth
        for (let index = 0; index < count; index++) {
            balls.push({
                x: ballSize / 2 + Math.random() * (width - ballSize),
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
        return [...balls].reverse().find(
            (candidate) => candidate.popAge === null && Math.hypot(candidate.x - x, candidate.y - y) < reach
        )
    }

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
