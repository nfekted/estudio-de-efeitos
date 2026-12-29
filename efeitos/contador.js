// Contador: o número sobe ou desce até o valor final (rolagem, placas, digital ou simples).
(function () {
  'use strict';

  // Segmentos acesos de cada algarismo no mostrador digital (ordem a b c d e f g).
  const SEGMENTOS = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];

  Estudio.registrar({
    id: 'contador',
    nome: 'Contador',
    descricao: 'Números sobem ou descem até o valor final.',
    duracao: 6,

    controles: [
      { secao: 'Número' },
      { id: 'inicial', tipo: 'numero', rotulo: 'Valor inicial', padrao: 0, min: -9999999, max: 999999999, passo: 0.01 },
      { id: 'final', tipo: 'numero', rotulo: 'Valor final', padrao: 12480, min: -9999999, max: 999999999, passo: 0.01 },
      { id: 'casas', tipo: 'inteiro', rotulo: 'Casas decimais', padrao: 0, min: 0, max: 3 },
      { id: 'separador', tipo: 'booleano', rotulo: 'Separar milhares (12.480)', padrao: true },
      { id: 'digitos', tipo: 'inteiro', rotulo: 'Mínimo de dígitos', padrao: 0, min: 0, max: 12,
        ajuda: '0 = automático. Acima disso, completa com zeros à esquerda (ex.: 0042).' },
      { id: 'prefixo', tipo: 'texto', rotulo: 'Antes do número', padrao: '', max: 12 },
      { id: 'sufixo', tipo: 'texto', rotulo: 'Depois do número', padrao: '', max: 16 },
      { id: 'legenda', tipo: 'texto', rotulo: 'Legenda', padrao: 'OBJETOS GUARDADOS' },

      { secao: 'Animação' },
      { id: 'estilo', tipo: 'opcoes', rotulo: 'Estilo', padrao: 'rolagem',
        opcoes: { rolagem: 'Rolagem (odômetro)', placas: 'Placas que viram', digital: 'Digital (segmentos)', simples: 'Simples' } },
      { id: 'inicioEm', tipo: 'numero', rotulo: 'Começa em', padrao: 0.4, min: 0, max: 20, passo: 0.1, unidade: 's' },
      { id: 'duracaoContagem', tipo: 'numero', rotulo: 'Duração da contagem', padrao: 3.5, min: 0.2, max: 60, passo: 0.1, unidade: 's',
        ajuda: 'Se passar da duração do vídeo, a contagem é encurtada para caber.' },
      { id: 'curva', tipo: 'opcoes', rotulo: 'Ritmo', padrao: 'saida',
        opcoes: { saida: 'Desacelera no fim', entradaSaida: 'Suave no início e no fim', linear: 'Constante', volta: 'Passa um pouco e volta' } },
      { id: 'pulsoFinal', tipo: 'booleano', rotulo: 'Pulso ao terminar', padrao: true },

      { secao: 'Aparência' },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho', padrao: 1, min: 0.4, max: 1.6, passo: 0.05, unidade: '×',
        ajuda: 'Números longos são reduzidos automaticamente para caber.' },
      { id: 'fonteNum', tipo: 'opcoes', rotulo: 'Fonte do número', padrao: 'titulo',
        opcoes: { titulo: 'Título do tema', mono: 'Mono do tema', texto: 'Texto do tema' } },
      { id: 'caixas', tipo: 'booleano', rotulo: 'Fundo atrás dos dígitos', padrao: true, visivelSe: p => p.estilo === 'rolagem' || p.estilo === 'digital' },
      { id: 'corNumero', tipo: 'cor', rotulo: 'Número', padrao: 'tema:texto' },
      { id: 'corDestaque', tipo: 'cor', rotulo: 'Destaque (pulso e brilho)', padrao: 'tema:destaque' },
      { id: 'corCaixa', tipo: 'cor', rotulo: 'Fundo dos dígitos', padrao: 'tema:superficie' },
      { id: 'corLegenda', tipo: 'cor', rotulo: 'Legenda', padrao: 'tema:textoSuave' },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.15, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p }) {
      const c = p.casas;
      const escala = Math.pow(10, c);
      const maior = Math.max(Math.abs(p.inicial), Math.abs(p.final));
      const N = Math.max(c + 1, String(Math.round(maior * escala)).length, p.digitos + c);
      // Posições da esquerda para a direita: dígitos (j = potência de 10) e separadores.
      const slots = [];
      for (let j = N - 1; j >= 0; j--) {
        slots.push({ tipo: 'd', j });
        if (j > 0 && j === c) slots.push({ tipo: 's', ch: ',', j });
        else if (p.separador && j > c && (j - c) % 3 === 0) slots.push({ tipo: 's', ch: '.', j });
      }
      return { c, escala, N, slots };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const { c, escala, slots } = cena;
      D.fundo(ctx, tela, tema.cores.fundo);

      // ---- Valor no instante t ----
      const T = Math.max(0.1, Math.min(p.duracaoContagem, tela.duracao - p.inicioEm - 0.2));
      const k = D.fase(t, p.inicioEm, T);
      const curvas = { saida: D.suave.saida, entradaSaida: D.suave.entradaSaida, linear: D.suave.linear, volta: D.suave.saidaVolta };
      const v = k >= 1 ? p.final : D.lerp(p.inicial, p.final, (curvas[p.curva] || D.suave.saida)(k));
      const negativo = Math.round(v * escala) < 0;
      const V = k >= 1 ? Math.round(Math.abs(p.final) * escala) : Math.abs(v) * escala;  // inteiro contínuo
      const Vi = Math.round(V);
      const rolar = p.estilo === 'rolagem' || p.estilo === 'placas';

      // Valor "rolado" de uma casa: só gira quando as casas à direita passam de 9 para 0.
      const rolado = j => {
        if (j === 0) return V;
        const p10 = Math.pow(10, j);
        const base = Math.floor(V / p10);
        return base + D.limitar(V - base * p10 - (p10 - 1), 0, 1);
      };
      const minimoFixo = p.digitos > 0 ? p.digitos + c : 0;
      const alfaCasa = j => {
        if (j <= c || j < minimoFixo) return 1;
        return rolar ? D.limitar(rolado(j), 0, 1) : (Vi >= Math.pow(10, j) ? 1 : 0);
      };

      // ---- Medidas ----
      const fonteFam = tema.fontes[p.fonteNum] || tema.fontes.titulo;
      const fNum = m * 0.2 * p.tamanho;
      ctx.font = D.fonte(fNum, fonteFam, 600);
      let dw = 0;
      for (let d = 0; d < 10; d++) dw = Math.max(dw, ctx.measureText(String(d)).width);
      const comCaixa = p.estilo === 'placas' || (p.caixas && p.estilo !== 'simples');
      const larguraDigito = dw * (comCaixa ? 1.3 : 1.04);
      const altCaixa = fNum * 1.2;
      const larguraSep = ch => ctx.measureText(ch).width * (comCaixa ? 1.5 : 1.1);
      const sinalL = negativo ? ctx.measureText('−').width * 1.2 : 0;
      const fPeq = fNum * 0.42;
      ctx.font = D.fonte(fPeq, fonteFam, 500);
      const preL = p.prefixo ? ctx.measureText(p.prefixo).width + fNum * 0.18 : 0;
      const sufL = p.sufixo ? ctx.measureText(p.sufixo).width + fNum * 0.18 : 0;

      // Separador acompanha o dígito à sua esquerda (mesmo j). O de milhar some entre zeros à esquerda (0009, não 0.009).
      const real = j => (rolar ? D.limitar(rolado(j), 0, 1) : (Vi >= Math.pow(10, j) ? 1 : 0));
      const alfas = slots.map(s => (s.tipo === 's' && s.ch === '.' ? real(s.j) : alfaCasa(s.j)));
      ctx.font = D.fonte(fNum, fonteFam, 600);
      const largs = slots.map(s => (s.tipo === 'd' ? larguraDigito : larguraSep(s.ch)));
      const cheia = largs.reduce((a, b) => a + b, 0) + preL + sufL + (negativo ? sinalL : 0);
      const ajuste = Math.min(1, (w * 0.9) / cheia);
      const visivel = largs.reduce((a, l, i) => a + l * alfas[i], 0) + preL + sufL + sinalL;

      // ---- Pulso final ----
      const kFim = D.fase(t, p.inicioEm + T, 0.7);
      const pulso = p.pulsoFinal && kFim > 0 && kFim < 1 ? Math.sin(Math.PI * kFim) : 0;
      const corNum = pulso > 0 ? D.misturar(p.corNumero, p.corDestaque, pulso) : p.corNumero;

      const legenda = String(p.legenda || '').trim();
      const fLeg = m * 0.05;
      const cx = w / 2, cy = legenda ? h * 0.46 : h * 0.5;
      const aEntrada = D.suave.saida(D.fase(t, 0, 0.5));

      ctx.save();
      ctx.globalAlpha = aEntrada;
      ctx.translate(cx, cy);
      ctx.scale(ajuste * (1 + pulso * 0.06), ajuste * (1 + pulso * 0.06));
      let x = -visivel / 2;

      // Prefixo e sinal.
      ctx.textBaseline = 'alphabetic';
      const baseLinhaPeq = fNum * 0.36;
      if (p.prefixo) {
        ctx.font = D.fonte(fPeq, fonteFam, 500);
        ctx.fillStyle = corNum;
        ctx.textAlign = 'left';
        ctx.fillText(p.prefixo, x, baseLinhaPeq);
        x += preL;
      }
      if (negativo) {
        ctx.font = D.fonte(fNum, fonteFam, 600);
        ctx.fillStyle = corNum;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('−', x, 0);
        x += sinalL;
      }

      // Brilho do mostrador digital.
      if (p.estilo === 'digital') { ctx.shadowColor = p.corDestaque; ctx.shadowBlur = fNum * 0.12 * (0.6 + pulso); }

      slots.forEach((s, i) => {
        const a = alfas[i];
        const lw = largs[i] * a;
        if (a <= 0.001) return;
        const xc = x + lw / 2;
        x += lw;
        ctx.save();
        ctx.translate(xc, 0);
        ctx.scale(a, 1);
        ctx.globalAlpha = aEntrada * a;
        if (s.tipo === 's') {
          ctx.font = D.fonte(fNum, fonteFam, 600);
          ctx.fillStyle = corNum;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          if (p.estilo === 'digital') {
            const q = dw * 0.17;
            ctx.fillRect(-q / 2, altCaixa * 0.36 - q, q, q);
            if (s.ch === ',') { ctx.beginPath(); ctx.moveTo(q / 2, altCaixa * 0.36); ctx.lineTo(-q * 0.6, altCaixa * 0.36 + q * 1.1); ctx.lineTo(-q / 2, altCaixa * 0.36); ctx.fill(); }
          } else ctx.fillText(s.ch, 0, comCaixa ? fNum * 0.05 : 0);
          ctx.restore();
          return;
        }
        const bw = larguraDigito * 0.9, bh = altCaixa;
        if (p.estilo === 'digital') desenharSegmentos(ctx, D, Math.floor(Vi / Math.pow(10, s.j)) % 10, Vi >= Math.pow(10, s.j) || s.j <= c || s.j < minimoFixo,
          bw, bh, corNum, comCaixa ? p.corCaixa : null);
        else if (p.estilo === 'placas') desenharPlaca(ctx, D, rolado(s.j), bw, bh, fNum, fonteFam, corNum, p.corCaixa);
        else desenharRolagem(ctx, D, p.estilo === 'rolagem' ? rolado(s.j) : Math.floor(Vi / Math.pow(10, s.j)), bw, bh, fNum, fonteFam, corNum,
          comCaixa ? p.corCaixa : null, comCaixa ? p.corCaixa : (tela.transparente ? null : tema.cores.fundo));
        ctx.restore();
      });
      ctx.shadowBlur = 0;

      if (p.sufixo) {
        ctx.font = D.fonte(fPeq, fonteFam, 500);
        ctx.fillStyle = corNum;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(p.sufixo, x + fNum * 0.18, baseLinhaPeq);
      }
      ctx.restore();

      // ---- Legenda ----
      if (legenda) {
        const aL = D.suave.saida(D.fase(t, 0.15, 0.6));
        ctx.save();
        ctx.globalAlpha = aL;
        ctx.fillStyle = p.corLegenda;
        ctx.font = D.fonte(fLeg, tema.fontes.texto, 500);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const y = cy + altCaixa * 0.5 * ajuste + m * 0.06 + (1 - aL) * m * 0.02;
        D.textoQuebrado(ctx, legenda, cx, y, w * 0.82, fLeg * 1.25, 3);
        ctx.fillStyle = p.corDestaque;
        ctx.fillRect(cx - m * 0.05 * aL, y - m * 0.03, m * 0.1 * aL, m * 0.006);
        ctx.restore();
      }

      if (!tela.transparente) D.grao(ctx, tela, p.grao, t);
    },
  });

  // Dígito que rola verticalmente: o algarismo seguinte entra por baixo.
  function desenharRolagem(ctx, D, valor, bw, bh, fNum, familia, cor, corCaixa, corBorda) {
    if (corCaixa) {
      ctx.fillStyle = corCaixa;
      D.retArredondado(ctx, -bw / 2, -bh / 2, bw, bh, bw * 0.12);
      ctx.fill();
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(-bw / 2, -bh / 2, bw, bh); ctx.clip();
    const base = Math.floor(valor), f = valor - base;
    const d0 = ((base % 10) + 10) % 10;
    ctx.font = D.fonte(fNum, familia, 600);
    ctx.fillStyle = cor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(d0), 0, -f * bh + fNum * 0.04);
    if (f > 0) ctx.fillText(String((d0 + 1) % 10), 0, (1 - f) * bh + fNum * 0.04);
    if (corBorda) {
      // Esmaece em cima e embaixo, como numa janela de odômetro.
      const g = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
      g.addColorStop(0, D.rgba(corBorda, 0.9)); g.addColorStop(0.2, D.rgba(corBorda, 0));
      g.addColorStop(0.8, D.rgba(corBorda, 0)); g.addColorStop(1, D.rgba(corBorda, 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    }
    ctx.restore();
  }

  // Placa dividida ao meio que vira para mostrar o próximo algarismo.
  function desenharPlaca(ctx, D, valor, bw, bh, fNum, familia, cor, corCaixa) {
    const base = Math.floor(valor), f = valor - base;
    const a = ((base % 10) + 10) % 10, b = (a + 1) % 10;
    const raio = bw * 0.1;
    const metade = (digito, superior, escalaY, sombra) => {
      ctx.save();
      ctx.scale(1, escalaY);
      ctx.beginPath();
      if (superior) ctx.rect(-bw / 2, -bh / 2, bw, bh / 2); else ctx.rect(-bw / 2, 0, bw, bh / 2);
      ctx.clip();
      ctx.fillStyle = corCaixa;
      D.retArredondado(ctx, -bw / 2, -bh / 2, bw, bh, raio);
      ctx.fill();
      ctx.font = D.fonte(fNum, familia, 600);
      ctx.fillStyle = cor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(digito), 0, fNum * 0.04);
      if (sombra > 0) { ctx.fillStyle = 'rgba(0,0,0,' + (sombra * 0.5).toFixed(3) + ')'; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); }
      ctx.restore();
    };
    metade(f > 0 ? b : a, true, 1, 0);
    metade(a, false, 1, f > 0.5 ? (1 - f) : 0);
    if (f > 0 && f < 0.5) metade(a, true, 1 - f * 2, f * 2);
    else if (f >= 0.5 && f < 1) metade(b, false, (f - 0.5) * 2, 1 - (f - 0.5) * 2);
    // Dobradiça.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(-bw / 2, -bh * 0.006, bw, bh * 0.012);
  }

  // Algarismo de sete segmentos, com os segmentos apagados levemente visíveis.
  function desenharSegmentos(ctx, D, digito, aceso, bw, bh, cor, corCaixa) {
    if (corCaixa) {
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.fillStyle = corCaixa;
      D.retArredondado(ctx, -bw / 2, -bh / 2, bw, bh, bw * 0.08);
      ctx.fill();
      ctx.restore();
    }
    const W = bw * 0.66, H = bh * 0.72, th = W * 0.2, folga = th * 0.12;
    const x1 = -W / 2, x2 = W / 2, y1 = -H / 2, y2 = 0, y3 = H / 2;
    const horiz = (xa, xb, y) => {
      ctx.beginPath();
      ctx.moveTo(xa + folga, y); ctx.lineTo(xa + folga + th / 2, y - th / 2); ctx.lineTo(xb - folga - th / 2, y - th / 2);
      ctx.lineTo(xb - folga, y); ctx.lineTo(xb - folga - th / 2, y + th / 2); ctx.lineTo(xa + folga + th / 2, y + th / 2);
      ctx.closePath(); ctx.fill();
    };
    const vert = (x, ya, yb) => {
      ctx.beginPath();
      ctx.moveTo(x, ya + folga); ctx.lineTo(x + th / 2, ya + folga + th / 2); ctx.lineTo(x + th / 2, yb - folga - th / 2);
      ctx.lineTo(x, yb - folga); ctx.lineTo(x - th / 2, yb - folga - th / 2); ctx.lineTo(x - th / 2, ya + folga + th / 2);
      ctx.closePath(); ctx.fill();
    };
    const desenho = [
      () => horiz(x1, x2, y1), () => vert(x2, y1, y2), () => vert(x2, y2, y3), () => horiz(x1, x2, y3),
      () => vert(x1, y2, y3), () => vert(x1, y1, y2), () => horiz(x1, x2, y2),
    ];
    const padrao = SEGMENTOS[digito] || SEGMENTOS[8];
    ctx.save();
    ctx.transform(1, 0, -0.08, 1, 0, 0);
    const sombra = ctx.shadowBlur;
    for (let i = 0; i < 7; i++) {
      const ligado = aceso && padrao[i] === '1';
      ctx.shadowBlur = ligado ? sombra : 0;
      ctx.fillStyle = ligado ? cor : D.rgba(cor, 0.08);
      desenho[i]();
    }
    ctx.restore();
  }
})();
