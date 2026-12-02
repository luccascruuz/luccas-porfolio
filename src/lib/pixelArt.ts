/**
 * The 22×22 pixel art of the avatar, and everything that can be drawn over it: eyes that move
 * inside the sunglasses, the face without the sunglasses, a tie and a graduation cap.
 * Shared by the 3D scene of the avatar and by the favicon.
 */

export type Color = readonly [number, number, number]
type Point = { x: number; y: number }

export const ART_GRID = 22

/** What the character looks like right now */
export type Look = {
    /** Pixel each eye looks at, one per lens */
    eyes: Point[]
    eyesClosed: boolean
    glassesOff: boolean
    tie: boolean
    cap: boolean
}

export const DEFAULT_LOOK: Look = {
    eyes: [
        { x: 8, y: 9 },
        { x: 15, y: 9 },
    ],
    eyesClosed: false,
    glassesOff: false,
    tie: false,
    cap: false,
}

/** Lens areas painted over the art, so the eyes can move inside the sunglasses */
const LENSES = [
    { x: 5, y: 9, width: 5, height: 3 },
    { x: 12, y: 9, width: 5, height: 3 },
]
const LENS_COLOR: Color = [0x27, 0x24, 0x10]
const LENS_GLINT: Color = [0xff, 0xff, 0xff]

/** The top bar of the sunglasses, where the eyebrows are without them */
const GLASSES_BAR = { row: 8, from: 4, to: 17 }
const EYEBROWS = [
    { from: 5, to: 8 },
    { from: 13, to: 16 },
]
/** Pixels of the art that hold the skin and the hair colors */
const SKIN_SAMPLE = { x: 8, y: 12 }
const HAIR_SAMPLE = { x: 6, y: 5 }
const EYE_ROW = 10
const EYE_WHITE: Color = [0xf4, 0xf0, 0xe8]
const PUPIL: Color = [0x1a, 0x10, 0x08]
const EYELID: Color = [0x5a, 0x30, 0x14]

const CAP: Color = [0x14, 0x14, 0x14]
const CAP_TOP: Color = [0x34, 0x34, 0x34]
const TASSEL: Color = [0xf2, 0xc2, 0x30]
const TIE: Color = [0xc4, 0x18, 0x2c]
const TIE_SHADOW: Color = [0x96, 0x10, 0x20]

function capPixel(column: number, row: number): Color | null {
    if ((column === 11 && row === 1) || (column === 17 && row >= 3 && row <= 5)) return TASSEL
    if (row === 1 && column >= 6 && column <= 15) return CAP_TOP
    if (row === 2 && column >= 3 && column <= 18) return CAP
    if (row === 3 && column >= 5 && column <= 16) return CAP
    return null
}

/** Below the white collar of the shirt */
function tiePixel(column: number, row: number): Color | null {
    if (column < 10 || column > 11 || row < 19) return null
    return row === 21 ? TIE_SHADOW : TIE
}

/** Color of one pixel of the art, dressed as `look` says */
export function lookPixel(art: Color[][], column: number, row: number, look: Look): Color {
    if (look.cap) {
        const color = capPixel(column, row)
        if (color) return color
    }
    if (look.tie) {
        const color = tiePixel(column, row)
        if (color) return color
    }

    const lensIndex = LENSES.findIndex((lens) =>
        column >= lens.x && column < lens.x + lens.width && row >= lens.y && row < lens.y + lens.height
    )

    if (look.glassesOff) {
        const skin = art[SKIN_SAMPLE.y][SKIN_SAMPLE.x]
        if (row === GLASSES_BAR.row && column >= GLASSES_BAR.from && column <= GLASSES_BAR.to) {
            const isEyebrow = EYEBROWS.some((eyebrow) => column >= eyebrow.from && column <= eyebrow.to)
            return isEyebrow ? art[HAIR_SAMPLE.y][HAIR_SAMPLE.x] : skin
        }
        if (lensIndex === -1) return art[row][column]

        // A white eye three pixels wide, with the pupil following the pointer inside it
        const lens = LENSES[lensIndex]
        const isEye = row === EYE_ROW && column > lens.x && column < lens.x + lens.width - 1
        if (!isEye) return skin
        if (look.eyesClosed) return EYELID
        const target = look.eyes[lensIndex]?.x ?? lens.x + 2
        const pupil = Math.max(lens.x + 1, Math.min(lens.x + lens.width - 2, target))
        return column === pupil ? PUPIL : EYE_WHITE
    }

    if (lensIndex !== -1) {
        const isEye = !look.eyesClosed && look.eyes.some((eye) => eye.x === column && eye.y === row)
        return isEye ? LENS_GLINT : LENS_COLOR
    }
    return art[row][column]
}

/** Reads the art into a 22×22 grid of colors, sampling the middle of each pixel */
export function loadPixelArt(source: string): Promise<Color[][]> {
    return new Promise((resolve, reject) => {
        const image = new Image()
        image.addEventListener("error", reject)
        image.addEventListener("load", () => {
            try {
                const reader = document.createElement("canvas")
                reader.width = image.naturalWidth
                reader.height = image.naturalHeight
                const context = reader.getContext("2d")
                if (!context) throw new Error("Canvas 2D is not available")
                context.drawImage(image, 0, 0)
                const data = context.getImageData(0, 0, reader.width, reader.height).data

                resolve(
                    Array.from({ length: ART_GRID }, (_, row) =>
                        Array.from({ length: ART_GRID }, (_, column) => {
                            const x = Math.floor(((column + 0.5) * reader.width) / ART_GRID)
                            const y = Math.floor(((row + 0.5) * reader.height) / ART_GRID)
                            const index = (y * reader.width + x) * 4
                            return [data[index], data[index + 1], data[index + 2]] as const
                        })
                    )
                )
            } catch (error) {
                reject(error)
            }
        })
        image.src = source
    })
}
