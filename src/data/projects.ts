import type { Text } from "../i18n/translations"

type Project = {
    url: string
    title: Text
    description: Text
}

export const projects: Project[] = [
    {
        url: "https://github.com/luccascruuz/dashboard-lagarto-covid",
        title: "Dashboard Lagarto Covid",
        description: {
            en: "A dashboard of severe acute respiratory syndrome (SARS) cases among residents of Lagarto-SE from 2019 to today, comparing the COVID-19 pandemic with the following years. Built with Next.js (ISR + SWR) on top of an API also created by me, it shows weekly timelines, indicators, age groups and detected viruses in Recharts charts, with light/dark theme, data tables and CSV export.",
            pt: "Painel com os casos de síndrome respiratória aguda grave (SRAG) de moradores de Lagarto-SE de 2019 até hoje, comparando o período da pandemia de covid-19 com os anos seguintes. Construído em Next.js (ISR + SWR) sobre uma API também criada por mim, mostra linha do tempo semanal, indicadores, faixas etárias e vírus identificados em gráficos com Recharts, com tema claro/escuro, tabelas dos dados e exportação em CSV.",
        },
    },
    {
        url: "https://github.com/luccascruuz/APICovidLagartoSE",
        title: "API Covid Lagarto",
        description: {
            en: "Node.js, Express and TypeScript API with SARS cases among residents of Lagarto-SE since 2019, built from the Ministry of Health's open SIVEP-Gripe microdata (OpenDataSUS). A daily GitHub Actions job downloads only the years that changed, streams CSVs of up to 1.8 GB and replaces each year in MongoDB within a transaction. Hosted on Vercel, it offers weekly series with moving averages, year-over-year comparisons, Swagger docs and a status page.",
            pt: "API em Node.js, Express e TypeScript com os casos de SRAG de moradores de Lagarto-SE desde 2019, a partir dos microdados abertos do SIVEP-Gripe (OpenDataSUS). Um job diário no GitHub Actions baixa só os anos que mudaram, lê CSVs de até 1,8 GB em streaming e substitui cada ano no MongoDB numa transação. Hospedada na Vercel, oferece séries semanais com média móvel, comparação entre anos, documentação Swagger e página de status.",
        },
    },
    {
        url: "https://github.com/luccascruuz/artificial-artistry",
        title: "Artificial Artistry",
        description: {
            en: "Node.js Telegram bot that turns any text the user sends into AI-generated images, delivered in a single album. The image provider is configurable (OpenAI GPT Image, Cloudflare Workers AI or Pollinations), and generation runs in the background so one slow request doesn't block other users, with per-user cooldown, an allowlist and specific error messages.",
            pt: "Bot do Telegram em Node.js que transforma qualquer texto enviado pelo usuário em imagens geradas por IA, entregues em um único álbum. O provedor de imagens é configurável (OpenAI GPT Image, Cloudflare Workers AI ou Pollinations) e a geração roda em segundo plano para que um pedido demorado não trave os outros usuários, com cooldown por usuário, lista de usuários permitidos e mensagens de erro específicas.",
        },
    },
    {
        url: "https://github.com/luccascruuz/crud-java-spring",
        title: "CRUD Java + Spring Boot",
        description: {
            en: "Product CRUD REST API built with Java 21 and Spring Boot 3.5 on PostgreSQL, organized in controller, service and repository layers with DTOs, Bean Validation, Flyway migrations and error responses following RFC 9457 (Problem Details). Includes unit and controller tests with JUnit 5, Mockito and MockMvc, plus integration tests with Testcontainers.",
            pt: "API REST de CRUD de produtos em Java 21 e Spring Boot 3.5 com PostgreSQL, organizada em camadas de controller, service e repository, com DTOs, Bean Validation, migrations com Flyway e respostas de erro no padrão RFC 9457 (Problem Details). Inclui testes unitários e de controller com JUnit 5, Mockito e MockMvc, além de testes de integração com Testcontainers.",
        },
    },
    {
        url: "https://github.com/luccascruuz/portfolio-spider-man",
        title: { en: "Spider-Man Portfolio", pt: "Portfólio do Homem-Aranha" },
        description: {
            en: "Responsive Spider-Man portfolio built with semantic HTML, CSS (Grid, Flexbox and variables) and vanilla JavaScript. It features an accessible mobile menu, a sticky header with a glass effect, active link highlighting and entrance animations via IntersectionObserver, native lazy loading, a validated contact form and sharing via the Web Share API.",
            pt: "Portfólio responsivo do Homem-Aranha feito com HTML semântico, CSS (Grid, Flexbox e variáveis) e JavaScript puro. Tem menu mobile acessível, header fixo com efeito de vidro, destaque do link da seção visível e animações de entrada com IntersectionObserver, lazy load nativo das imagens, formulário de contato com validação e compartilhamento pela Web Share API.",
        },
    },
    {
        url: "https://github.com/luccascruuz/create-csv-info-restaurants",
        title: {
            en: "CSV Creator with information about restaurants in the region",
            pt: "Criador de CSV com informações sobre restaurantes na região",
        },
        description: {
            en: "This system generates a CSV with information about restaurants in the area using the Google Maps API and creates a message using the OpenAI API for a potential job opportunity.",
            pt: "Este sistema gera um CSV com informações sobre restaurantes na região usando a API do Google Maps e cria uma mensagem utilizando a API da OpenAI para uma possível oportunidade de emprego.",
        },
    },
]
