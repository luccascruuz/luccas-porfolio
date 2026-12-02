/**
 * The avatar as a tiny 3D pixel-art scene: the character stands inside a window with a room behind
 * him, and leans out toward the viewer while he talks.
 *
 * Everything is ray cast at low resolution, one cell at a time, and scaled up with
 * `image-rendering: pixelated`. That keeps the perspective walls and the leaning character made of
 * blocks, like the rest of the pixel art, where CSS 3D would blur every diagonal edge.
 *
 * The room follows the visitor's clock: warm by day, orange at sunset, and dark at night, with a
 * lamp on and the character lit blue by a screen.
 *
 * Units: one unit is one pixel of the 22×22 art. x grows right, y grows down, z grows toward the
 * viewer. The window is the z = 0 plane and the room goes back to z = -ROOM_DEPTH.
 */

import { ART_GRID, DEFAULT_LOOK, loadPixelArt, lookPixel, type Color, type Look } from "./pixelArt"

type Surface = "back" | "top" | "bottom" | "side"

const GRID = ART_GRID
/** Render cells per art pixel: 3 gives the perspective enough resolution while staying blocky */
const CELLS_PER_UNIT = 3
/** Room around the window, so the character can lean out past the frame */
const MARGIN = 4
const VIEW_SIZE = GRID + MARGIN * 2
const SCENE_RESOLUTION = VIEW_SIZE * CELLS_PER_UNIT

const CENTER = GRID / 2
/** The frame is one art pixel wide; the opening inside it shows the room */
const OPENING_MIN = 1
const OPENING_MAX = GRID - 1
const ROOM_DEPTH = 12
const CAMERA_DISTANCE = 40
/** How far the viewpoint moves when the pointer is far away, so the room's walls show from the side */
const MAX_LOOK_OFFSET = 7

/** The character turns around the window sill like a hinge */
const SILL_Y = 21
/** At rest he stands a few pixels back from the glass, inside the room */
const REST_POSE = { tilt: 0, sillZ: -4 }
/** Talking, he leans over the sill toward the viewer: a moderate tilt keeps the face from flattening */
const TALKING_POSE = { tilt: (25 * Math.PI) / 180, sillZ: 1 }

const FRAME_OUTLINE: Color = [0x00, 0x00, 0x00]
const FRAME_FACE: Color = [0xf0, 0xf0, 0xf0]
const FRAME_SHADOW: Color = [0x80, 0x80, 0x80]
const FRAME_LIGHT: Color = [0xff, 0xff, 0xff]

/** Base gray of each surface where it meets the window; each depth band is darker */
const WALL_BASE = { top: 0x56, side: 0x60, bottom: 0x6c }
const WALL_BANDS = 4
const WALL_BAND_STEP = 6

export type RoomLight = "day" | "sunset" | "night"

/** The light of the room at a given hour */
export function lightAt(hour: number): RoomLight {
    if (hour >= 7 && hour < 17) return "day"
    if (hour >= 17 && hour < 19) return "sunset"
    return "night"
}

/** Each channel is multiplied by these; the walls and the character take the light differently */
const LIGHT_TINTS: Record<RoomLight, { room: Color; character: Color }> = {
    day: { room: [1.08, 1.02, 0.9], character: [1, 1, 1] },
    sunset: { room: [1.16, 0.9, 0.7], character: [1.06, 0.95, 0.86] },
    night: { room: [0.5, 0.56, 0.82], character: [0.78, 0.9, 1.18] },
}

/** The lamp on the back wall at night, in art pixels, and the rings of light around it */
const LAMP = { x: 18, y: 2, size: 2 }
const LAMP_COLOR: Color = [0xff, 0xd8, 0x70]
const LAMP_GLOW: Color = [0xff, 0xb8, 0x50]
const LAMP_RINGS = [2.5, 4.5, 7]
const LAMP_RING_STRENGTH = [0.45, 0.28, 0.14]

function tint(color: Color, factor: Color): Color {
    return [
        Math.min(255, Math.round(color[0] * factor[0])),
        Math.min(255, Math.round(color[1] * factor[1])),
        Math.min(255, Math.round(color[2] * factor[2])),
    ]
}

/** The back wall at night: the lamp itself, and banded rings of warm light around it */
function lampLight(color: Color, x: number, y: number): Color {
    const column = Math.floor(x)
    const row = Math.floor(y)
    if (column >= LAMP.x && column < LAMP.x + LAMP.size && row >= LAMP.y && row < LAMP.y + LAMP.size) return LAMP_COLOR

    const distance = Math.hypot(column + 0.5 - (LAMP.x + LAMP.size / 2), row + 0.5 - (LAMP.y + LAMP.size / 2))
    const ring = LAMP_RINGS.findIndex((radius) => distance < radius)
    if (ring === -1) return color
    const strength = LAMP_RING_STRENGTH[ring]
    return [
        Math.round(color[0] + (LAMP_GLOW[0] - color[0]) * strength),
        Math.round(color[1] + (LAMP_GLOW[1] - color[1]) * strength),
        Math.round(color[2] + (LAMP_GLOW[2] - color[2]) * strength),
    ]
}

/** Spring presets, as Apple-style duration and bounce */
const LEAN_SPRING = springFrom(0.5, 0.25)
const LOOK_SPRING = springFrom(0.6, 0)

function springFrom(duration: number, bounce: number) {
    return {
        stiffness: ((2 * Math.PI) / duration) ** 2,
        damping: (4 * Math.PI * (1 - bounce)) / duration,
    }
}

class Spring {
    value: number
    target: number
    velocity = 0

    constructor(value: number, private config: { stiffness: number; damping: number }) {
        this.value = value
        this.target = value
    }

    /** Semi-implicit Euler in small fixed steps, stable at any frame rate */
    step(deltaTime: number) {
        const subSteps = Math.ceil(deltaTime / (1 / 240))
        const step = deltaTime / subSteps
        for (let index = 0; index < subSteps; index++) {
            const force = -this.config.stiffness * (this.value - this.target) - this.config.damping * this.velocity
            this.velocity += force * step
            this.value += this.velocity * step
        }
    }

    snap() {
        this.value = this.target
        this.velocity = 0
    }

    get isSettled() {
        return Math.abs(this.velocity) < 0.001 && Math.abs(this.value - this.target) < 0.001
    }
}

/** Background pixels are mid grays; the character only uses pure black and white grays */
function isBackground([red, green, blue]: Color) {
    return red === green && green === blue && red >= 0x30 && red <= 0x80
}

/** The far wall: a vignette in the same grays as the art's background, quantized into bands */
function backWallColor(x: number, y: number): Color {
    const distanceX = Math.floor(x) + 0.5 - CENTER
    const distanceY = Math.floor(y) + 0.5 - CENTER
    const value = Math.round((0x66 - 0.2 * (distanceX ** 2 + distanceY ** 2)) / 4) * 4
    return [value, value, value]
}

function wallColor(base: number, depth: number): Color {
    const band = Math.min(WALL_BANDS - 1, Math.floor((depth / ROOM_DEPTH) * WALL_BANDS))
    const value = base - band * WALL_BAND_STEP
    return [value, value, value]
}

/** The frame drawn like the site's buttons: black outline, light face, and a sunken inner edge */
function frameColor(x: number, y: number): Color {
    const fromLeft = x
    const fromRight = GRID - x
    const fromTop = y
    const fromBottom = GRID - y
    const fromOuterEdge = Math.min(fromLeft, fromRight, fromTop, fromBottom)
    const cell = Math.floor(fromOuterEdge * CELLS_PER_UNIT)

    if (cell === 0) return FRAME_OUTLINE
    if (cell === 1) return FRAME_FACE
    // The inner edge is in shadow on the top and left, lit on the bottom and right: the opening is sunken
    return fromTop === fromOuterEdge || fromLeft === fromOuterEdge ? FRAME_SHADOW : FRAME_LIGHT
}

export type AvatarScene = ReturnType<typeof createAvatarScene>

export function createAvatarScene(canvas: HTMLCanvasElement, artSource: string, options: { reducedMotion: boolean }) {
    const context = canvas.getContext("2d")!
    canvas.width = canvas.height = SCENE_RESOLUTION
    const image = context.createImageData(SCENE_RESOLUTION, SCENE_RESOLUTION)

    let art: Color[][] | null = null
    /** The art with the background cleared, so the room shows through */
    let isCharacter: boolean[][] = []
    let look: Look = DEFAULT_LOOK
    let light: RoomLight = "day"

    const lean = new Spring(0, LEAN_SPRING)
    const lookX = new Spring(0, LOOK_SPRING)
    const lookY = new Spring(0, LOOK_SPRING)
    const springs = [lean, lookX, lookY]

    let frame: number | undefined
    let lastTime: number | undefined
    let isDestroyed = false

    /** The art dressed as `look` says, lit by the room */
    function characterPixel(column: number, row: number): Color | null {
        if (!art) return null
        const color = lookPixel(art, column, row, look)
        // The cap sits on top of the head, where the art is background
        if (!isCharacter[row][column] && color === art[row][column]) return null
        return tint(color, LIGHT_TINTS[light].character)
    }

    function render() {
        const pixels = image.data
        const progress = lean.value
        const tilt = REST_POSE.tilt + (TALKING_POSE.tilt - REST_POSE.tilt) * progress
        const sillZ = REST_POSE.sillZ + (TALKING_POSE.sillZ - REST_POSE.sillZ) * progress
        const sin = Math.sin(tilt)
        const cos = Math.cos(tilt)

        const cameraX = CENTER + lookX.value * MAX_LOOK_OFFSET
        const cameraY = CENTER + lookY.value * MAX_LOOK_OFFSET
        const cameraZ = CAMERA_DISTANCE

        for (let row = 0; row < SCENE_RESOLUTION; row++) {
            for (let column = 0; column < SCENE_RESOLUTION; column++) {
                // The point on the window plane (z = 0) seen through this cell
                const screenX = (column + 0.5) / CELLS_PER_UNIT - MARGIN
                const screenY = (row + 0.5) / CELLS_PER_UNIT - MARGIN
                const rayX = screenX - cameraX
                const rayY = screenY - cameraY
                const rayZ = -cameraZ

                const isInsideWindow = screenX >= 0 && screenX < GRID && screenY >= 0 && screenY < GRID
                const isInOpening =
                    screenX >= OPENING_MIN && screenX < OPENING_MAX && screenY >= OPENING_MIN && screenY < OPENING_MAX

                // The character: a plane hinged on the sill, tilted toward the viewer by `tilt`
                let characterColor: Color | null = null
                let characterT = Infinity
                const denominator = -rayY * sin - rayZ * cos
                if (art && Math.abs(denominator) > 1e-6) {
                    const t = ((cameraZ - sillZ) * cos - (SILL_Y - cameraY) * sin) / denominator
                    if (t > 0) {
                        const height = (SILL_Y - cameraY - t * rayY) / cos
                        const artX = cameraX + t * rayX
                        const artY = SILL_Y - height
                        // In front of the window, what is below the sill stays behind it
                        const isBelowSill = artY >= SILL_Y && t < 1
                        if (artX >= 0 && artX < GRID && artY >= 0 && artY < GRID && !isBelowSill) {
                            characterColor = characterPixel(Math.floor(artX), Math.floor(artY))
                            characterT = t
                        }
                    }
                }

                let color: Color | null = null

                if (characterColor && characterT < 1) {
                    // Leaning out, in front of the window
                    color = characterColor
                } else if (isInsideWindow && !isInOpening) {
                    color = frameColor(screenX, screenY)
                } else if (isInOpening) {
                    // Inside the room: the first surface the ray reaches past the window
                    let wallT = (cameraZ + ROOM_DEPTH) / cameraZ
                    let surface: Surface = "back"
                    const candidates: [number, Surface][] = [
                        [rayX < 0 ? (OPENING_MIN - cameraX) / rayX : (OPENING_MAX - cameraX) / rayX, "side"],
                        [rayY < 0 ? (OPENING_MIN - cameraY) / rayY : Infinity, "top"],
                        [rayY > 0 ? (OPENING_MAX - cameraY) / rayY : Infinity, "bottom"],
                    ]
                    for (const [t, name] of candidates) {
                        if (t > 1 && t < wallT) {
                            wallT = t
                            surface = name
                        }
                    }

                    if (characterColor && characterT < wallT) {
                        color = characterColor
                    } else {
                        const depth = cameraZ * (wallT - 1)
                        const wallX = cameraX + wallT * rayX
                        const wallY = cameraY + wallT * rayY
                        color = tint(
                            surface === "back" ? backWallColor(wallX, wallY) : wallColor(WALL_BASE[surface], depth),
                            LIGHT_TINTS[light].room
                        )
                        if (surface === "back" && light === "night") color = lampLight(color, wallX, wallY)
                    }
                }

                const index = (row * SCENE_RESOLUTION + column) * 4
                if (color) {
                    pixels[index] = color[0]
                    pixels[index + 1] = color[1]
                    pixels[index + 2] = color[2]
                    pixels[index + 3] = 255
                } else {
                    pixels[index + 3] = 0
                }
            }
        }

        context.putImageData(image, 0, 0)
    }

    function tick(time: number) {
        const deltaTime = Math.min((time - (lastTime ?? time)) / 1000, 1 / 30)
        lastTime = time
        springs.forEach((spring) => spring.step(deltaTime))
        render()

        if (springs.every((spring) => spring.isSettled)) {
            springs.forEach((spring) => spring.snap())
            render()
            frame = undefined
            lastTime = undefined
        } else {
            frame = requestAnimationFrame(tick)
        }
    }

    /** Draws once now, and keeps animating while any spring is moving */
    function invalidate() {
        if (isDestroyed) return
        if (options.reducedMotion) springs.forEach((spring) => spring.snap())

        if (frame !== undefined) return
        if (springs.every((spring) => spring.isSettled)) {
            render()
        } else {
            frame = requestAnimationFrame(tick)
        }
    }

    loadPixelArt(artSource)
        .then((loadedArt) => {
            art = loadedArt
            isCharacter = loadedArt.map((row) => row.map((color) => !isBackground(color)))
            invalidate()
        })
        .catch(() => {})
    invalidate()

    return {
        /** Eyes, sunglasses and accessories */
        setLook(nextLook: Look) {
            look = nextLook
            invalidate()
        },
        setLight(nextLight: RoomLight) {
            light = nextLight
            invalidate()
        },
        /** Leans out of the window while talking, back inside when done */
        setTalking(isTalking: boolean) {
            // With reduced motion he stays inside: the speech bubble is enough
            lean.target = isTalking && !options.reducedMotion ? 1 : 0
            invalidate()
        },
        /** Moves the viewpoint, from -1 to 1 on each axis, to peek into the room from the side */
        lookFrom(x: number, y: number) {
            if (options.reducedMotion) return
            lookX.target = x
            lookY.target = y
            invalidate()
        },
        destroy() {
            isDestroyed = true
            if (frame !== undefined) cancelAnimationFrame(frame)
        },
    }
}
