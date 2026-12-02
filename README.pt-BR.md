# Luccas Ribeiro Cruz — Portfólio

🇺🇸 [English](README.md) · 🇧🇷 **Português**

**🔗 No ar: [luccas-porfolio.vercel.app](https://luccas-porfolio.vercel.app/)**

Um portfólio minimalista, com estética retrô e uma versão minha em pixel art, feito com React e TypeScript sobre o Vite. Sem bibliotecas de UI ou de animação: todas as animações são CSS puro ou Web Animations API.

![Página inicial do portfólio](docs/home.png)

## Funcionalidades

- **Bilíngue (inglês / português):** clique na bandeira pra trocar o idioma. A página sai e volta como um elevador. Na primeira visita é usado o idioma do navegador, e a sua escolha fica salva.
- **Janelas de Experiências e Projetos:** um contorno sai do botão clicado e cresce até virar a janela, como nos sistemas operacionais antigos. Ao fechar, a janela encolhe de volta pro botão. Arraste a janela pelo título pra movê-la; dois cliques no título a centralizam de novo.
- **Terminal em pixel:** o botão em pixel `>_` no canto superior direito do card abre um terminal de fósforo verde que flutua sobre a página, pra você ver os comandos funcionando. Digite `ajuda` (ou clique num comando da lista), com Tab pra completar e histórico no ↑ ↓.
- **Uma sala que segue o seu relógio:** a sala atrás do pixel art fica quente de dia, alaranjada no fim da tarde e escura à noite, com um abajur aceso e o rosto iluminado de azul por uma tela.
- **Animações acessíveis:** pra quem ativa *reduzir movimento* no sistema, tudo que se move é desligado e ficam só fades curtos. As janelas fecham com Esc, com um clique fora ou pelo botão ✖.
- **Responsivo:** funciona no desktop, no tablet e no celular.

![Janela de Projetos](docs/projects.png)

## Easter eggs

A página esconde algumas surpresas. Tente achar no [site](https://luccas-porfolio.vercel.app/) antes de abrir o spoiler.

<details>
<summary>🥚 Spoiler</summary>

<br>

- 🐴 A bandeira dá alguns saltinhos de cavalinho quando a página abre e balança quando o mouse passa por cima.
- 👀 Os olhos do pixel art seguem o mouse, pixel por pixel, dentro dos óculos escuros.
- 😉 De tempos em tempos ele pisca.
- 🪟 O pixel art mora numa janela com uma sala atrás, desenhada em pixel art 3D. Mexa o mouse e você espia a sala de outro ângulo.
- 💬 Clique no pixel art e ele se debruça pra fora da janela, na sua direção, pra falar alguma coisa, com uma mensagem nova a cada clique.
- ⚽ Clique em qualquer lugar da página pra adicionar uma bola que quica nas bordas da tela, no card e na bandeira. Em português é uma bola de futebol, em inglês uma de futebol americano.
- 🤾 Pegue uma bola e arremesse: uma pancada forte faz o card balançar. Acerte o card 5 vezes e o pixel art faz embaixadinha (em inglês, um touchdown).
- 😱 Tente colocar mais de 50 bolas: ele se assusta com a janela quebrando e todas as bolas estouram.
- 🛗 Troque o idioma 5 vezes seguidas e o elevador enguiça no meio do caminho, com uma placa de "em manutenção".
- 🤨 Deixe o mouse em cima do pixel art por 10 segundos e ele tira os óculos escuros pra ver quem está encarando.
- 😴 Fique 30 segundos sem mexer em nada e ele cochila, com z's saindo da janela.
- 🙃 Código Konami (↑ ↑ ↓ ↓ ← → ← → B A): a gravidade inverte e as bolas caem pra cima. Digite de novo pra voltar ao normal.
- ⌨️ Digite na página: `contrata` (ou `hire`) coloca uma gravata, `ufs` um capelo de formatura, `pix` faz chover moedas, `noite` (ou `night`) acende e apaga a luz, e `sudo`… experimente.
- 🤖 No terminal, `ls` mostra uma pasta `ia/`. `cd ia` conecta você à LUC.IA, a IA que o Luccas esqueceu ligada lá. Responda as perguntas de sim ou não dela: alguns caminhos terminam bem, outros terminam com ela dominando o site, fazendo tudo falhar e deixando só um 404 em branco por 3 segundos antes da página voltar.
- 🔤 Dê três cliques no meu nome e as letras caem no chão e depois sobem de volta.
- 👀 Mude de aba: o título chama você de volta e o favicon tira os óculos e fica piscando.
- 🧑‍💻 Abra o console do DevTools e o pixel art aparece desenhado lá, pixel por pixel. Digite `luccas.ajuda()` pra ver a lista de comandos.
- 📜 Veja o código-fonte da página, ou abra [`/humans.txt`](https://luccas-porfolio.vercel.app/humans.txt) e [`/robots.txt`](https://luccas-porfolio.vercel.app/robots.txt), pra achar alguns recados escondidos.

![Easter egg do balão de fala](docs/easter-egg.png)

</details>

## Tecnologias

| | |
|---|---|
| **Interface** | React 19 com TypeScript, componentes e hooks, mais um pequeno sistema de tradução feito do zero (Context API) |
| **Estilos** | CSS3: Grid, Flexbox, animações com keyframes, `prefers-reduced-motion` |
| **Animações** | Web Animations API e Canvas 2D, com o elemento nativo `<dialog>` |
| **Build** | [Vite](https://vite.dev/) |
| **Deploy** | [Vercel](https://vercel.com/) |

## Rodando localmente

Precisa do Node.js 20.19 ou mais recente.

```bash
git clone https://github.com/luccascruuz/luccas-porfolio.git
cd luccas-porfolio
npm install
npm run dev
```

Depois abra o endereço que o Vite mostrar (normalmente [http://localhost:5173](http://localhost:5173)).

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com hot reload |
| `npm run build` | Checa os tipos e gera o site em `dist/` |
| `npm run preview` | Serve o build de `dist/` localmente |
| `npm run typecheck` | Só checa os tipos |

## Estrutura do projeto

```
├── index.html                # Esqueleto HTML; o script dele começa a animação de entrada antes do React carregar
├── public/                   # Favicon, humans.txt e robots.txt
├── docs/                     # Screenshots usados neste README
└── src/
    ├── main.tsx              # Ponto de entrada
    ├── App.tsx               # Layout da página, troca de idioma, animações de entrada e ligação dos easter eggs
    ├── components/           # Avatar, janelas (ZoomDialog), terminal, canvas das bolas, texto que balança...
    ├── data/                 # Conteúdo: perfil, experiências, projetos, falas do avatar, textos dos easter eggs e do terminal, conversa da LUC.IA
    ├── i18n/                 # Contexto, provider e traduções da interface
    ├── lib/                  # Lógica sem framework: cena 3D e pixel art do avatar, física e sprites das bolas, zoom das janelas, balanço, comandos compartilhados pelo terminal e pelo console, saudação no console, códigos secretos, título da aba
    ├── styles/style.css      # Estilos e animações
    └── assets/               # Pixel art e bandeiras
```

### Editando o conteúdo

Experiências, projetos, falas do avatar e textos dos easter eggs ficam em `src/data/`. Todo texto que muda com o idioma recebe as duas versões, e strings simples ficam iguais nos dois:

```ts
{
    title: "Dashboard Lagarto Covid",
    description: {
        en: "A dashboard of...",
        pt: "Painel com...",
    },
}
```

Os textos da interface (botões, títulos, rótulos de acessibilidade) ficam em `src/i18n/translations.ts`. O TypeScript reclama se faltar alguma chave em algum dos idiomas.

Os comandos do terminal e do console ficam listados uma vez só em `src/lib/commands.ts`: um comando novo adicionado ali aparece nos dois, e na ajuda deles. A conversa da LUC.IA fica em `src/data/aiChat.ts`, onde cada pergunta aponta pro próximo passo do "sim" e do "não", e cada final encerra a conversa ou faz ela dominar o site.

## Contato

- 💼 [LinkedIn](https://www.linkedin.com/in/luccas-ribeiro-cruz/)
- 🐙 [GitHub](https://github.com/luccascruuz)
