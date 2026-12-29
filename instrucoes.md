# Projeto: Estúdio de Efeitos

## Objetivo
Aplicação web para gerar efeitos visuais verticais (9:16) para vídeos curtos: slides,
mapas, linhas do tempo etc. Cada efeito é sorteado por semente, ajustado com prévia ao
vivo e exportado como imagem ou vídeo.

## Requisitos técnicos
- HTML, CSS e JavaScript puros, com canvas. Sem servidor e sem etapa de build.
- Deve funcionar abrindo o `index.html` direto no computador e também publicado como
  site estático (GitHub Pages, Netlify, Cloudflare Pages).
- Por funcionar via `file://`, usar scripts clássicos com um registro de efeitos
  (ES modules são bloqueados nesse modo).
- Interface em português do Brasil.
- Fontes e texturas livres ou geradas por código. Sem dependências externas em tempo
  de execução.

## Arquitetura (evitar monólito)
- **Um arquivo por efeito**, em `efeitos/`. Criar um efeito novo = criar o arquivo e
  incluí-lo no `index.html`, sem mexer nos outros.
- Núcleo separado: registro de efeitos, gerador aleatório com semente, painel de
  controles, tempo/animação, exportação, compartilhamento e temas.
- Cada efeito declara: id, nome, descrição, lista de controles (tipo, rótulo, padrão,
  limites) e uma função de desenho que recebe contexto, tempo, parâmetros e aleatório.
- O painel de controles é montado automaticamente a partir dessa declaração.

## Tela
- Lista de efeitos, prévia vertical e painel de controles do efeito escolhido.
- **Semente:** campo livre; padrão aleatório; botão "sortear". Recarregar a página sem
  semente na URL sorteia outra.
- **Compartilhar:** copia um link com efeito, semente e parâmetros. Abrir o link
  reproduz o mesmo resultado. Aberto via `file://`, avisar que o link só funciona
  neste computador.
- Controles comuns: duração, tema (cores e fonte), resolução (768x1344 padrão,
  1080x1920), reproduzir, pausar e reiniciar.

## Determinismo
- A mesma semente e os mesmos parâmetros geram sempre o mesmo resultado.
- Não usar `Math.random` no desenho; usar o gerador com semente.
- O desenho depende do tempo da animação, não da contagem de quadros.

## Exportação
- **PNG** do quadro atual.
- **Vídeo** da animação, via `canvas.captureStream` + `MediaRecorder`: MP4 se o
  navegador suportar (verificar com `isTypeSupported`), senão WebM. Mostrar na tela qual
  formato será gerado.
- Opcional: fundo transparente em WebM, onde o navegador permitir, para sobrepor na
  edição.
- Nome do arquivo: `efeito-semente.ext`, com campo para renomear (ex.: `cena-02`).

## Efeitos da primeira versão
1. **Mapa de região:** ruas e quarteirões fictícios, área isolada marcada por círculo
   que se desenha, aproximação lenta. Controles: densidade de ruas, tamanho e cor da
   marcação, rótulo, zoom.
2. **Linha do tempo:** seta percorre datas ou anos e cada marco acende. Controles: lista
   de marcos (data e texto), orientação, cor, velocidade.
3. **Ficha com tarja:** documento fictício em que tarjas cobrem campos, uma a uma.
   Controles: título, campos, quais censurar, estilo do papel, velocidade.
4. **Radar de sinais:** varredura giratória com pontos que aparecem e somem. Controles:
   quantidade de pontos, cor do radar, velocidade da varredura, rótulo.

## Efeitos futuros (a arquitetura deve comportar)
- Regra em destaque datilografada, com sublinhado ou carimbo.
- Medidor de ameaça com barras de nível.
- Quadro de investigação com notas ligadas por fio vermelho.
- Planta baixa que cresce além das paredes externas.
- Rede de contágio entre pontos, com contador.
- Contador numérico.
- Falha de fita (grão, linhas, salto, etiqueta) sobre imagem enviada pelo usuário.

## Temas
- Temas salvos no navegador, com importar e exportar em JSON.
- Incluir um tema neutro e um escuro com destaque `#d9b44a`.

## Restrições
- Projeto independente: sem roteiros, episódios, nomes de pessoas ou dados pessoais no
  código ou nos exemplos.
- Mapas e documentos sempre fictícios.
- Não publicar na web nem fazer commit ou push sem pedido.

## Entrega
- README com como usar e **como criar um efeito novo** (exemplo mínimo).
- Antes de codar, apresentar a estrutura de pastas e o formato da declaração de um
  efeito para aprovação.