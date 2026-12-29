// Pausa de fita: símbolo de pause e faixas de ruído de videocassete, para pôr por cima de um quadro congelado.
(function () {
  'use strict';

  Estudio.registrar({
    id: 'pausa-fita',
    nome: 'Pausa de fita',
    descricao: 'Símbolo de pause piscando e faixas de ruído. Exporte com fundo transparente, sobre o quadro congelado.',
    duracao: 1.2,

    controles: [
      { secao: 'Símbolo' },
      { id: 'texto', tipo: 'texto', rotulo: 'Texto', padrao: 'PAUSA' },
      { id: 'piscar', tipo: 'booleano', rotulo: 'Piscar', padrao: true },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho', padrao: 1, min: 0.5, max: 1.8, passo: 0.05, unidade: '×' },

      { secao: 'Ruído' },
      { id: 'faixas', tipo: 'numero', rotulo: 'Faixas de ruído', padrao: 0.7, min: 0, max: 1, passo: 0.05 },
      { id: 'linhas', tipo: 'numero', rotulo: 'Linhas de varredura', padrao: 0.35, min: 0, max: 1, passo: 0.05 },

      { secao: 'Cores' },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Símbolo e texto', padrao: '#ffffff' },
    ],

    desenhar({ ctx, t, p, tela, tema, rnd, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      if (!tela.transparente) D.fundo(ctx, tela, tema.cores.fundo);

      // Linhas de varredura fixas.
      ctx.fillStyle = 'rgba(0,0,0,' + (0.5 * p.linhas) + ')';
      for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

      // Faixas de ruído: tremem no lugar, como fita parada. O quadro muda 15 vezes por segundo.
      const q = Math.floor(t * 15);
      const acaso = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + q * 74.7) * 43758.5453; return s - Math.floor(s); };
      [[0.16, 0.035], [0.63, 0.012], [0.87, 0.075]].forEach(([pos, alt], k) => {
        const y0 = h * pos + (acaso(k, 1) - 0.5) * h * 0.012;
        const alturaFaixa = h * alt;
        for (let y = 0; y < alturaFaixa; y += 4) {
          const forca = Math.sin((y / alturaFaixa) * Math.PI);
          let x = -acaso(k, y) * 40;
          let j = 0;
          while (x < w) {
            const comp = 6 + acaso(y + k * 977, j) * 70;
            const luz = 110 + Math.floor(acaso(j, y + k) * 145);
            ctx.fillStyle = 'rgba(' + luz + ',' + luz + ',' + luz + ',' + (p.faixas * forca * acaso(j + 3, y)) + ')';
            ctx.fillRect(x, y0 + y, comp, 3);
            x += comp;
            j++;
          }
        }
      });

      // Símbolo ❚❚ e texto no canto de cima.
      if (p.piscar && Math.floor(t * 3.2) % 2 === 1) return;
      const s = m * 0.075 * p.tamanho;
      const x = w * 0.08, y = h * 0.085;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowOffsetX = s * 0.08;
      ctx.shadowOffsetY = s * 0.08;
      ctx.fillStyle = p.corTexto;
      ctx.fillRect(x, y, s * 0.3, s);
      ctx.fillRect(x + s * 0.5, y, s * 0.3, s);
      ctx.font = D.fonte(s * 1.05, tema.fontes.mono, 700);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.texto || ''), x + s * 1.2, y + s * 0.55);
      ctx.restore();
    },
  });
})();
