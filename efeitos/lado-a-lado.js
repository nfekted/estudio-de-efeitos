// Lado a lado: duas colunas ("Nossa realidade" × "Realidade X"); a cada linha, o tema aparece
// no centro e os dois lados se revelam. O lado de cá pode ser riscado.
(function () {
  'use strict';

  Estudio.registrar({
    id: 'lado-a-lado',
    nome: 'Lado a lado',
    descricao: 'Duas colunas comparando realidades, linha por linha: tema no centro e cada lado se revela.',
    duracao: 10,

    controles: [
      { secao: 'Colunas' },
      { id: 'tituloEsq', tipo: 'texto', rotulo: 'Título da esquerda', padrao: 'NOSSA REALIDADE' },
      { id: 'tituloDir', tipo: 'texto', rotulo: 'Título da direita', padrao: 'REALIDADE 42' },
      {
        id: 'linhas', tipo: 'lista', rotulo: 'Linhas (entram nesta ordem)', max: 8,
        itens: [
          { id: 'tema', tipo: 'texto', rotulo: 'Tema (centro)', padrao: 'TEMA' },
          { id: 'esq', tipo: 'texto', rotulo: 'Esquerda', padrao: 'Isto' },
          { id: 'dir', tipo: 'texto', rotulo: 'Direita', padrao: 'Aquilo' },
          { id: 'imgEsq', tipo: 'imagem', rotulo: 'Imagem da esquerda (opcional)', padrao: null },
          { id: 'imgDir', tipo: 'imagem', rotulo: 'Imagem da direita (opcional)', padrao: null },
        ],
        padrao: [
          { tema: 'MOEDA', esq: 'Real', dir: 'Conchas', imgEsq: null, imgDir: null },
          { tema: 'TRANSPORTE', esq: 'Carro', dir: 'Balão', imgEsq: null, imgDir: null },
          { tema: 'CÉU', esq: 'Azul', dir: 'Verde', imgEsq: null, imgDir: null },
          { tema: 'SOL', esq: 'Um', dir: 'Dois', imgEsq: null, imgDir: null },
        ],
        ajuda: 'Textos curtos funcionam melhor; textos longos quebram em até duas linhas. Imagens não vão no link compartilhado.',
      },

      { secao: 'Animação' },
      { id: 'revelar', tipo: 'opcoes', rotulo: 'Como cada lado aparece', padrao: 'placa',
        opcoes: { placa: 'Placa que vira', datilografado: 'Datilografado', surgir: 'Surge do centro' } },
      { id: 'riscar', tipo: 'booleano', rotulo: 'Riscar o lado esquerdo antes de mostrar o direito', padrao: false },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.6, min: 0, max: 10, passo: 0.1, unidade: 's',
        ajuda: 'O ritmo das linhas se ajusta à duração do vídeo.' },
      { id: 'interferencia', tipo: 'booleano', rotulo: 'Interferência na divisória', padrao: true },

      { secao: 'Aparência' },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho do texto', padrao: 1, min: 0.6, max: 1.6, passo: 0.05, unidade: '×' },
      { id: 'corEsq', tipo: 'cor', rotulo: 'Lado esquerdo', padrao: 'tema:texto' },
      { id: 'corDir', tipo: 'cor', rotulo: 'Lado direito', padrao: 'tema:destaque' },
      { id: 'corTema', tipo: 'cor', rotulo: 'Tema e divisória', padrao: 'tema:textoSuave' },
      { id: 'corRisco', tipo: 'cor', rotulo: 'Risco', padrao: 'tema:alerta', visivelSe: p => p.riscar },
      { id: 'luz', tipo: 'numero', rotulo: 'Bordas escuras', padrao: 0.35, min: 0, max: 1, passo: 0.05 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const colW = w * 0.4;
      const xs = [w * 0.27, w * 0.73];
      const fTema = m * 0.036 * p.tamanho;
      const fValor = m * 0.068 * p.tamanho;
      const med = D.criarCanvas(4, 4).getContext('2d');

      // Valor: até duas linhas, encolhendo a fonte se precisar.
      const ajustar = txt => {
        let f = fValor, linhas;
        for (let i = 0; i < 10; i++) {
          med.font = D.fonte(f, tema.fontes.titulo, 600);
          linhas = D.quebrarLinhas(med, txt, colW);
          if (linhas.length <= 2 && linhas.every(l => med.measureText(l).width <= colW)) break;
          f *= 0.9;
        }
        med.font = D.fonte(f, tema.fontes.titulo, 600);
        return { f, linhas: linhas.slice(0, 2), larg: linhas.slice(0, 2).map(l => med.measureText(l).width) };
      };

      const topo = h * 0.2;
      let y = topo;
      const linhas = (p.linhas || []).filter(l => l.tema || l.esq || l.dir).map(l => {
        const imgs = [l.imgEsq, l.imgDir].map(im => (im && im.width ? im : null));
        const temImg = imgs.some(Boolean);
        const lados = [ajustar(String(l.esq || '')), ajustar(String(l.dir || ''))];
        const altValor = Math.max(...lados.map(v => v.linhas.length * v.f * 1.1));
        const imgS = temImg ? colW * 0.62 : 0;
        const linha = { tema: String(l.tema || ''), lados, imgs, imgS, y, yImg: y + fTema * 1.6, yValor: y + fTema * 1.6 + (temImg ? imgS + fValor * 0.35 : 0) };
        y = linha.yValor + altValor + fValor * 1.2;
        linha.fim = y;
        return linha;
      });
      // Com poucas linhas, o bloco desce para perto do meio da tela.
      const altura = y - topo;
      const sobra = h * 0.88 - topo - altura;
      const dy = sobra > 0 ? sobra * 0.4 : 0;
      linhas.forEach(l => { l.y += dy; l.yImg += dy; l.yValor += dy; l.fim += dy; });
      return { linhas, xs, colW, fTema, topo: topo + dy, fimConteudo: y + dy };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      D.fundo(ctx, tela, tema.cores.fundo);
      const { linhas, xs, colW, fTema, topo, fimConteudo } = cena;
      const n = linhas.length;
      const cores = [p.corEsq, p.corDir];

      // ---- Cronograma ----
      const t0 = p.inicio;
      const slot = n ? Math.max(0.8, (tela.duracao * 0.92 - t0) / n) : 1;
      const tLinha = i => t0 + i * slot;
      const tLado = (i, lado) => tLinha(i) + slot * (lado === 0 ? 0.15 : p.riscar ? 0.62 : 0.45);
      const durLado = Math.min(0.6, slot * 0.3);
      const tRisco = i => tLado(i, 0) + durLado + slot * 0.08;

      // ---- Rolagem: mantém a linha atual na tela ----
      let rolar = 0;
      const limite = h * 0.9;
      linhas.forEach((l, i) => {
        if (l.fim > limite) {
          const k = D.suave.entradaSaida(D.fase(t, tLinha(i) - 0.35, 0.5));
          rolar = Math.max(rolar, (l.fim - limite) * k);
        }
      });

      // ---- Títulos das colunas (fixos) ----
      const aCab = D.suave.saida(D.fase(t, 0, 0.6));
      ctx.save();
      ctx.globalAlpha = aCab;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      [p.tituloEsq, p.tituloDir].forEach((tt, lado) => {
        if (!tt) return;
        ctx.font = D.fonte(m * 0.05, tema.fontes.titulo, 600);
        ctx.fillStyle = cores[lado];
        ctx.fillText(tt, xs[lado], topo - m * 0.12, colW);
        ctx.fillRect(xs[lado] - colW * 0.35 * aCab, topo - m * 0.12 + m * 0.042, colW * 0.7 * aCab, Math.max(2, m * 0.005));
      });
      ctx.restore();

      // ---- Divisória ----
      const kDiv = D.suave.entradaSaida(D.fase(t, 0.2, 0.8));
      ctx.save();
      let dx = 0;
      if (p.interferencia) {
        // Saltos curtos de vez em quando.
        const q = Math.floor(t * 12);
        if (D.hash(q, 3, 9) > 0.86) dx = (D.hash(q, 4, 9) - 0.5) * m * 0.02;
      }
      ctx.strokeStyle = D.rgba(p.corTema, 0.6);
      ctx.lineWidth = Math.max(2, m * 0.003);
      ctx.beginPath();
      ctx.moveTo(w / 2 + dx, topo - m * 0.04);
      const fimDiv = Math.min(h * 0.93, fimConteudo - m * 0.04);
      ctx.lineTo(w / 2 + dx, topo - m * 0.04 + (fimDiv - topo + m * 0.04) * kDiv);
      ctx.stroke();
      if (dx) {
        ctx.strokeStyle = D.rgba(p.corDir, 0.5);
        ctx.beginPath(); ctx.moveTo(w / 2 - dx * 1.5, topo); ctx.lineTo(w / 2 - dx * 1.5, fimDiv); ctx.stroke();
      }
      ctx.restore();

      // ---- Linhas ----
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topo - m * 0.035, w, h);
      ctx.clip();
      ctx.translate(0, -rolar);
      linhas.forEach((l, i) => {
        // Linhas que já subiram para baixo dos títulos somem.
        const aRol = D.limitar((l.yValor - rolar - topo) / (m * 0.06), 0, 1);
        if (aRol <= 0) return;
        // Tema no centro, com tracinhos para os lados.
        const aT = D.suave.saida(D.fase(t, tLinha(i), 0.35));
        if (aT <= 0) return;
        ctx.save();
        ctx.globalAlpha = aT * aRol;
        ctx.font = D.fonte(fTema, tema.fontes.mono, 700);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(l.tema).width + fTema * 1.2;
        ctx.fillStyle = tema.cores.fundo;
        ctx.fillRect(w / 2 - tw / 2, l.y - fTema * 0.8, tw, fTema * 1.6);
        ctx.fillStyle = p.corTema;
        ctx.fillText(l.tema, w / 2, l.y);
        const tr = (colW * 0.9 - tw / 2) * D.suave.entradaSaida(D.fase(t, tLinha(i) + 0.1, 0.5));
        ctx.globalAlpha = aT * 0.5 * aRol;
        ctx.fillRect(w / 2 - tw / 2 - tr, l.y, tr, Math.max(1.5, m * 0.002));
        ctx.fillRect(w / 2 + tw / 2, l.y, tr, Math.max(1.5, m * 0.002));
        ctx.restore();

        // Os dois lados.
        [0, 1].forEach(lado => {
          const k = D.fase(t, tLado(i, lado), durLado);
          if (k <= 0) return;
          const v = l.lados[lado], x = xs[lado], img = l.imgs[lado];
          ctx.save();
          let alfa = 1, sy = 1, desl = 0, chars = Infinity;
          if (p.revelar === 'placa') { sy = Math.max(0.02, D.suave.saidaVolta(k)); alfa = Math.min(1, k * 3); }
          else if (p.revelar === 'surgir') { alfa = D.suave.saida(k); desl = (lado === 0 ? 1 : -1) * (1 - D.suave.saida(k)) * m * 0.08; }
          else chars = Math.floor(k * (v.linhas.join('').length + 1));
          // Lado riscado fica apagado.
          const riscado = p.riscar && lado === 0 ? D.fase(t, tRisco(i), 0.35) : 0;
          ctx.globalAlpha = alfa * (1 - riscado * 0.45) * aRol;
          ctx.translate(x + desl, 0);

          if (img && l.imgS) {
            const s = l.imgS, yi = l.yImg;
            ctx.save();
            ctx.translate(0, yi + s / 2);
            ctx.scale(1, p.revelar === 'placa' ? sy : 1);
            const esc = Math.max(s / img.width, s / img.height);
            ctx.beginPath(); ctx.rect(-s / 2, -s / 2, s, s); ctx.clip();
            if (p.revelar === 'datilografado') ctx.globalAlpha *= D.suave.saida(k);
            ctx.drawImage(img, -img.width * esc / 2, -img.height * esc / 2, img.width * esc, img.height * esc);
            ctx.restore();
            ctx.strokeStyle = cores[lado];
            ctx.lineWidth = Math.max(2, m * 0.004);
            ctx.strokeRect(-s / 2, yi, s, s * (p.revelar === 'placa' ? 1 : 1));
          }

          ctx.font = D.fonte(v.f, tema.fontes.titulo, 600);
          ctx.fillStyle = cores[lado];
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          let resta = chars;
          v.linhas.forEach((txt, j) => {
            const y = l.yValor + j * v.f * 1.1;
            const mostra = chars === Infinity ? txt : txt.slice(0, Math.max(0, resta));
            resta -= txt.length;
            ctx.save();
            ctx.translate(0, y + v.f * 0.5);
            ctx.scale(1, sy);
            ctx.fillText(mostra, chars === Infinity ? 0 : -(ctx.measureText(txt).width - ctx.measureText(mostra).width) / 2, -v.f * 0.5);
            ctx.restore();
          });
          ctx.restore();

          // Risco por cima do lado esquerdo.
          if (riscado > 0) {
            ctx.save();
            ctx.strokeStyle = p.corRisco;
            ctx.lineWidth = Math.max(3, v.f * 0.09);
            ctx.lineCap = 'round';
            v.linhas.forEach((txt, j) => {
              const y = l.yValor + j * v.f * 1.1 + v.f * 0.52;
              const lw = v.larg[j] + v.f * 0.3;
              const kk = D.suave.entradaSaida(D.limitar(riscado * v.linhas.length - j, 0, 1));
              ctx.beginPath();
              ctx.moveTo(x - lw / 2, y + v.f * 0.06);
              ctx.lineTo(x - lw / 2 + lw * kk, y - v.f * 0.06 * (2 * kk - 1));
              ctx.stroke();
            });
            ctx.restore();
          }
        });
      });
      ctx.restore();

      if (!tela.transparente) {
        D.vinheta(ctx, tela, p.luz, '#000000');
        D.grao(ctx, tela, p.grao, t);
      }
    },
  });
})();
