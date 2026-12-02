import type { Text } from "../i18n/translations"

type Experience = {
    title: Text
    url?: string
    period: Text
    description: Text
    highlights: Text[]
}

export const experiences: Experience[] = [
    {
        title: "GMTech — Software Engineer",
        period: { en: "Mar 2026 – Present", pt: "Mar/2026 – Atual" },
        description: {
            en: "Web and mobile product development; main project: a children's educational game used in psychology clinics and schools.",
            pt: "Desenvolvimento de produtos web e mobile; principal projeto: jogo educacional infantil usado em clínicas de psicologia e escolas.",
        },
        highlights: [
            {
                en: "Took a children's educational game from the web to Android with Capacitor, now used in 3–4 child psychology clinics and 1 school that work with tablets.",
                pt: "Levei um jogo educacional infantil da web para Android com Capacitor, hoje usado em 3–4 clínicas infantis de psicologia e 1 escola que trabalham com tablets.",
            },
            {
                en: "Implemented an offline-first architecture, with local storage on the device and sync with the backend on reconnect, ensuring use in schools with unstable internet.",
                pt: "Implementei arquitetura offline-first, com armazenamento local no dispositivo e sincronização com o backend ao reconectar, garantindo uso em escolas com internet instável.",
            },
            {
                en: "Redesigned the media and asset loading strategy, reducing the build size by ~55% and making loading almost 3 minutes faster.",
                pt: "Redesenhei a estratégia de carregamento de mídias e assets, reduzindo o build em ~55% e deixando o carregamento quase 3 minutos mais rápido.",
            },
            {
                en: "Created E2E tests with Cypress and component tests with React Testing Library, running in the CI pipeline on GitHub Actions.",
                pt: "Criei testes E2E com Cypress e testes de componente com React Testing Library, executados no pipeline de CI no GitHub Actions.",
            },
            {
                en: "Built reusable components in React, Next.js and TypeScript integrated with the product's APIs.",
                pt: "Desenvolvi componentes reutilizáveis em React, Next.js e TypeScript integrados às APIs do produto.",
            },
        ],
    },
    {
        title: "Stone — Software Engineer",
        url: "https://www.stone.com.br/",
        period: { en: "Mar 2022 – Mar 2026", pt: "Mar/2022 – Mar/2026" },
        description: {
            en: "Payments fintech. Web platform for partners (merchants) to manage card machines and receivables prepayment.",
            pt: "Fintech de pagamentos. Plataforma web para parceiros (lojistas) gerenciarem maquininhas e antecipação de recebíveis.",
        },
        highlights: [
            {
                en: "Built the web receivables prepayment flow in the daily, D+1 and D+0 modalities, used by 10–15 thousand partners and responsible for ~R$ 2 million/week in web transactions.",
                pt: "Construí o fluxo web de antecipação de recebíveis nas modalidades diária, D+1 e D+0, usado por 10–15 mil parceiros e responsável por ~R$ 2 milhões/semana em transações via web.",
            },
            {
                en: "Brought one-time prepayment from the app to the web; the new channel came to account for ~15% of one-time prepayments.",
                pt: "Levei a antecipação pontual do app para a web; o novo canal passou a responder por ~15% das antecipações pontuais.",
            },
            {
                en: "Raised unit test coverage (Jest) of critical financial flows from 15% to 100%, reducing the risk of regressions in production.",
                pt: "Elevei a cobertura de testes unitários (Jest) dos fluxos financeiros críticos de 15% para 100%, reduzindo o risco de regressões em produção.",
            },
            {
                en: "Developed the card machine management flows (equipment and paper roll requests, support and order tracking), reducing support tickets by 39%.",
                pt: "Desenvolvi os fluxos de gestão de maquininhas (solicitação de equipamentos, bobinas, suporte e acompanhamento de pedidos), reduzindo em 39% os chamados ao suporte.",
            },
            {
                en: "Worked on the micro-frontend architecture with Module Federation (Webpack) and migrated all ~17 screens of the card machine area to Stone's new Design System.",
                pt: "Trabalhei na arquitetura de micro-frontends com Module Federation (Webpack) e migrei todas as ~17 telas da área de maquininhas para o novo Design System da Stone.",
            },
            {
                en: "Instrumented the prepayment journey with analytics events (Amplitude), enabling the product team to measure conversion at each step of the funnel.",
                pt: "Instrumentei a jornada de antecipação com eventos de analytics (Amplitude), permitindo ao time de produto medir conversão por etapa do funil.",
            },
            {
                en: "Implemented Conta Stone payment slip (boleto) generation in Go, maintained the legacy Angular dashboard (~2% of web users) and investigated production incidents with Datadog.",
                pt: "Implementei a geração de boletos de pagamento da Conta Stone em Go, mantive o painel legado em Angular (~2% dos usuários web) e investiguei incidentes em produção com Datadog.",
            },
        ],
    },
    {
        title: "Quero Delivery — Front-end Developer",
        url: "https://querodelivery.com/",
        period: { en: "Sep 2020 – Feb 2022", pt: "Set/2020 – Fev/2022" },
        description: {
            en: "Food delivery platform. Partner (restaurant) dashboard and internal admin dashboard.",
            pt: "Plataforma de delivery de comida. Painel de parceiros (restaurantes) e painel administrativo interno.",
        },
        highlights: [
            {
                en: "Developed and maintained the partners' order dashboard in React, Next.js and TypeScript, used by ~5 thousand establishments.",
                pt: "Desenvolvi e mantive o painel de pedidos dos parceiros em React, Next.js e TypeScript, usado por ~5 mil estabelecimentos.",
            },
            {
                en: "Made the dashboard responsive for the variety of devices used by the establishments, keeping critical actions accessible at any resolution.",
                pt: "Tornei o painel responsivo para a variedade de dispositivos dos estabelecimentos, mantendo ações críticas acessíveis em qualquer resolução.",
            },
            {
                en: "Built the internal admin dashboard used by teams such as operations and fraud prevention to look up partner data without accessing their accounts.",
                pt: "Construí o painel administrativo interno usado por áreas como operações e prevenção a fraudes para consultar dados de parceiros sem acessar suas contas.",
            },
            {
                en: "Mentored an intern through their promotion to junior, teaching React fundamentals, the product's business rules and the company's code review standards.",
                pt: "Mentorei um estagiário até a promoção a júnior, ensinando fundamentos de React, regras de negócio do produto e os padrões de code review da empresa.",
            },
            {
                en: "Structured state management with Redux and Context API and reusable components with Styled Components, with unit tests in Jest.",
                pt: "Estruturei gerenciamento de estado com Redux e Context API e componentes reutilizáveis com Styled Components, com testes unitários em Jest.",
            },
        ],
    },
    {
        title: {
            en: "SergipeTec — Software Developer (Internship)",
            pt: "SergipeTec — Desenvolvedor de Software (Estágio)",
        },
        url: "https://sergipetec.org.br/",
        period: { en: "Jul 2020 – Sep 2020", pt: "Jul/2020 – Set/2020" },
        description: {
            en: "Modernization of systems for the Sergipe State Treasury Department (SEFAZ-SE).",
            pt: "Modernização de sistemas da Secretaria de Estado da Fazenda de Sergipe (SEFAZ-SE).",
        },
        highlights: [
            {
                en: "Rebuilt features of a legacy .NET system in a new architecture with Java and Spring Boot, developing services and REST endpoints.",
                pt: "Recriei funcionalidades de um sistema legado em .NET numa nova arquitetura com Java e Spring Boot, desenvolvendo serviços e endpoints REST.",
            },
        ],
    },
]
