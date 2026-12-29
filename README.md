# Estúdio de Efeitos

Gera efeitos visuais para vídeos curtos (mapa, linha do tempo, ficha com tarja, radar, contador…).
Cada efeito é sorteado por uma **semente**, ajustado com prévia ao vivo e exportado como
imagem, vídeo ou sequência de PNGs.

HTML, CSS e JavaScript puros, sem servidor, sem etapa de build e sem dependências externas.

**Para escolher um efeito para um vídeo** (o que faz, quando usar em cada canal, como entra na montagem e os ids dos parâmetros), veja o [`EFEITOS.md`](EFEITOS.md).

---

## Como usar

1. Abra o `index.html` no navegador (dois cliques). Funciona também publicado como site
   estático (GitHub Pages, Netlify, Cloudflare Pages): basta enviar a pasta inteira.
2. Escolha um efeito na lista da esquerda.
3. Ajuste os controles à direita. A prévia atualiza na hora.
4. Exporte em **Exportar**.

Use Chrome ou Edge recentes para ter todos os formatos de vídeo.

### Efeitos disponíveis

| Efeito | O que faz |
|---|---|
| Mapa de região | Ruas fictícias; uma área é marcada por traço e a câmera se aproxima. |
| Linha do tempo | Uma seta percorre datas; cada marco acende. Vertical ou horizontal (**Disposição → Orientação**). |
| Ficha com tarja | Documento fictício; tarjas cobrem os campos e um carimbo fecha. |
| Radar de sinais | Varredura giratória com pontos e alvo travado. |
| Regra em destaque | Frase datilografada; a palavra entre `*asteriscos*` ganha sublinhado, círculo, marca-texto ou carimbo. |
| Medidor de ameaça | Barras (segmentos, contínuas ou mostrador) sobem até o nível; a classificação aparece no fim. |
| Rede de contágio | Um ponto contamina os vizinhos pela rede, com contador de casos (e recuperados, opcional). |
| Contador | Número sobe ou desce até o valor final: rolagem, placas que viram, digital ou simples. |
| Quadro de investigação | Cartões em posições sorteadas, ligados por um fio vermelho na ordem da lista; cartões extras enchem o quadro. |
| Árvore genealógica | Um casal no topo e os descendentes descendo geração a geração. Cada pessoa da lista tem nome, cônjuge opcional e "Filho de" (nome ou número da linha do pai/mãe). Anima por geração ou na ordem da lista, com câmera que acompanha. |
| Rótulo de local e data | Tarja com local, data e uma linha extra opcional, nos estilos tarja, linha ou terminal; entra datilografada, revelada ou deslizando e sai no fim. Feita para exportar com fundo transparente e pôr sobre o clipe. |
| Passagem de tempo | Calendário de folhas caindo, relógio girando ou ampulheta virando, contando de um valor a outro (dias, anos; pode contar para trás), com texto final como "40 DIAS DEPOIS". |
| Comparação de escala | Objetos lado a lado (silhuetas por código ou imagem enviada) crescem com sua medida; a câmera se afasta a cada um e uma régua lateral acompanha o zoom. Unidade livre (m, côvados…). |
| Terminal | Tela de fósforo (verde, âmbar ou branca) com varredura e tremulação. Linhas digitadas; o começo da linha define o tipo: `>` comando, `#` de uma vez, `%` barra de progresso, `!` alerta piscando, sem marca resposta rápida, vazia pausa. |
| Checklist de protocolo | Folha (papel ou tema) com itens numerados marcados um a um à caneta: visto, X vermelho de falha ou em branco; risco opcional no texto e carimbo no fim. |
| Rota em mapa antigo | Pergaminho com geografia fictícia sorteada pela semente (costa, mar hachurado, montanhas, rosa dos ventos); uma rota tracejada passa pelos lugares da lista, com câmera que acompanha. |
| Lado a lado | Duas colunas ("Nossa realidade" × "Realidade 42"); a cada linha o tema aparece no centro e os lados se revelam (placa que vira, datilografado ou surgindo), com risco opcional no lado esquerdo e imagem opcional em cada lado. |

### Semente
- Campo livre: qualquer texto serve (`abc`, `cena-02`, `7`).
- **Sortear** (ou tecla `S`) gera outra semente.
- A mesma semente com os mesmos parâmetros gera sempre o mesmo resultado.
- Recarregar a página sem semente no endereço sorteia outra.

### Controles gerais
- **Duração**: tempo total da animação, de 1 a 120 s. A prévia para no último quadro.
- **Resolução**: predefinições 9:16 (768×1344, 1080×1920, 720×1280), 4:5, 1:1, 16:9
  (incluindo 4K) ou **Personalizado**. Os efeitos se adaptam ao formato.
- **Quadros por segundo**: 24, 30 ou 60.
- **Área segura**: mostra, só na prévia, as faixas que a interface das redes costuma cobrir.
- Atalhos: `Espaço` reproduz ou pausa, `R` reinicia, `S` sorteia a semente. A barra de tempo
  pode ser arrastada para escolher o quadro exato do PNG.

### Exportação

| Botão | Resultado |
|---|---|
| **PNG do quadro** | Imagem do instante atual, na resolução escolhida. |
| **Gravar vídeo** | MP4 (H.264) quando o navegador grava, senão WebM (VP9). A tela mostra qual formato sai. |
| **Sequência de PNGs (.zip)** | Um PNG por quadro. Garante transparência e nenhum quadro perdido. |

- **Nome do arquivo**: em branco, usa `efeito-semente` (ex.: `radar-k7x2q.mp4`). Pode ser
  renomeado (ex.: `cena-02`).
- **Segurar o último quadro**: acrescenta segundos parados no fim do arquivo, útil na edição.
- **Fundo transparente**:
  - funciona sempre na sequência de PNGs;
  - no WebM é experimental: depende do navegador e do editor;
  - o MP4 não tem transparência e sai com fundo.
- O vídeo é **gravado em tempo real**: 10 s de efeito levam 10 s. Mantenha a aba visível
  durante a gravação. Se o computador não acompanhar, aparece um aviso; nesse caso, use
  uma resolução menor ou a sequência de PNGs.
- A sequência de PNGs ocupa bastante espaço, porque o grão dos efeitos quase não
  comprime. Para arquivos menores, zere o controle **Grão** antes de exportar.

### Compartilhar
**Copiar link** gera um endereço com efeito, semente, parâmetros, duração, resolução e tema.
Abrir esse link reproduz o mesmo resultado.
- Se a página foi aberta como arquivo (`file://`), o link só funciona no mesmo computador.
- Imagens enviadas pelo usuário não vão no link.

### Temas
- Já vêm dois temas: **Neutro** e **Escuro** (destaque `#d9b44a`).
- Em **Editar cores e fontes** dá para mudar as 7 cores (fundo, superfície, texto, texto
  suave, destaque, secundária, alerta) e as 3 fontes (títulos, texto, monoespaçada).
- **Salvar como novo** guarda o tema neste navegador.
- **Exportar JSON** e **Importar JSON** levam temas para outro computador.
- Os controles de cor dos efeitos começam em "Tema: …". Assim, trocar o tema muda todos os
  efeitos de uma vez. Para fixar uma cor num efeito, escolha "Personalizada".

---

## Estrutura

```
index.html            página; inclui o núcleo, os efeitos e o app (nessa ordem)
css/estilo.css        aparência da interface
fontes/               fontes livres embutidas (fontes.css) e suas licenças
nucleo/
  registro.js         Estudio.registrar e consulta de efeitos
  aleatorio.js        gerador com semente (texto -> sequência fixa)
  desenho.js          utilidades para efeitos: suavizações, ruído, cores, texto, papel, grão
  temas.js            temas embutidos, salvos, importar/exportar
  controles.js        monta o painel a partir da declaração do efeito
  animacao.js         relógio da prévia (reproduzir, pausar, arrastar)
  exportacao.js       PNG, vídeo (MediaRecorder) e .zip de PNGs
  compartilhar.js     link com o estado depois do #
  app.js              liga tudo (carregado por último)
efeitos/              um arquivo por efeito
```

---

## Como criar um efeito novo

1. Crie `efeitos/meu-efeito.js`.
2. Acrescente uma linha no `index.html`, junto dos outros efeitos e **antes** do
   `nucleo/app.js`:
   ```html
   <script src="efeitos/meu-efeito.js"></script>
   ```

Nenhum outro arquivo precisa mudar. O efeito aparece na lista com o painel de controles
montado automaticamente.

### Exemplo mínimo

```js
Estudio.registrar({
  id: 'circulo-pulsante',            // letras minúsculas, números e hífen
  nome: 'Círculo pulsante',
  descricao: 'Um círculo que cresce e pulsa no centro.',
  duracao: 5,                        // duração padrão, em segundos

  controles: [
    { id: 'cor', tipo: 'cor', rotulo: 'Cor', padrao: 'tema:destaque' },
    { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho', padrao: 0.3, min: 0.1, max: 0.5, passo: 0.01 },
    { id: 'texto', tipo: 'texto', rotulo: 'Texto', padrao: 'ATENÇÃO' },
  ],

  desenhar({ ctx, t, p, tela, tema, D }) {
    D.fundo(ctx, tela, tema.cores.fundo);
    const cx = tela.largura / 2, cy = tela.altura / 2;
    const entrada = D.suave.saidaVolta(D.fase(t, 0, 0.8));   // 0 -> 1 no primeiro 0,8 s
    const pulso = 1 + 0.05 * Math.sin(t * 6);
    ctx.fillStyle = p.cor;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(tela.largura, tela.altura) * p.tamanho * entrada * pulso, 0, D.TAU);
    ctx.fill();
    ctx.fillStyle = D.contraste(p.cor);
    ctx.font = D.fonte(70, tema.fontes.titulo, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.texto, cx, cy);
  },
});
```

### Declaração completa

| Campo | Obrigatório | Descrição |
|---|---|---|
| `id` | sim | Identificador único. Vai no nome do arquivo e no link. |
| `nome`, `descricao` | não | Aparecem na lista de efeitos. |
| `duracao` | não | Duração padrão em segundos (8 se omitida). |
| `controles` | não | Lista de controles (abaixo). |
| `preparar(args)` | não | Monta a cena uma vez. Roda de novo quando a semente, os parâmetros, o tema, a proporção da tela ou a duração mudam. Devolve qualquer objeto, que chega ao `desenhar` como `cena`. |
| `desenhar(args)` | sim | Desenha um quadro. Chamado a cada quadro da prévia e da exportação. |

**Argumentos de `desenhar`:** `{ ctx, t, p, cena, tela, tema, rnd, D }`
- `ctx`: contexto 2D do canvas, já em **unidades lógicas**. O lado menor da tela vale sempre
  1080, então 768×1344, 1080×1920 e 4K ficam idênticos; muda só a nitidez.
- `t`: tempo em segundos, de 0 até a duração.
- `p`: valores dos controles. As cores já chegam resolvidas em `#rrggbb`.
- `cena`: o que `preparar` devolveu (ou `null`).
- `tela`:
  - `largura`, `altura`: tamanho lógico;
  - `duracao`, `progresso` (de 0 a 1), `fps`;
  - `vertical`, `horizontal`: formato da tela;
  - `transparente`: verdadeiro quando a exportação pede fundo transparente. Use
    `D.fundo(...)`, que já respeita isso.
- `tema`: `{ nome, cores: { fundo, superficie, texto, textoSuave, destaque, secundaria, alerta }, fontes: { titulo, texto, mono } }`.
- `rnd`: gerador com semente, recriado igual a cada quadro.
- `D`: utilidades de desenho (veja `nucleo/desenho.js`).

`preparar` recebe `{ p, rnd, tela, tema, D }`. Nele, `tela` traz só `largura`, `altura`,
`vertical`, `horizontal` e `duracao`.

**Tipos de controle** (todos aceitam `id`, `rotulo`, `padrao`, `ajuda` e
`visivelSe: p => booleano`):

| Tipo | Campos extras | Valor |
|---|---|---|
| `numero` | `min`, `max`, `passo`, `unidade` | número |
| `inteiro` | `min`, `max`, `unidade` | inteiro |
| `cor` | — | `'tema:destaque'` (ou outro papel do tema) ou `'#rrggbb'` |
| `texto` | `max` (caracteres) | texto |
| `textoLongo` | `linhas` | texto com quebras |
| `booleano` | — | verdadeiro ou falso |
| `opcoes` | `opcoes: { valor: 'Rótulo' }` | valor escolhido |
| `lista` | `itens: [controles]`, `max` | lista de objetos (ex.: marcos `{ data, texto }`) |
| `imagem` | — | imagem enviada (não vai no link) |

Para agrupar controles no painel, use `{ secao: 'Título do grupo' }` na lista.

### Regras para o efeito ser reproduzível
- Não use `Math.random()`. Use `rnd` (`rnd()`, `rnd.entre(a, b)`, `rnd.inteiro(a, b)`,
  `rnd.escolher(lista)`, `rnd.chance(0.3)`, `rnd.embaralhar(lista)`).
- Use `rnd.filho('nome')` para cada parte sorteada. Assim, mudar a quantidade de uma coisa
  não embaralha as outras.
- Calcule tudo a partir de `t`. Não acumule estado entre quadros, porque a exportação e a
  barra de tempo pulam para qualquer instante.
- Para variação por quadro (grão, chiado), use `D.hash(...)` com `Math.floor(t * tela.fps)`.
- Gere texturas por código (`D.papel`, `D.texturaRuido`). Imagens carregadas de arquivo
  impedem a exportação quando a página é aberta via `file://`.

### Utilidades mais usadas (`D`)
- **Tempo e suavização:** `D.fase(t, inicio, duracao)` devolve o progresso de 0 a 1; as curvas
  ficam em `D.suave.saida`, `entradaSaida`, `saidaVolta`, `saidaElastica` e `seno`.
- **Matemática:** `D.lerp`, `D.limitar`, `D.mapear`, `D.TAU`.
- **Ruído:** `D.hash`, `D.ruido2`, `D.fbm`.
- **Cores:** `D.rgba(cor, alfa)`, `D.misturar(a, b, t)`, `D.contraste(fundo)`.
- **Texto:** `D.fonte(tamanho, familia, peso)`, `D.quebrarLinhas`, `D.textoQuebrado`.
- **Formas e acabamento:** `D.fundo`, `D.retArredondado`, `D.tracoParcial`, `D.grao`,
  `D.vinheta`, `D.papel`.

---

## Fontes

Embutidas em `fontes/fontes.css` (base64), para funcionar inclusive via `file://`:

| Fonte | Licença |
|---|---|
| Special Elite | Apache 2.0 |
| IBM Plex Mono | SIL Open Font License |
| Oswald | SIL Open Font License |

Os textos das licenças estão em `fontes/LICENCA-*.txt`.

Para acrescentar uma fonte:
1. Coloque o `.ttf` na pasta `fontes/`.
2. Inclua-o em `fontes/gerar-css.js`.
3. Rode `node gerar-css.js` dentro da pasta (ferramenta opcional, não faz parte do uso).
4. Registre o nome em `D.FONTES` (`nucleo/desenho.js`).

## Pendências

- Imagem enviada pelo usuário não entra no link compartilhado. Fica para ser decidido junto
  com o efeito "falha de fita".
