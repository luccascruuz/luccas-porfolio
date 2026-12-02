# Luccas Ribeiro Cruz — Portfolio

🇺🇸 **English** · 🇧🇷 [Português](README.pt-BR.md)

**🔗 Live: [luccas-porfolio.vercel.app](https://luccas-porfolio.vercel.app/)**

A minimalist, retro-styled portfolio with a pixel art version of me, built with React and TypeScript on top of Vite. No UI or animation libraries: every animation is plain CSS or the Web Animations API.

![Portfolio home page](docs/home.png)

## Features

- **Bilingual (English / Portuguese):** click the flag to switch languages. The page slides out and back in like an elevator. The first visit uses the browser's language, and your choice is remembered.
- **Experiences and Projects windows:** an outline zooms out of the clicked button into a window, like on old operating systems, and shrinks back into the button when it closes. Drag a window by its title to move it; double-click the title to center it again.
- **Pixel terminal:** the pixel `>_` button on the top right corner of the card opens a green-phosphor terminal that floats over the page, so you can watch the commands work. Type `help` (or click a command in the list), with Tab completion and history on ↑ ↓.
- **A room that follows your clock:** the room behind the pixel art is warm during the day, orange at sunset and dark at night, with a lamp on and the face lit blue by a screen.
- **Accessible motion:** for people who enable *reduced motion* on their system, everything that moves is turned off and only short fades remain. The windows close with Esc, a click outside or the ✖ button.
- **Responsive:** works on desktop, tablet and phone.

![Projects window](docs/projects.png)

## Easter eggs

The page hides a few surprises. Try finding them on the [live site](https://luccas-porfolio.vercel.app/) before opening the spoiler.

<details>
<summary>🥚 Spoiler</summary>

<br>

- 🐴 The flag does a few little horse hops when the page opens and waves when you hover over it.
- 👀 The pixel art's eyes follow your mouse, moving pixel by pixel inside the sunglasses.
- 😉 Every few seconds it blinks.
- 🪟 The pixel art lives inside a window with a room behind it, drawn as 3D pixel art. Move the mouse around and you peek into the room from another angle.
- 💬 Click the pixel art and it leans out of the window toward you to say something, with a new message on each click.
- ⚽ Click anywhere on the page to add a ball that bounces off the screen edges, the card and the flag. It's a soccer ball in Portuguese and an American football in English.
- 🤾 Grab a ball and throw it: a hard hit makes the card swing. Hit the card 5 times and the pixel art does kick-ups (a touchdown in English).
- 😱 Try adding more than 50 balls: it gets scared of the window breaking and every ball pops.
- 🛗 Switch the language 5 times in a row and the elevator breaks down halfway, with an "out of order" sign.
- 🤨 Hover over the pixel art for 10 seconds and it takes off the sunglasses to see who's staring.
- 😴 Leave the page alone for 30 seconds and it falls asleep, with z's floating out of the window.
- 🙃 Konami code (↑ ↑ ↓ ↓ ← → ← → B A): gravity flips and the balls fall up. Type it again to bring it back.
- ⌨️ Type on the page: `hire` (or `contrata`) puts on a tie, `ufs` a graduation cap, `pix` makes coins rain, `night` (or `noite`) turns the lights on and off, and `sudo`… try it.
- 🤖 In the terminal, `ls` shows an `ia/` folder. `cd ia` connects you to LUC.IA, the AI Luccas forgot running there. Answer her yes/no questions: some paths end well, others end with her taking over the site, glitching everything and leaving a bare 404 for 3 seconds before the page comes back.
- 🔤 Triple-click my name and the letters fall to the floor, then climb back up.
- 👀 Switch to another tab: the title calls you back and the favicon takes off its sunglasses and blinks.
- 🧑‍💻 Open the DevTools console and the pixel art is drawn there, pixel by pixel. Type `luccas.help()` for a list of commands.
- 📜 View the page source, or open [`/humans.txt`](https://luccas-porfolio.vercel.app/humans.txt) and [`/robots.txt`](https://luccas-porfolio.vercel.app/robots.txt), for a few hidden notes.

![Speech bubble easter egg](docs/easter-egg.png)

</details>

## Tech stack

| | |
|---|---|
| **UI** | React 19 with TypeScript, components and hooks, plus a small translation system written from scratch (Context API) |
| **Styles** | CSS3: Grid, Flexbox, keyframe animations, `prefers-reduced-motion` |
| **Animations** | Web Animations API and Canvas 2D, with the native `<dialog>` element |
| **Build** | [Vite](https://vite.dev/) |
| **Deploy** | [Vercel](https://vercel.com/) |

## Running locally

Requires Node.js 20.19 or newer.

```bash
git clone https://github.com/luccascruuz/luccas-porfolio.git
cd luccas-porfolio
npm install
npm run dev
```

Then open the address Vite prints (usually [http://localhost:5173](http://localhost:5173)).

| Script | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type checks and builds the site into `dist/` |
| `npm run preview` | Serves the `dist/` build locally |
| `npm run typecheck` | Type checks only |

## Project structure

```
├── index.html                # HTML shell; the script there starts the entrance animation before React loads
├── public/                   # Favicon, humans.txt and robots.txt
├── docs/                     # Screenshots used in this README
└── src/
    ├── main.tsx              # Entry point
    ├── App.tsx               # Page layout, language switch, entrance animations and easter egg wiring
    ├── components/           # Avatar, windows (ZoomDialog), terminal, balls canvas, swinging text...
    ├── data/                 # Content: profile, experiences, projects, the avatar's messages, easter egg and terminal texts, LUC.IA's conversation
    ├── i18n/                 # Language context, provider and interface translations
    ├── lib/                  # Framework-free logic: 3D avatar scene and pixel art, ball physics and sprites, window zoom, swing, the commands shared by the terminal and the console, console greeting, secret codes, tab title
    ├── styles/style.css      # Styles and animations
    └── assets/               # Pixel art and flags
```

### Editing the content

Experiences, projects, the avatar's messages and the easter egg texts live in `src/data/`. Any text that changes with the language takes both versions, and plain strings stay the same in both:

```ts
{
    title: "Dashboard Lagarto Covid",
    description: {
        en: "A dashboard of...",
        pt: "Painel com...",
    },
}
```

Interface labels (buttons, titles, accessibility labels) live in `src/i18n/translations.ts`. TypeScript complains if a key is missing in either language.

The terminal and console commands are listed once in `src/lib/commands.ts`: a command added there shows up in both, and in their help. LUC.IA's conversation lives in `src/data/aiChat.ts`, where each question points to the next step for "yes" and for "no", and each ending either closes the chat or takes the site over.

## Contact

- 💼 [LinkedIn](https://www.linkedin.com/in/luccas-ribeiro-cruz/)
- 🐙 [GitHub](https://github.com/luccascruuz)
