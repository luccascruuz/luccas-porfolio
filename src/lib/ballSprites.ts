export const BALL_SPRITE_SIZE = 24

type Color = readonly [number, number, number]

const BALL_COLORS = {
    outline: [17, 17, 17],
    white: [255, 255, 255],
    shadow: [200, 200, 200],
    patch: [17, 17, 17],
    seam: [150, 150, 150],
    leather: [139, 69, 19],
    leatherLight: [176, 98, 44],
    leatherDark: [98, 45, 12],
    leatherOutline: [52, 24, 6],
} satisfies Record<string, Color>

/**
 * Returns the color of one sprite pixel, or null when it is transparent.
 * (x, y) is the pixel relative to the sprite center; (u, v) is the same point rotated with the ball.
 */
export type BallPixel = (x: number, y: number, u: number, v: number) => Color | null

function isInsideRegularPolygon(x: number, y: number, centerX: number, centerY: number, radius: number, sides: number, rotation: number) {
    const sector = (Math.PI * 2) / sides
    const angle = Math.atan2(y - centerY, x - centerX) - rotation
    const angleInSector = ((angle % sector) + sector) % sector - sector / 2
    return Math.hypot(x - centerX, y - centerY) * Math.cos(angleInSector) <= radius * Math.cos(Math.PI / sides)
}

function distanceToSegment(x: number, y: number, startX: number, startY: number, endX: number, endY: number) {
    const lengthSquared = (endX - startX) ** 2 + (endY - startY) ** 2
    const progress = Math.max(0, Math.min(1, ((x - startX) * (endX - startX) + (y - startY) * (endY - startY)) / lengthSquared))
    return Math.hypot(x - (startX + progress * (endX - startX)), y - (startY + progress * (endY - startY)))
}

export const getSoccerBallPixel: BallPixel = (x, y, u, v) => {
    const radius = BALL_SPRITE_SIZE / 2 - 0.5
    const distance = Math.hypot(x, y)

    if (distance > radius) return null
    if (distance > radius - 1.2) return BALL_COLORS.outline

    const patchRadius = radius * 0.3
    if (isInsideRegularPolygon(u, v, 0, 0, patchRadius, 5, -Math.PI / 2)) return BALL_COLORS.patch
    for (let patch = 0; patch < 5; patch++) {
        const angle = Math.PI / 2 + (patch * Math.PI * 2) / 5
        const patchX = Math.cos(angle) * radius * 0.88
        const patchY = Math.sin(angle) * radius * 0.88
        if (isInsideRegularPolygon(u, v, patchX, patchY, patchRadius, 5, angle)) return BALL_COLORS.patch

        const cornerAngle = -Math.PI / 2 + (patch * Math.PI * 2) / 5
        const cornerX = Math.cos(cornerAngle) * patchRadius
        const cornerY = Math.sin(cornerAngle) * patchRadius
        const seamEndX = Math.cos(cornerAngle) * radius * 0.62
        const seamEndY = Math.sin(cornerAngle) * radius * 0.62
        if (distanceToSegment(u, v, cornerX, cornerY, seamEndX, seamEndY) < 0.5) return BALL_COLORS.seam
    }

    if (Math.hypot(x + radius * 0.3, y + radius * 0.3) > radius * 1.05) return BALL_COLORS.shadow
    return BALL_COLORS.white
}

export const getAmericanFootballPixel: BallPixel = (x, y, u, v) => {
    const radiusX = BALL_SPRITE_SIZE / 2 - 0.5
    const radiusY = radiusX * 0.6
    const ellipse = (u / radiusX) ** 2 + (v / radiusY) ** 2

    if (ellipse > 1) return null
    if (ellipse > ((radiusY - 1.2) / radiusY) ** 2) return BALL_COLORS.leatherOutline

    const tipDistance = Math.abs(u) / radiusX
    if (tipDistance > 0.6 && tipDistance < 0.7) return BALL_COLORS.white

    if (Math.abs(u) < radiusX * 0.32 && Math.abs(v + 0.5) < 0.6) return BALL_COLORS.white
    for (const stitch of [-0.22, 0, 0.22]) {
        if (Math.abs(u - stitch * radiusX) < 0.6 && v > -2.5 && v < 1.5) return BALL_COLORS.white
    }

    const light = (x + y) / (radiusX * 2)
    if (light < -0.25) return BALL_COLORS.leatherLight
    if (light > 0.2) return BALL_COLORS.leatherDark
    return BALL_COLORS.leather
}

const COIN_COLORS = {
    outline: [92, 58, 8],
    rim: [214, 152, 28],
    face: [248, 200, 56],
    shine: [255, 236, 150],
    symbol: [176, 112, 16],
} satisfies Record<string, Color>

/** Pixels of the "$" on the coin, 5 wide and 9 tall, centered */
const DOLLAR = [
    "..#..",
    ".####",
    "#.#..",
    "#.#..",
    ".###.",
    "..#.#",
    "..#.#",
    "####.",
    "..#..",
]

/** A gold coin with a "$", for the "pix" easter egg. It rotates with the ball like the soccer ball. */
export const getCoinPixel: BallPixel = (x, y, u, v) => {
    const radius = BALL_SPRITE_SIZE / 2 - 1.5
    const distance = Math.hypot(x, y)

    if (distance > radius) return null
    if (distance > radius - 1.2) return COIN_COLORS.outline
    if (distance > radius - 3) return COIN_COLORS.rim

    const symbolColumn = Math.floor(u / 1.4 + 2.5)
    const symbolRow = Math.floor(v / 1.4 + 4.5)
    if (DOLLAR[symbolRow]?.[symbolColumn] === "#") return COIN_COLORS.symbol

    if (Math.hypot(x + radius * 0.35, y + radius * 0.35) < radius * 0.32) return COIN_COLORS.shine
    return COIN_COLORS.face
}
