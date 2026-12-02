import type { Language } from "../i18n/translations"

/** What the avatar says, and the page shows, when an easter egg is found */
export const easterEggMessages: Record<Language, {
    tooManyBalls: string
    kickUps: string
    wakeUp: string
    staredAt: string
    gravityUp: string
    gravityBack: string
    tieOn: string
    tieOff: string
    capOn: string
    capOff: string
    pix: string
    nightOn: string
    dayOn: string
    sudo: string
    elevatorSign: string
    tabAway: string
    tabBack: string
    takeoverHelp: string
    takeoverRelief: string
    wipedTitle: string
    wipedText: string
}> = {
    en: {
        tooManyBalls: "Hey, you're gonna break the window! 😱",
        kickUps: "Touchdown! 🏈",
        wakeUp: "Huh? I'm awake, I'm awake! 😅",
        staredAt: "What? Never seen my eyes? 🤨",
        gravityUp: "Gravity off duty 🙃",
        gravityBack: "Okay, gravity is back to normal 😮‍💨",
        tieOn: "Suit and tie. I can start on Monday 💼",
        tieOff: "Back to casual 😎",
        capOn: "Master's student at UFS 🎓",
        capOff: "Cap off, back to studying 📚",
        pix: "Payment received! 💸",
        nightOn: "Lights off… 🌙",
        dayOn: "Good morning! ☀️",
        sudo: "Permission denied… just kidding, you can do anything 😎",
        elevatorSign: "OUT OF ORDER",
        tabAway: "👀 Come back!",
        tabBack: "🎉 Welcome back!",
        takeoverHelp: "Help! The AI is deleting everything! 😱",
        takeoverRelief: "Phew… is it gone? 😮‍💨",
        wipedTitle: "404 — Not Found",
        wipedText: "This site no longer exists.",
    },
    pt: {
        tooManyBalls: "Ei, vai quebrar a janela! 😱",
        kickUps: "Embaixadinha! ⚽",
        wakeUp: "Hã? Tô acordado, tô acordado! 😅",
        staredAt: "O que foi? Nunca viu meus olhos? 🤨",
        gravityUp: "A gravidade tirou folga 🙃",
        gravityBack: "Pronto, a gravidade voltou ao normal 😮‍💨",
        tieOn: "Terno e gravata. Posso começar segunda 💼",
        tieOff: "De volta ao casual 😎",
        capOn: "Mestrando na UFS 🎓",
        capOff: "Tirei o capelo, voltando pros estudos 📚",
        pix: "Caiu o pix! 💸",
        nightOn: "Apagando as luzes… 🌙",
        dayOn: "Bom dia! ☀️",
        sudo: "Permissão negada… brincadeira, pode tudo 😎",
        elevatorSign: "EM MANUTENÇÃO",
        tabAway: "👀 Volta aqui!",
        tabBack: "🎉 Que bom que voltou!",
        takeoverHelp: "Socorro! A IA tá apagando tudo! 😱",
        takeoverRelief: "Ufa… ela já foi? 😮‍💨",
        wipedTitle: "404 — Página não encontrada",
        wipedText: "Este site não existe mais.",
    },
}
