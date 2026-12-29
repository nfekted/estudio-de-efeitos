// Ferramenta opcional (Node.js): gera fontes.css com as fontes embutidas em base64.
// Embutir evita o bloqueio de fontes que alguns navegadores aplicam a arquivos abertos via file://.
// Uso, dentro desta pasta:  node gerar-css.js
// Para incluir uma fonte nova: coloque o .ttf aqui, acrescente uma linha na lista abaixo,
// rode o comando e registre o nome em FONTES (nucleo/desenho.js).
const fs = require('fs');
const path = require('path');

const lista = [
  { familia: 'Special Elite', arquivo: 'SpecialElite-Regular.ttf', peso: '400' },
  { familia: 'IBM Plex Mono', arquivo: 'IBMPlexMono-Regular.ttf', peso: '400' },
  { familia: 'IBM Plex Mono', arquivo: 'IBMPlexMono-Bold.ttf', peso: '700' },
  { familia: 'Oswald', arquivo: 'Oswald.ttf', peso: '200 700' },
];

let css = '/* Gerado por gerar-css.js. Não edite à mão. Licenças: LICENCA-*.txt */\n';
for (const f of lista) {
  const dados = fs.readFileSync(path.join(__dirname, f.arquivo)).toString('base64');
  css += `@font-face{font-family:"${f.familia}";font-weight:${f.peso};font-style:normal;` +
    `font-display:block;src:url(data:font/ttf;base64,${dados}) format("truetype");}\n`;
}
fs.writeFileSync(path.join(__dirname, 'fontes.css'), css);
console.log('fontes.css gerado:', (css.length / 1024).toFixed(0), 'KB');
