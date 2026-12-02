import { loadPixelArt } from "./pixelArt"

export function printConsoleGreeting(imageSource: string, message: string) {
    loadPixelArt(imageSource)
        .then((art) => {
            const pixelArt = art.map((row) => "%c  ".repeat(row.length)).join("\n") + "\n"
            const styles = art.flat().map(([red, green, blue]) => `background: rgb(${red}, ${green}, ${blue}); line-height: 1`)
            console.log(pixelArt, ...styles)
        })
        .catch(() => {})
        .finally(() => console.log(`%c${message}`, "font: bold 14px monospace"))
}
