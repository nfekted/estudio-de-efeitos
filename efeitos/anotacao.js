// Anotacao a mao: folha de bloco no alto da tela, com linhas sendo escritas. Sobreposicao (fundo transparente).
(function () {
  'use strict';
  const LETRA = '"Ink Free", "Segoe Print", cursive';

  Estudio.registrar({
    id: 'anotacao',
    nome: 'Anotação à mão',
    descricao: 'Folha de bloco no alto, com as regras sendo escritas.',
    duracao: 6,
    controles: [
      { secao: 'Conteúdo' },
      { id: 'titulo', tipo: 'texto', rotulo: 'Título', padrao: 'ANOTAÇÕES' },
      { id: 'linhas', tipo: 'textoLongo', rotulo: 'Linhas', padrao: '1. Cuidado com as portas', linhas: 4,
        ajuda: '"= " no começo: já está escrita. As outras são escritas a partir de "Começa em".' },
      { secao: 'Animação' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.3, min: 0, max: 20, passo: 0.1, unidade: 's' },
      { id: 'velocidade', tipo: 'numero', rotulo: 'Velocidade', padrao: 18, min: 4, max: 60, passo: 1, unidade: 'letras/s' },
    ],
    preparar() { return {}; },
    desenhar({ ctx, t, p, tela, D }) {
      const w = tela.largura, h = tela.altura;
      const x = w * 0.07, lw = w * 0.86, y = h * 0.075;
      const f = w * 0.056, lh = f * 1.55;
      const med = ctx;
      med.font = `700 ${f}px ${LETRA}`;
      const linhas = [];
      String(p.linhas || '').split('\n').filter(l => l.trim()).forEach(bruta => {
        const pronta = bruta.startsWith('= ');
        let atual = '';
        (pronta ? bruta.slice(2) : bruta).split(/\s+/).forEach(pal => {
          const teste = atual ? atual + ' ' + pal : pal;
          if (atual && med.measureText(teste).width > lw * 0.86) { linhas.push({ txt: atual, pronta }); atual = '    ' + pal; }
          else atual = teste;
        });
        linhas.push({ txt: atual, pronta });
      });
      const alt = lh * (linhas.length + 1.5);
      ctx.save();
      ctx.translate(w / 2, y + alt / 2);
      ctx.rotate(-0.018);
      ctx.translate(-w / 2, -(y + alt / 2));
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = w * 0.03;
      ctx.shadowOffsetY = w * 0.012;
      ctx.fillStyle = '#e9dfc4';
      ctx.fillRect(x, y, lw, alt);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(70,110,160,0.35)';
      for (let i = 1; i <= linhas.length; i++) ctx.fillRect(x, y + lh * (i + 1) + f * 0.22, lw, 2);
      ctx.fillStyle = '#8a2f28';
      ctx.textBaseline = 'alphabetic';
      ctx.font = `700 ${f * 0.62}px ${LETRA}`;
      ctx.fillText(p.titulo, x + lw * 0.06, y + lh * 0.85);
      ctx.fillStyle = '#1c2340';
      ctx.font = `700 ${f}px ${LETRA}`;
      let resta = Math.floor(Math.max(0, t - p.inicio) * p.velocidade);
      linhas.forEach((l, i) => {
        let n = l.txt.length;
        if (!l.pronta) { n = Math.min(n, resta); resta -= n; }
        ctx.fillText(l.txt.slice(0, n), x + lw * 0.06, y + lh * (i + 2));
      });
      ctx.restore();
    },
  });
})();
