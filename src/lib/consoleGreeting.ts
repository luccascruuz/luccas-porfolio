import { loadPixelArt } from "./pixelArt"

/** Draws the pixel art in the DevTools console, one styled "%c" block per pixel */
export function printConsoleGreeting(imageSource: string, message: string) {
    loadPixelArt(imageSource)
        .then((art) => {
            const pixelArt = art.map((row) => "%c  ".repeat(row.length)).join("\n") + "\n"
            const styles = art.flat().map(([red, green, blue]) => `background: rgb(${red}, ${green}, ${blue}); line-height: 1`)
            console.log(pixelArt, ...styles)
        })
        // Reading the pixels can fail (e.g. a tainted canvas); the message is still printed
        .catch(() => {})
        .finally(() => console.log(`%c${message}`, "font: bold 14px monospace"))
}
