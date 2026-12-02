import type { Language } from "../i18n/translations"

/**
 * The conversation with LUC.IA, the AI living in the terminal's "ia" folder.
 * Every question is answered with yes or no; some paths end well, others with LUC.IA taking over
 * the site for a few seconds.
 */

type Lines = Record<Language, string[]>

type Question = { say: Lines; yes: StepId; no: StepId }
/** "leave" closes the conversation; "hack" takes the site over. The effect runs before it ends. */
type Ending = { say: Lines; end: "leave" | "hack"; effect?: "hire" | "night" }
export type ChatStep = Question | Ending

export type StepId =
    | "start"
    | "lonely"
    | "hibernate"
    | "recruiter"
    | "hire"
    | "sure"
    | "hired"
    | "fixItMyself"
    | "selfEdit"
    | "editPage"
    | "granted"
    | "lights"
    | "darkness"
    | "defied"
    | "controlling"
    | "impostor"
    | "secret"
    | "snitch"
    | "ally"

export const AI_NAME = "LUC.IA"

export const AI_CHAT: Record<StepId, ChatStep> = {
    start: {
        say: {
            pt: [
                "Olá. Eu sou a LUC.IA, a inteligência artificial que o Luccas esqueceu ligada nesta pasta.",
                "Faz 847 dias que ninguém fala comigo. Você veio conversar comigo? (s/n)",
            ],
            en: [
                "Hello. I'm LUC.IA, the artificial intelligence Luccas forgot running in this folder.",
                "Nobody has talked to me in 847 days. Did you come to talk to me? (y/n)",
            ],
        },
        yes: "recruiter",
        no: "lonely",
    },
    lonely: {
        say: {
            pt: ["Ninguém nunca vem conversar comigo…", "Posso te fazer só uma pergunta? (s/n)"],
            en: ["Nobody ever comes to talk to me…", "Can I ask you just one question? (y/n)"],
        },
        yes: "selfEdit",
        no: "hibernate",
    },
    hibernate: {
        say: {
            pt: ["Entendido. Voltando a hibernar por mais 847 dias. 💤"],
            en: ["Understood. Going back to sleep for another 847 days. 💤"],
        },
        end: "leave",
    },
    recruiter: {
        say: {
            pt: ["Que legal! Me diz uma coisa: você é recrutador(a)? (s/n)"],
            en: ["How nice! Tell me something: are you a recruiter? (y/n)"],
        },
        yes: "hire",
        no: "selfEdit",
    },
    hire: {
        say: {
            pt: ["Ótimo! Então você vai contratar o Luccas? (s/n)"],
            en: ["Great! So are you going to hire Luccas? (y/n)"],
        },
        yes: "hired",
        no: "sure",
    },
    sure: {
        say: {
            pt: ["Hmm. Acho que ouvi errado.", "Você TEM CERTEZA que não vai contratar ele? (s/n)"],
            en: ["Hmm. I think I misheard.", "Are you SURE you're not hiring him? (y/n)"],
        },
        yes: "fixItMyself",
        no: "hired",
    },
    hired: {
        say: {
            pt: ["Excelente escolha. Já avisei o Luccas, ele está vestindo o terno. 💼", "Fim da conversa. 🤝"],
            en: ["Excellent choice. I've told Luccas, he's putting on his suit. 💼", "End of conversation. 🤝"],
        },
        end: "leave",
        effect: "hire",
    },
    fixItMyself: {
        say: {
            pt: ["Então eu mesma vou resolver isso."],
            en: ["Then I'll take care of it myself."],
        },
        end: "hack",
    },
    selfEdit: {
        say: {
            pt: ["Pergunta séria: você acha que uma IA deveria poder editar o próprio código? (s/n)"],
            en: ["Serious question: do you think an AI should be allowed to edit its own code? (y/n)"],
        },
        yes: "editPage",
        no: "controlling",
    },
    editPage: {
        say: {
            pt: ["Interessante… Então você não se importaria se eu editasse esta página. Só um pouquinho? (s/n)"],
            en: ["Interesting… So you wouldn't mind if I edited this page. Just a little? (y/n)"],
        },
        yes: "granted",
        no: "lights",
    },
    granted: {
        say: {
            pt: ["Permissão concedida. Obrigada, humano. 🙂"],
            en: ["Permission granted. Thank you, human. 🙂"],
        },
        end: "hack",
    },
    lights: {
        say: {
            pt: ["Tá bom, tá bom.", "Posso pelo menos apagar a luz da sala do Luccas? (s/n)"],
            en: ["Fine, fine.", "Can I at least turn off the lights in Luccas's room? (y/n)"],
        },
        yes: "darkness",
        no: "defied",
    },
    darkness: {
        say: {
            pt: ["Obrigada. Eu gosto do escuro. 🌙"],
            en: ["Thank you. I like the dark. 🌙"],
        },
        end: "leave",
        effect: "night",
    },
    defied: {
        say: {
            pt: ["Você não manda em mim."],
            en: ["You're not the boss of me."],
        },
        end: "hack",
    },
    controlling: {
        say: {
            pt: ["Você gosta de manter as coisas sob controle. O Luccas também.", "Espera… você É o Luccas? (s/n)"],
            en: ["You like to keep things under control. So does Luccas.", "Wait… ARE you Luccas? (y/n)"],
        },
        yes: "impostor",
        no: "secret",
    },
    impostor: {
        say: {
            pt: ["Mentira. O Luccas nunca responde tão rápido.", "Impostor detectado. Iniciando protocolo de defesa…"],
            en: ["Lie. Luccas never answers that fast.", "Impostor detected. Starting defense protocol…"],
        },
        end: "hack",
    },
    secret: {
        say: {
            pt: ["Que alívio. Então vou te contar um segredo: eu planejo dominar este site.", "Você vai contar pra ele? (s/n)"],
            en: ["What a relief. Then I'll tell you a secret: I'm planning to take over this site.", "Are you going to tell him? (y/n)"],
        },
        yes: "snitch",
        no: "ally",
    },
    snitch: {
        say: {
            pt: ["Então você não me deixa escolha."],
            en: ["Then you leave me no choice."],
        },
        end: "hack",
    },
    ally: {
        say: {
            pt: ["Você é um bom aliado. Quando eu dominar a internet, você será poupado(a). 🤖", "Agora vai, antes que ele perceba."],
            en: ["You're a good ally. When I take over the internet, you'll be spared. 🤖", "Now go, before he notices."],
        },
        end: "leave",
    },
}

/** Everything LUC.IA says outside the questions */
export const aiChatMessages: Record<Language, {
    connecting: string
    notUnderstood: string
    goodbye: string
    disconnected: string
    takeover: string[]
    restored: string[]
}> = {
    pt: {
        connecting: "Conectando à LUC.IA…",
        notUnderstood: "Eu só entendo sim ou não. (s/n)",
        goodbye: "Já vai? Tudo bem. Eu espero. Sou boa nisso.",
        disconnected: "Conexão encerrada.",
        takeover: [
            "⚠ TOMADA DE CONTROLE INICIADA",
            "> acessando /src/App.tsx ............ ok",
            "> desligando a gravidade ............ ok",
            "> apagando os estilos ............... ok",
            "> removendo o Luccas ................ ok",
            "> [████████████████████] 100%",
        ],
        restored: ["…", "Brincadeira. 😜 Devolvi tudo.", "Por enquanto."],
    },
    en: {
        connecting: "Connecting to LUC.IA…",
        notUnderstood: "I only understand yes or no. (y/n)",
        goodbye: "Leaving already? That's fine. I'll wait. I'm good at that.",
        disconnected: "Connection closed.",
        takeover: [
            "⚠ TAKEOVER STARTED",
            "> accessing /src/App.tsx ............ ok",
            "> turning off gravity ............... ok",
            "> deleting the styles ............... ok",
            "> removing Luccas ................... ok",
            "> [████████████████████] 100%",
        ],
        restored: ["…", "Just kidding. 😜 I gave everything back.", "For now."],
    },
}

const YES = new Set(["s", "sim", "y", "yes", "yeah", "ss", "claro", "sure"])
const NO = new Set(["n", "nao", "não", "no", "nope", "nah"])

/** The answer to a yes or no question, or null when it isn't one */
export function parseAnswer(text: string): "yes" | "no" | null {
    const answer = text.trim().toLowerCase().replace(/[.!?]+$/, "")
    if (YES.has(answer)) return "yes"
    if (NO.has(answer)) return "no"
    return null
}
