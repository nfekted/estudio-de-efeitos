// Medidor de ameaça: barras sobem até o nível de cada item e, no fim, aparece a classificação.
(function () {
  'use strict';

  Estudio.registrar({
    id: 'medidor',
    nome: 'Medidor de ameaça',
    descricao: 'Barras sobem até o nível e a classificação aparece no fim.',
    duracao: 7,

    controles: [
      { secao: 'Itens' },
      { id: 'titulo', tipo: 'texto', rotulo: 'Título', padrao: 'AVALIAÇÃO DE RISCO' },
      {
        id: 'barras', tipo: 'lista', rotulo: 'Barras (nome e nível)', max: 8,
        itens: [
          { id: 'nome', tipo: 'texto', rotulo: 'Nome', padrao: 'Item' },
          { id: 'nivel', tipo: 'numero', rotulo: 'Nível', padrao: 5, min: 0, max: 100, passo: 0.5 },
        ],
        padrao: [
          { nome: 'Contenção', nivel: 3 },
          { nome: 'Ameaça', nivel: 9 },
          { nome: 'Alcance', nivel: 6 },
        ],
      },
      { id: 'maximo', tipo: 'inteiro', rotulo: 'Nível máximo', padrao: 10, min: 1, max: 100,
        ajuda: 'O nível de cada barra é contado nesta escala.' },
      { id: 'classificacao', tipo: 'texto', rotulo: 'Classificação final', padrao: 'NÍVEL: ALTO' },

      { secao: 'Estilo' },
      { id: 'estilo', tipo: 'opcoes', rotulo: 'Estilo', padrao: 'segmentos',
        opcoes: { segmentos: 'Segmentos (tipo LED)', continua: 'Barra contínua', mostrador: 'Mostrador de ponteiro' } },
      { id: 'disposicao', tipo: 'opcoes', rotulo: 'Disposição', padrao: 'auto', visivelSe: p => p.estilo !== 'mostrador',
        opcoes: { auto: 'Automática', colunas: 'Colunas (sobem)', linhas: 'Linhas (avançam para a direita)' } },
      { id: 'numeros', tipo: 'opcoes', rotulo: 'Número na barra', padrao: 'fracao',
        opcoes: { nenhum: 'Nenhum', nivel: 'Nível (7)', fracao: 'Fração (7/10)', percentual: 'Percentual (70%)' } },
      { id: 'grade', tipo: 'booleano', rotulo: 'Escala de fundo', padrao: true, visivelSe: p => p.estilo !== 'mostrador' },
      { id: 'estiloClass', tipo: 'opcoes', rotulo: 'Classificação aparece como', padrao: 'carimbo',
        opcoes: { carimbo: 'Carimbo', faixa: 'Faixa de alerta', piscando: 'Texto piscando', nenhum: 'Não mostrar' } },
      { id: 'alarme', tipo: 'booleano', rotulo: 'Bordas pulsando em alerta no fim', padrao: false },

      { secao: 'Animação' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Primeira barra em', padrao: 0.6, min: 0, max: 10, passo: 0.1, unidade: 's' },
      { id: 'intervalo', tipo: 'numero', rotulo: 'Intervalo entre barras', padrao: 0.5, min: 0, max: 3, passo: 0.05, unidade: 's' },
      { id: 'subida', tipo: 'numero', rotulo: 'Tempo de subida', padrao: 1.6, min: 0.2, max: 6, passo: 0.1, unidade: 's' },
      { id: 'curva', tipo: 'opcoes', rotulo: 'Movimento', padrao: 'saida',
        opcoes: { saida: 'Suave', volta: 'Passa um pouco e volta', trancos: 'Sobe aos trancos' } },
      { id: 'oscilar', tipo: 'booleano', rotulo: 'Oscilar levemente depois de subir', padrao: true },

      { secao: 'Cores' },
      { id: 'faixas', tipo: 'booleano', rotulo: 'Cor muda com o nível (baixo, médio, alto)', padrao: true },
      { id: 'corBaixo', tipo: 'cor', rotulo: 'Nível baixo', padrao: 'tema:secundaria', visivelSe: p => p.faixas },
      { id: 'corMedio', tipo: 'cor', rotulo: 'Nível médio (ou cor única)', padrao: 'tema:destaque' },
      { id: 'corAlto', tipo: 'cor', rotulo: 'Nível alto', padrao: 'tema:alerta', visivelSe: p => p.faixas },
      { id: 'corClass', tipo: 'cor', rotulo: 'Classificação', padrao: 'tema:alerta' },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Textos', padrao: 'tema:texto' },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, rnd, tela, tema, D }) {
      const barras = (p.barras || []).filter(b => b.nome || b.nivel);
      const m = Math.min(tela.largura, tela.altura);
      // Carimbo da classificação pré-desenhado, com falhas de tinta.
      let carimbo = null;
      if (p.estiloClass === 'carimbo' && p.classificacao) {
        const k = 2, f = m * 0.075 * k;
        const med = D.criarCanvas(4, 4).getContext('2d');
        med.font = D.fonte(f, tema.fontes.titulo, 700);
        const tw = med.measureText(p.classificacao).width;
        const cw = tw + f * 1.2, ch = f * 1.7, borda = f * 0.12;
        const cv = D.criarCanvas(cw + borda * 2, ch + borda * 2);
        const g = cv.getContext('2d');
        g.strokeStyle = g.fillStyle = p.corClass;
        g.lineWidth = borda;
        D.retArredondado(g, borda, borda, cw, ch, f * 0.15); g.stroke();
        g.lineWidth = borda * 0.4;
        D.retArredondado(g, borda * 2.6, borda * 2.6, cw - borda * 3.2, ch - borda * 3.2, f * 0.08); g.stroke();
        g.font = med.font; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(p.classificacao, cv.width / 2, cv.height / 2 + f * 0.05);
        g.globalCompositeOperation = 'destination-out';
        g.globalAlpha = 0.5;
        g.fillStyle = g.createPattern(D.texturaRuido(128, 5), 'repeat');
        g.fillRect(0, 0, cv.width, cv.height);
        g.globalAlpha = 1;
        const rc = rnd.filho('carimbo');
        for (let i = 0; i < 30; i++) {
          g.fillStyle = 'rgba(0,0,0,' + rc.entre(0.2, 0.7).toFixed(2) + ')';
          g.beginPath(); g.arc(rc() * cv.width, rc() * cv.height, rc.entre(0.02, 0.1) * f, 0, D.TAU); g.fill();
        }
        carimbo = { cv, k, angulo: rnd.filho('angulo').entre(-9, -4) };
      }
      return { barras, carimbo };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const barras = cena.barras, n = barras.length;
      const max = Math.max(1, p.maximo);
      D.fundo(ctx, tela, tema.cores.fundo);

      // ---- Título ----
      const aTit = D.suave.saida(D.fase(t, 0, 0.6));
      const yTit = h * (tela.vertical ? 0.15 : 0.13);
      if (p.titulo) {
        ctx.save();
        ctx.globalAlpha = aTit;
        ctx.fillStyle = p.corTexto;
        ctx.font = D.fonte(m * 0.065, tema.fontes.titulo, 600);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        const largura = Math.min(ctx.measureText(p.titulo).width, w * 0.88);
        ctx.fillText(p.titulo, w / 2, yTit + (1 - aTit) * 20, w * 0.88);
        ctx.fillStyle = p.corMedio;
        ctx.fillRect(w / 2 - largura / 2, yTit + m * 0.025, largura * aTit, m * 0.005);
        ctx.restore();
      }
      if (!n) {
        ctx.fillStyle = p.corTexto;
        ctx.font = D.fonte(m * 0.04, tema.fontes.texto);
        ctx.textAlign = 'center';
        ctx.fillText('Adicione barras no painel.', w / 2, h / 2);
        return;
      }

      // ---- Cronograma ----
      const curva = {
        saida: k => D.suave.saida(k),
        volta: k => D.suave.saidaVolta(k),
        trancos: (k, i) => {
          // Degraus com pausas curtas, sempre chegando a 1.
          const passos = 5, q = k * passos, b = Math.floor(q), f = q - b;
          const deg = (b + D.suave.entradaSaida(D.limitar(f * 1.8, 0, 1))) / passos;
          return Math.min(1, deg + (D.hash(b, i, 4) - 0.5) * 0.05 * (1 - k));
        },
      }[p.curva] || (k => D.suave.saida(k));
      const fimBarras = p.inicio + (n - 1) * p.intervalo + p.subida;
      const fracao = i => {
        const alvo = D.limitar((Number(barras[i].nivel) || 0) / max, 0, 1);
        const ini = p.inicio + i * p.intervalo;
        const k = D.fase(t, ini, p.subida);
        let f = alvo * curva(k, i);
        if (p.oscilar && k >= 1) f += Math.sin((t - ini - p.subida) * 5 + i * 1.7) * 0.012 * Math.min(1, (t - ini - p.subida) * 2);
        return D.limitar(f, 0, 1.08);
      };
      const corDe = f => {
        if (!p.faixas) return p.corMedio;
        if (f < 0.35) return p.corBaixo;
        if (f < 0.45) return D.misturar(p.corBaixo, p.corMedio, (f - 0.35) / 0.1);
        if (f < 0.65) return p.corMedio;
        if (f < 0.75) return D.misturar(p.corMedio, p.corAlto, (f - 0.65) / 0.1);
        return p.corAlto;
      };
      const textoValor = f => {
        const v = f * max;
        if (p.numeros === 'nivel') return String(Math.round(v));
        if (p.numeros === 'fracao') return Math.round(v) + '/' + max;
        if (p.numeros === 'percentual') return Math.round(f * 100) + '%';
        return '';
      };

      // ---- Área das barras ----
      const area = { x0: w * 0.1, x1: w * 0.9, y0: h * (tela.vertical ? 0.24 : 0.25), y1: h * (tela.vertical ? 0.74 : 0.72) };
      const trilho = D.rgba(p.corTexto, 0.08);
      const fLabel = m * 0.036, fValor = m * 0.045;
      ctx.save();
      ctx.globalAlpha = aTit;

      if (p.estilo === 'mostrador') {
        // Grade que deixa o maior raio possível.
        const AW = area.x1 - area.x0, AH = area.y1 - area.y0;
        let melhor = null;
        for (let cols = 1; cols <= n; cols++) {
          const rows = Math.ceil(n / cols);
          const R = Math.min(AW / cols * 0.4, AH / rows * 0.5);
          if (!melhor || R > melhor.R) melhor = { cols, rows, R };
        }
        const { cols, rows, R } = melhor;
        for (let i = 0; i < n; i++) {
          const r = Math.floor(i / cols), c = i % cols;
          const naLinha = Math.min(cols, n - r * cols);
          const cx = w / 2 + (c - (naLinha - 1) / 2) * (AW / cols);
          const cy = area.y0 + (r + 0.62) * (AH / rows);
          mostrador(ctx, D, cx, cy, R, fracao(i), barras[i].nome, textoValor, corDe, trilho, p, tema, m);
        }
      } else {
        const colunas = p.disposicao === 'colunas' || (p.disposicao === 'auto' && n <= (tela.vertical ? 4 : 6));
        const S = max <= 20 ? max : 20;
        if (colunas) {
          const larguraCelula = (area.x1 - area.x0) / n;
          const bw = Math.min(larguraCelula * 0.5, m * 0.16);
          const yT = area.y0 + fValor * 1.6, yB = area.y1;
          const comp = yB - yT;
          if (p.grade) escala(ctx, D, area.x0 - m * 0.02, area.x1, yT, yB, max, true, p, tema, m);
          for (let i = 0; i < n; i++) {
            const cx = area.x0 + larguraCelula * (i + 0.5);
            const f = fracao(i);
            const x = cx - bw / 2;
            barra(ctx, D, { x, y: yT, comp, esp: bw, vertical: true }, f, S, p, corDe, trilho, m);
            // Valor acima do preenchimento.
            if (p.numeros !== 'nenhum') {
              ctx.fillStyle = f > 0 ? corDe(f) : D.rgba(p.corTexto, 0.4);
              ctx.font = D.fonte(fValor, tema.fontes.mono, 700);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'alphabetic';
              ctx.fillText(textoValor(f), cx, yB - comp * Math.min(1, f) - m * 0.02);
            }
            ctx.fillStyle = p.corTexto;
            ctx.font = D.fonte(fLabel, tema.fontes.texto, 600);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            D.textoQuebrado(ctx, String(barras[i].nome || '').toUpperCase(), cx, yB + m * 0.03, larguraCelula * 0.94, fLabel * 1.2, 2);
          }
        } else {
          const alturaCelula = (area.y1 - area.y0) / n;
          const bh = Math.min(alturaCelula * 0.38, m * 0.07);
          const xL = area.x0, xR = area.x1 - (p.numeros !== 'nenhum' ? m * 0.16 : 0);
          if (p.grade) escala(ctx, D, xL, xR, area.y0, area.y1, max, false, p, tema, m);
          for (let i = 0; i < n; i++) {
            const cy = area.y0 + alturaCelula * (i + 0.6);
            const f = fracao(i);
            barra(ctx, D, { x: xL, y: cy - bh / 2, comp: xR - xL, esp: bh, vertical: false }, f, S, p, corDe, trilho, m);
            ctx.fillStyle = p.corTexto;
            ctx.font = D.fonte(fLabel, tema.fontes.texto, 600);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText(String(barras[i].nome || '').toUpperCase(), xL, cy - bh / 2 - m * 0.015, xR - xL);
            if (p.numeros !== 'nenhum') {
              ctx.fillStyle = f > 0 ? corDe(f) : D.rgba(p.corTexto, 0.4);
              ctx.font = D.fonte(fValor, tema.fontes.mono, 700);
              ctx.textBaseline = 'middle';
              ctx.fillText(textoValor(f), xR + m * 0.03, cy);
            }
          }
        }
      }
      ctx.restore();

      // ---- Classificação ----
      const tClass = fimBarras + 0.35;
      const yClass = h * (tela.vertical ? 0.86 : 0.88);
      if (p.alarme && t > tClass) {
        const a = 0.35 + 0.35 * Math.sin((t - tClass) * 6);
        ctx.save();
        ctx.globalAlpha = D.fase(t, tClass, 0.3);
        D.vinheta(ctx, tela, a, p.corClass);
        ctx.restore();
      }
      if (p.classificacao && p.estiloClass !== 'nenhum' && t >= tClass) {
        const k = D.fase(t, tClass, 0.25);
        ctx.save();
        if (p.estiloClass === 'carimbo' && cena.carimbo) {
          const c = cena.carimbo;
          const esc = D.lerp(1.8, 1, D.suave.entrada(k));
          const caber = Math.min(1, (w * 0.86) / (c.cv.width / c.k));
          ctx.translate(w / 2, yClass);
          ctx.rotate(c.angulo * Math.PI / 180);
          ctx.scale(esc * caber / c.k, esc * caber / c.k);
          ctx.globalAlpha = 0.92 * D.limitar(k * 1.5, 0, 1);
          ctx.drawImage(c.cv, -c.cv.width / 2, -c.cv.height / 2);
        } else if (p.estiloClass === 'faixa') {
          const e = D.suave.saida(D.fase(t, tClass, 0.45));
          const fh = m * 0.11;
          ctx.fillStyle = p.corClass;
          ctx.fillRect(0, yClass - fh / 2, w * e, fh);
          // Listras de advertência nas bordas da faixa.
          ctx.save();
          ctx.beginPath(); ctx.rect(0, yClass - fh / 2, w * e, fh); ctx.clip();
          ctx.fillStyle = D.rgba('#000000', 0.25);
          const passo = fh * 0.5;
          for (let x = -fh; x < w + fh; x += passo * 2) {
            for (const yy of [yClass - fh / 2, yClass + fh / 2 - fh * 0.14]) {
              ctx.beginPath();
              ctx.moveTo(x, yy + fh * 0.14); ctx.lineTo(x + passo, yy + fh * 0.14);
              ctx.lineTo(x + passo + fh * 0.14, yy); ctx.lineTo(x + fh * 0.14, yy);
              ctx.fill();
            }
          }
          ctx.restore();
          ctx.globalAlpha = D.fase(t, tClass + 0.25, 0.2);
          ctx.fillStyle = D.contraste(p.corClass);
          ctx.font = D.fonte(fh * 0.5, tema.fontes.titulo, 700);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.classificacao, w / 2, yClass + fh * 0.03, w * 0.9);
        } else if (p.estiloClass === 'piscando') {
          const tt = t - tClass;
          const ligado = tt > 1.2 || Math.floor(tt * 5) % 2 === 0;
          if (ligado) {
            ctx.fillStyle = p.corClass;
            ctx.shadowColor = p.corClass;
            ctx.shadowBlur = m * 0.03;
            ctx.font = D.fonte(m * 0.07, tema.fontes.titulo, 700);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const tw = Math.min(ctx.measureText(p.classificacao).width, w * 0.8);
            ctx.fillText(p.classificacao, w / 2, yClass, w * 0.8);
            ctx.strokeStyle = p.corClass;
            ctx.lineWidth = m * 0.005;
            ctx.strokeRect(w / 2 - tw / 2 - m * 0.04, yClass - m * 0.06, tw + m * 0.08, m * 0.12);
          }
        }
        ctx.restore();
      }

      if (!tela.transparente) D.grao(ctx, tela, p.grao, t);
    },
  });

  // Trilho e preenchimento de uma barra (contínua ou em segmentos).
  function barra(ctx, D, g, f, S, p, corDe, trilho, m) {
    const { x, y, comp, esp, vertical } = g;
    // Retângulo de um trecho [a, b] (0..1) ao longo da barra.
    const trecho = (a, b) => (vertical ? [x, y + comp * (1 - b), esp, comp * (b - a)] : [x + comp * a, y, comp * (b - a), esp]);
    if (p.estilo === 'segmentos') {
      const folga = 0.18 / S;
      for (let s = 0; s < S; s++) {
        const a = s / S, b = (s + 1) / S;
        const aceso = D.limitar((f - a) * S, 0, 1);
        const r = trecho(a + folga / 2, b - folga / 2);
        ctx.fillStyle = trilho;
        ctx.fillRect(r[0], r[1], r[2], r[3]);
        if (aceso > 0) {
          const cor = corDe((a + b) / 2);
          ctx.save();
          ctx.globalAlpha *= aceso;
          ctx.fillStyle = cor;
          ctx.shadowColor = cor;
          ctx.shadowBlur = m * 0.015;
          ctx.fillRect(r[0], r[1], r[2], r[3]);
          ctx.restore();
        }
      }
    } else {
      const r0 = trecho(0, 1);
      ctx.fillStyle = trilho;
      ctx.fillRect(r0[0], r0[1], r0[2], r0[3]);
      if (f > 0) {
        const r = trecho(0, Math.min(1, f));
        ctx.save();
        if (p.faixas) {
          const gr = vertical ? ctx.createLinearGradient(0, y + comp, 0, y) : ctx.createLinearGradient(x, 0, x + comp, 0);
          [0, 0.35, 0.45, 0.65, 0.75, 1].forEach(s => gr.addColorStop(s, corDe(s)));
          ctx.fillStyle = gr;
        } else ctx.fillStyle = p.corMedio;
        ctx.shadowColor = corDe(f);
        ctx.shadowBlur = m * 0.02;
        ctx.fillRect(r[0], r[1], r[2], r[3]);
        // Ponta mais clara.
        ctx.fillStyle = D.misturar(corDe(f), '#ffffff', 0.5);
        const pt = m * 0.006;
        if (vertical) ctx.fillRect(x, r[1], esp, pt); else ctx.fillRect(r[0] + r[2] - pt, y, pt, esp);
        ctx.restore();
      }
    }
  }

  // Linhas de referência com a numeração da escala.
  function escala(ctx, D, a0, a1, b0, b1, max, vertical, p, tema, m) {
    const passos = max <= 10 ? max : (max % 5 === 0 && max <= 50 ? max / 5 : 10);
    ctx.save();
    ctx.strokeStyle = D.rgba(p.corTexto, 0.1);
    ctx.fillStyle = D.rgba(p.corTexto, 0.35);
    ctx.lineWidth = Math.max(1, m * 0.0015);
    ctx.font = D.fonte(m * 0.022, tema.fontes.mono, 400);
    ctx.setLineDash([m * 0.006, m * 0.008]);
    for (let i = 0; i <= passos; i++) {
      const k = i / passos;
      const rot = String(Math.round(k * max));
      ctx.beginPath();
      if (vertical) {
        const y = b1 - (b1 - b0) * k;
        ctx.moveTo(a0, y); ctx.lineTo(a1, y); ctx.stroke();
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText(rot, a0 - m * 0.012, y);
      } else {
        const x = a0 + (a1 - a0) * k;
        ctx.moveTo(x, b0); ctx.lineTo(x, b1); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(rot, x, b1 + m * 0.01);
      }
    }
    ctx.restore();
  }

  // Mostrador semicircular com ponteiro.
  function mostrador(ctx, D, cx, cy, R, f, nome, textoValor, corDe, trilho, p, tema, m) {
    const esp = R * 0.16;
    const ang = k => Math.PI + Math.PI * D.limitar(k, 0, 1.04);
    ctx.save();
    ctx.lineWidth = esp;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = trilho;
    ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, D.TAU); ctx.stroke();
    // Faixas de cor em tom fraco.
    if (p.faixas) {
      [[0, 0.4], [0.4, 0.7], [0.7, 1]].forEach(([a, b]) => {
        ctx.strokeStyle = D.rgba(corDe((a + b) / 2), 0.18);
        ctx.beginPath(); ctx.arc(cx, cy, R, ang(a) + 0.01, ang(b) - 0.01); ctx.stroke();
      });
    }
    if (f > 0) {
      ctx.strokeStyle = corDe(f);
      ctx.shadowColor = corDe(f);
      ctx.shadowBlur = m * 0.02;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, ang(f)); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    // Marcas.
    ctx.strokeStyle = D.rgba(p.corTexto, 0.4);
    ctx.lineWidth = Math.max(1, m * 0.003);
    for (let i = 0; i <= 10; i++) {
      const a = ang(i / 10), r1 = R - esp * 0.75, r2 = R - esp * (i % 5 === 0 ? 1.4 : 1.05);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
    }
    // Ponteiro.
    const a = ang(f);
    ctx.strokeStyle = p.corTexto;
    ctx.lineWidth = R * 0.03;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78); ctx.stroke();
    ctx.fillStyle = p.corTexto;
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.06, 0, D.TAU); ctx.fill();
    // Textos abaixo do eixo, longe do ponteiro.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let y = cy + R * 0.14;
    if (p.numeros !== 'nenhum') {
      ctx.fillStyle = f > 0 ? corDe(f) : D.rgba(p.corTexto, 0.4);
      ctx.font = D.fonte(R * 0.22, tema.fontes.mono, 700);
      ctx.fillText(textoValor(f), cx, y);
      y += R * 0.3;
    }
    ctx.fillStyle = p.corTexto;
    ctx.font = D.fonte(Math.min(R * 0.15, m * 0.04), tema.fontes.texto, 600);
    ctx.fillText(String(nome || '').toUpperCase(), cx, y, R * 2.2);
    ctx.restore();
  }
})();
