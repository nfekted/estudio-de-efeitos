// Linha do tempo: uma seta percorre datas ou anos e cada marco acende quando é alcançado.
Estudio.registrar({
  id: 'linha-do-tempo',
  nome: 'Linha do tempo',
  descricao: 'Seta percorre datas ou anos e cada marco acende.',
  duracao: 12,

  controles: [
    { secao: 'Marcos' },
    { id: 'titulo', tipo: 'texto', rotulo: 'Título', padrao: 'LINHA DO TEMPO' },
    {
      id: 'marcos', tipo: 'lista', rotulo: 'Marcos (data e texto)', max: 30,
      itens: [
        { id: 'data', tipo: 'texto', rotulo: 'Data ou ano', padrao: '2000' },
        { id: 'texto', tipo: 'texto', rotulo: 'Texto', padrao: 'Novo marco' },
        { id: 'destaque', tipo: 'booleano', rotulo: 'Destacar', padrao: false },
      ],
      padrao: [
        { data: '1990', texto: 'Fundação do arquivo central', destaque: false },
        { data: '1998', texto: 'Primeira expansão da sede', destaque: false },
        { data: '2004', texto: 'Mudança para o novo prédio', destaque: false },
        { data: '2011', texto: 'Registros passam a ser digitais', destaque: true },
        { data: '2019', texto: 'Abertura da segunda unidade', destaque: false },
        { data: '2024', texto: 'Situação atual', destaque: false },
      ],
    },

    { secao: 'Disposição' },
    { id: 'orientacao', tipo: 'opcoes', rotulo: 'Orientação', padrao: 'auto',
      opcoes: { auto: 'Automática (segue a tela)', vertical: 'Vertical', horizontal: 'Horizontal' } },
    { id: 'camera', tipo: 'opcoes', rotulo: 'Câmera', padrao: 'acompanhar',
      opcoes: { acompanhar: 'Acompanha a seta (rolagem)', fixa: 'Fixa (todos visíveis)' } },
    { id: 'espacamento', tipo: 'opcoes', rotulo: 'Espaçamento', padrao: 'uniforme',
      opcoes: { uniforme: 'Uniforme', proporcional: 'Proporcional às datas' },
      ajuda: 'Proporcional usa o ano de cada data. Se algum marco não tiver ano, volta ao uniforme.' },

    { secao: 'Animação' },
    { id: 'velocidade', tipo: 'numero', rotulo: 'Velocidade', padrao: 1, min: 1, max: 4, passo: 0.1, unidade: '×',
      ajuda: '1 = a seta usa quase toda a duração para percorrer a linha.' },
    { id: 'pausas', tipo: 'booleano', rotulo: 'Parar em cada marco', padrao: true },
    { id: 'ponteiro', tipo: 'opcoes', rotulo: 'Ponteiro', padrao: 'seta', opcoes: { seta: 'Seta', ponto: 'Ponto', cometa: 'Cometa com rastro' } },
    { id: 'acender', tipo: 'opcoes', rotulo: 'Ao acender', padrao: 'pulso', opcoes: { brilho: 'Brilho', pulso: 'Pulso', escala: 'Aumentar' } },
    { id: 'textoModo', tipo: 'opcoes', rotulo: 'Texto dos marcos', padrao: 'sempre',
      opcoes: { sempre: 'Sempre visível (apagado até acender)', acender: 'Aparece ao acender', datilografado: 'Datilografado ao acender' } },

    { secao: 'Cores' },
    { id: 'corAceso', tipo: 'cor', rotulo: 'Marco aceso e seta', padrao: 'tema:destaque' },
    { id: 'corApagado', tipo: 'cor', rotulo: 'Marco apagado', padrao: 'tema:secundaria' },
    { id: 'corLinha', tipo: 'cor', rotulo: 'Linha', padrao: 'tema:textoSuave' },
    { id: 'corTexto', tipo: 'cor', rotulo: 'Texto', padrao: 'tema:texto' },
    { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
  ],

  preparar({ p, tela }) {
    const w = tela.largura, h = tela.altura;
    const marcos = (p.marcos || []).filter(m => (m.data || m.texto));
    const n = marcos.length;
    const vertical = p.orientacao === 'auto' ? !tela.horizontal : p.orientacao === 'vertical';

    // Faixa útil da linha na tela.
    const inicio = vertical ? h * 0.24 : w * 0.12;
    const fim = vertical ? h * 0.86 : w * 0.88;
    const util = fim - inicio;
    let passo;
    if (p.camera === 'fixa' || n < 2) passo = n > 1 ? util / (n - 1) : 0;
    else passo = Math.max(util / (n - 1), vertical ? h * 0.2 : w * (tela.vertical ? 0.62 : 0.3));
    let comprimento = passo * Math.max(0, n - 1);

    // Posições ao longo da linha.
    let pos = marcos.map((_, i) => i * passo);
    if (p.espacamento === 'proporcional' && n > 2) {
      const anos = marcos.map(m => {
        const achados = String(m.data).match(/-?\d{3,4}/g);
        return achados ? parseFloat(achados[achados.length - 1]) : NaN;
      });
      const ok = anos.every((a, i) => !isNaN(a) && (i === 0 || a >= anos[i - 1])) && anos[n - 1] > anos[0];
      if (ok) {
        const minimo = comprimento / (n - 1) * 0.4;
        pos = anos.map(a => (a - anos[0]) / (anos[n - 1] - anos[0]) * comprimento);
        for (let i = 1; i < n; i++) pos[i] = Math.max(pos[i], pos[i - 1] + minimo);
        const k = comprimento / pos[n - 1];
        pos = pos.map(v => v * k);
      }
    }
    return { marcos, n, vertical, inicio, fim, pos, comprimento };
  },

  desenhar({ ctx, t, p, cena, tela, tema, D }) {
    const w = tela.largura, h = tela.altura, m = Math.min(w, h);
    const { marcos, n, vertical, inicio, fim, pos, comprimento } = cena;
    D.fundo(ctx, tela, tema.cores.fundo);

    // ---- Título ----
    const aTitulo = D.suave.saida(D.fase(t, 0, 0.6));
    if (p.titulo) {
      ctx.save();
      ctx.globalAlpha = aTitulo;
      ctx.fillStyle = p.corTexto;
      ctx.font = D.fonte(m * 0.075, tema.fontes.titulo, 600);
      ctx.textBaseline = 'alphabetic';
      if (vertical) { ctx.textAlign = 'left'; ctx.fillText(p.titulo, w * 0.08, h * 0.12 + (1 - aTitulo) * 20); }
      else { ctx.textAlign = 'center'; ctx.fillText(p.titulo, w / 2, h * 0.16 + (1 - aTitulo) * 20); }
      ctx.fillStyle = p.corAceso;
      const bx = vertical ? w * 0.08 : w / 2 - m * 0.06;
      ctx.fillRect(bx, (vertical ? h * 0.12 : h * 0.16) + m * 0.025, m * 0.12 * aTitulo, m * 0.008);
      ctx.restore();
    }
    if (!n) {
      ctx.fillStyle = p.corTexto;
      ctx.font = D.fonte(m * 0.04, tema.fontes.texto);
      ctx.textAlign = 'center';
      ctx.fillText('Adicione marcos no painel.', w / 2, h / 2);
      return;
    }

    // ---- Cronograma: quando a seta chega em cada marco ----
    const dur = tela.duracao;
    const t0 = Math.min(dur * 0.08, 0.8);
    const T = Math.max(0.5, (dur - t0) * 0.88 / p.velocidade);
    const curva = D.suave.entradaSaida;
    let s;                         // posição da seta ao longo da linha
    const chegada = [];            // instante em que cada marco acende
    if (n === 1) { s = 0; chegada.push(t0); }
    else if (p.pausas) {
      const seg = T / (n - 1);
      for (let i = 0; i < n; i++) chegada.push(t0 + i * seg);
      const k = D.limitar((t - t0) / seg, 0, n - 1);
      const i = Math.min(n - 2, Math.floor(k));
      const f = D.limitar((k - i - 0.3) / 0.7, 0, 1);
      s = D.lerp(pos[i], pos[i + 1], curva(f));
    } else {
      s = comprimento * curva(D.fase(t, t0, T));
      for (let i = 0; i < n; i++) {
        // Inverte a curva por busca binária para achar o instante de chegada.
        const alvo = comprimento > 0 ? pos[i] / comprimento : 0;
        let a = 0, b = 1;
        for (let k = 0; k < 30; k++) { const c = (a + b) / 2; if (curva(c) < alvo) a = c; else b = c; }
        chegada.push(t0 + b * T);
      }
    }

    // ---- Rolagem ----
    const foco = vertical ? h * 0.46 : w * (tela.vertical ? 0.42 : 0.45);
    const rolagem = p.camera === 'acompanhar' ? D.limitar(s - (foco - inicio), 0, Math.max(0, comprimento - (fim - inicio))) : 0;
    const tela2d = v => inicio + v - rolagem;        // posição na linha -> coordenada de tela
    const eixo = vertical ? w * 0.2 : h * 0.5;
    const ponto = v => (vertical ? [eixo, tela2d(v)] : [tela2d(v), eixo]);
    // Esmaece o que se aproxima das bordas (ou do título).
    const limiteIni = vertical ? h * 0.17 : 0, limiteFim = vertical ? h : w;
    const esmaecer = c => D.limitar(Math.min((c - limiteIni) / (m * 0.08), (limiteFim - c) / (m * 0.08)), 0, 1);

    ctx.save();
    ctx.beginPath();
    if (vertical) ctx.rect(0, limiteIni, w, h - limiteIni); else ctx.rect(0, 0, w, h);
    ctx.clip();

    // ---- Linha ----
    const ext = m * 0.06;
    const [x1, y1] = ponto(pos[0] - ext), [x2, y2] = ponto(pos[n - 1] + ext);
    ctx.lineCap = 'round';
    ctx.strokeStyle = D.rgba(p.corLinha, 0.45 * aTitulo);
    ctx.lineWidth = m * 0.005;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    if (t >= t0) {
      const [ax, ay] = ponto(pos[0]), [bx, by] = ponto(s);
      ctx.save();
      ctx.shadowColor = p.corAceso; ctx.shadowBlur = m * 0.02;
      ctx.strokeStyle = p.corAceso;
      ctx.lineWidth = m * 0.008;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.restore();
    }

    // ---- Marcos ----
    const fData = m * 0.062, fTexto = m * 0.034;
    for (let i = 0; i < n; i++) {
      const mc = marcos[i];
      const [x, y] = ponto(pos[i]);
      const alfa = esmaecer(vertical ? y : x) * aTitulo;
      if (alfa <= 0.01) continue;
      const aceso = D.fase(t, chegada[i], 0.45);
      const raio = m * 0.016 * (mc.destaque ? 1.5 : 1);
      ctx.save();
      ctx.globalAlpha = alfa;

      // Efeito ao acender.
      if (aceso > 0) {
        if (p.acender === 'pulso') {
          const k = D.fase(t, chegada[i], 0.9);
          ctx.strokeStyle = D.rgba(p.corAceso, 1 - k);
          ctx.lineWidth = m * 0.005;
          ctx.beginPath(); ctx.arc(x, y, raio * (1 + k * 3.5), 0, D.TAU); ctx.stroke();
        } else if (p.acender === 'brilho') {
          const g = ctx.createRadialGradient(x, y, 0, x, y, raio * 6);
          g.addColorStop(0, D.rgba(p.corAceso, 0.45 * aceso));
          g.addColorStop(1, D.rgba(p.corAceso, 0));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x, y, raio * 6, 0, D.TAU); ctx.fill();
        }
      }
      const escala = p.acender === 'escala' && aceso > 0 ? D.lerp(1, 1.35, D.suave.saidaVolta(aceso)) : 1;
      ctx.fillStyle = aceso > 0 ? D.misturar(tema.cores.fundo, p.corAceso, aceso) : tema.cores.fundo;
      ctx.strokeStyle = aceso > 0 ? p.corAceso : p.corApagado;
      ctx.lineWidth = m * 0.005;
      ctx.beginPath(); ctx.arc(x, y, raio * escala, 0, D.TAU); ctx.fill(); ctx.stroke();

      // Textos.
      let aTxt = 1, chars = Infinity;
      if (p.textoModo === 'acender' || p.textoModo === 'datilografado') aTxt = D.suave.saida(aceso);
      if (p.textoModo === 'datilografado') chars = Math.max(0, Math.floor((t - chegada[i] - 0.2) * 38));
      const corData = aceso > 0 ? D.misturar(p.corApagado, p.corAceso, aceso) : p.corApagado;
      const corTxt = aceso > 0 ? D.misturar(p.corApagado, p.corTexto, aceso) : p.corApagado;
      const desloc = (1 - aTxt) * m * 0.03;
      ctx.globalAlpha = alfa * (p.textoModo === 'sempre' ? 1 : aTxt);
      ctx.textBaseline = 'alphabetic';
      if (vertical) {
        const tx = x + m * 0.07 + desloc;
        ctx.textAlign = 'left';
        ctx.fillStyle = corData;
        ctx.font = D.fonte(fData * (mc.destaque ? 1.25 : 1), tema.fontes.titulo, 600);
        ctx.fillText(mc.data, tx, y + fData * 0.3);
        ctx.fillStyle = corTxt;
        ctx.font = D.fonte(fTexto, tema.fontes.texto);
        const txt = String(mc.texto || '').slice(0, chars);
        D.textoQuebrado(ctx, txt, tx, y + fData * 0.3 + fTexto * 1.5, w - tx - w * 0.06, fTexto * 1.3, 3);
      } else {
        // Largura do texto limitada pela distância até os vizinhos, para não encostar.
        const viz = Math.min(i > 0 ? pos[i] - pos[i - 1] : Infinity, i < n - 1 ? pos[i + 1] - pos[i] : Infinity);
        const largura = D.limitar((isFinite(viz) ? viz : w) * 0.92, m * 0.2, w * 0.42);
        ctx.textAlign = 'center';
        ctx.fillStyle = corData;
        ctx.font = D.fonte(fData * (mc.destaque ? 1.25 : 1), tema.fontes.titulo, 600);
        ctx.fillText(mc.data, x, y - raio - m * 0.04 - desloc);
        ctx.fillStyle = corTxt;
        ctx.font = D.fonte(fTexto, tema.fontes.texto);
        ctx.textBaseline = 'top';
        const txt = String(mc.texto || '').slice(0, chars);
        D.textoQuebrado(ctx, txt, x, y + raio + m * 0.04 + desloc, largura, fTexto * 1.3, 4);
      }
      ctx.restore();
    }

    // ---- Ponteiro ----
    if (t >= t0 * 0.5) {
      const [px, py] = ponto(s);
      const dx = vertical ? 0 : 1, dy = vertical ? 1 : 0;
      const aP = D.fase(t, t0 * 0.5, t0 * 0.5 + 0.01);
      ctx.save();
      ctx.globalAlpha = aP;
      ctx.fillStyle = p.corAceso;
      ctx.shadowColor = p.corAceso;
      ctx.shadowBlur = m * 0.03;
      const tam = m * 0.03;
      if (p.ponteiro === 'seta') {
        // Seta ao lado da linha, apontando para ela.
        const ox = -tam * 1.6;
        ctx.beginPath();
        if (vertical) {
          ctx.moveTo(px + ox + tam * 0.9, py);
          ctx.lineTo(px + ox - tam * 0.3, py - tam * 0.7);
          ctx.lineTo(px + ox - tam * 0.3, py + tam * 0.7);
        } else {
          // Na horizontal a seta fica sobre a linha, apontando o sentido do percurso.
          ctx.moveTo(px + tam * 0.8, py);
          ctx.lineTo(px - tam * 0.5, py - tam * 0.65);
          ctx.lineTo(px - tam * 0.5, py + tam * 0.65);
        }
        ctx.closePath(); ctx.fill();
        if (vertical) { ctx.beginPath(); ctx.arc(px, py, tam * 0.3, 0, D.TAU); ctx.fill(); }
      } else if (p.ponteiro === 'ponto') {
        ctx.beginPath(); ctx.arc(px, py, tam * 0.55, 0, D.TAU); ctx.fill();
        ctx.strokeStyle = D.rgba(p.corAceso, 0.5);
        ctx.lineWidth = m * 0.004;
        ctx.beginPath(); ctx.arc(px, py, tam * (0.9 + 0.2 * Math.sin(t * 6)), 0, D.TAU); ctx.stroke();
      } else {
        const L = Math.max(1, Math.min(m * 0.22, s - pos[0] + m * 0.02));
        const g = ctx.createLinearGradient(px - dx * L, py - dy * L, px, py);
        g.addColorStop(0, D.rgba(p.corAceso, 0));
        g.addColorStop(1, D.rgba(p.corAceso, 0.9));
        ctx.strokeStyle = g;
        ctx.lineWidth = tam * 0.7;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(px - dx * L, py - dy * L); ctx.lineTo(px, py); ctx.stroke();
        ctx.fillStyle = D.misturar(p.corAceso, '#ffffff', 0.4);
        ctx.beginPath(); ctx.arc(px, py, tam * 0.45, 0, D.TAU); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();

    if (!tela.transparente) D.grao(ctx, tela, p.grao, t);
  },
});
