// Rótulo de local e data: tarja com o lugar e o momento da cena, para pôr por cima do clipe.
(function () {
  'use strict';

  Estudio.registrar({
    id: 'rotulo',
    nome: 'Rótulo de local e data',
    descricao: 'Tarja com o local e a data da cena. Exporte com fundo transparente para pôr sobre o clipe.',
    duracao: 5,

    controles: [
      { secao: 'Texto' },
      { id: 'local', tipo: 'texto', rotulo: 'Local', padrao: 'SETOR 7 · SUBSOLO' },
      { id: 'detalhe', tipo: 'texto', rotulo: 'Data ou detalhe', padrao: '12 DE MARÇO · 03:14' },
      { id: 'extra', tipo: 'texto', rotulo: 'Terceira linha (opcional)', padrao: '' },
      { id: 'maiusculas', tipo: 'booleano', rotulo: 'Local em maiúsculas', padrao: true },

      { secao: 'Estilo' },
      { id: 'estilo', tipo: 'opcoes', rotulo: 'Estilo', padrao: 'tarja',
        opcoes: { tarja: 'Tarja (caixa com barra de destaque)', linha: 'Linha (só texto e um traço)', terminal: 'Terminal (monoespaçado com cursor)' } },
      { id: 'marcador', tipo: 'opcoes', rotulo: 'Marcador', padrao: 'nenhum',
        opcoes: { nenhum: 'Nenhum', ponto: 'Ponto piscando (gravação)', alfinete: 'Alfinete de mapa' } },
      { id: 'posicao', tipo: 'opcoes', rotulo: 'Posição', padrao: 'infEsq',
        opcoes: { supEsq: 'Em cima, à esquerda', supCentro: 'Em cima, no centro', centro: 'Centro', infEsq: 'Embaixo, à esquerda', infCentro: 'Embaixo, no centro' },
        ajuda: 'As posições de baixo ficam acima da faixa que a interface das redes cobre.' },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho', padrao: 1, min: 0.5, max: 1.8, passo: 0.05, unidade: '×',
        ajuda: 'Textos longos são reduzidos para caber na largura.' },

      { secao: 'Animação' },
      { id: 'entrada', tipo: 'opcoes', rotulo: 'Entrada', padrao: 'datilografado',
        opcoes: { datilografado: 'Datilografado', revelar: 'Revelado da esquerda', surgir: 'Surge deslizando' } },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.3, min: 0, max: 10, passo: 0.1, unidade: 's' },
      { id: 'velocidade', tipo: 'numero', rotulo: 'Velocidade da digitação', padrao: 22, min: 5, max: 80, passo: 1, unidade: 'letras/s',
        visivelSe: p => p.entrada === 'datilografado' },
      { id: 'sair', tipo: 'booleano', rotulo: 'Sai no fim do vídeo', padrao: true },

      { secao: 'Cores' },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Texto', padrao: 'tema:texto' },
      { id: 'corDestaque', tipo: 'cor', rotulo: 'Destaque', padrao: 'tema:destaque' },
      { id: 'corCaixa', tipo: 'cor', rotulo: 'Caixa', padrao: 'tema:fundo', visivelSe: p => p.estilo !== 'linha' },
      { id: 'opacidade', tipo: 'numero', rotulo: 'Opacidade da caixa', padrao: 0.8, min: 0, max: 1, passo: 0.05, visivelSe: p => p.estilo !== 'linha' },
      { id: 'corPonto', tipo: 'cor', rotulo: 'Ponto de gravação', padrao: 'tema:alerta', visivelSe: p => p.marcador === 'ponto' },

      { secao: 'Fundo (só aparece sem transparência)' },
      { id: 'fundoPrevia', tipo: 'opcoes', rotulo: 'Fundo', padrao: 'cena',
        opcoes: { cena: 'Cena de exemplo (borrada)', tema: 'Cor do tema' },
        ajuda: 'Para usar no vídeo, marque "Fundo transparente" em Exportar e grave a sequência de PNGs.' },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.15, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const terminal = p.estilo === 'terminal';
      const familiaLocal = terminal ? tema.fontes.mono : tema.fontes.titulo;
      const pesoLocal = terminal ? 700 : 600;
      const local = (terminal ? '> ' : '') + (p.maiusculas ? String(p.local || '').toUpperCase() : String(p.local || ''));

      const med = D.criarCanvas(4, 4).getContext('2d');
      const centro = p.posicao === 'supCentro' || p.posicao === 'centro' || p.posicao === 'infCentro';
      const pad = p.estilo === 'linha' ? 0 : m * 0.032 * p.tamanho;
      const larguraMax = w * (centro ? 0.86 : 0.84) - pad * 2;

      // Linhas: local grande, detalhe e extra menores. Cada uma encolhe até caber.
      const defs = [
        { texto: local, familia: familiaLocal, peso: pesoLocal, tam: m * 0.075, papel: 'local' },
        { texto: String(p.detalhe || ''), familia: tema.fontes.mono, peso: 400, tam: m * 0.046, papel: 'detalhe' },
        { texto: String(p.extra || ''), familia: tema.fontes.mono, peso: 400, tam: m * 0.038, papel: 'extra' },
      ].filter(l => l.texto.trim());
      if (!defs.length) return { vazio: true };

      const temMarcador = p.marcador !== 'nenhum';
      const linhas = defs.map(l => {
        let tam = l.tam * p.tamanho;
        const mk = l.papel === 'local' && temMarcador ? tam * 1.05 : 0;
        for (let i = 0; i < 12; i++) {
          med.font = D.fonte(tam, l.familia, l.peso);
          if (med.measureText(l.texto).width + mk * (tam / (l.tam * p.tamanho)) <= larguraMax) break;
          tam *= 0.92;
        }
        med.font = D.fonte(tam, l.familia, l.peso);
        const mkFinal = l.papel === 'local' && temMarcador ? tam * 1.05 : 0;
        const letras = Array.from(l.texto);
        // Posição x de cada letra, para o cursor e a digitação.
        const xs = [0];
        for (let i = 1; i <= letras.length; i++) xs.push(med.measureText(letras.slice(0, i).join('')).width);
        return { ...l, tam, fonte: D.fonte(tam, l.familia, l.peso), letras, xs, largura: xs[xs.length - 1], mk: mkFinal };
      });

      // Altura de cada linha e posição vertical dentro do bloco.
      const gapTraco = p.estilo === 'linha' ? m * 0.022 * p.tamanho : 0;
      let y = 0;
      linhas.forEach((l, i) => {
        if (i === 1) y += gapTraco;
        l.y = y;
        y += l.tam * (i === 0 ? 1.2 : 1.35);
      });
      const altura = y - linhas[linhas.length - 1].tam * 0.2;
      const largura = Math.max(...linhas.map(l => l.largura + l.mk));
      const bw = largura + pad * 2, bh = altura + pad * 2;

      // Âncora do bloco na tela.
      const xEsq = w * 0.07;
      const bx = centro ? (w - bw) / 2 : xEsq;
      let by;
      if (p.posicao === 'supEsq' || p.posicao === 'supCentro') by = h * (tela.vertical ? 0.1 : 0.08);
      else if (p.posicao === 'centro') by = (h - bh) / 2;
      else by = h * (tela.vertical ? 0.76 : 0.82) - bh;

      const totalLetras = linhas.reduce((s, l) => s + l.letras.length, 0);
      return { linhas, bx, by, bw, bh, pad, centro, totalLetras, gapTraco };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      fundoPrevia(ctx, D, tela, tema, p);
      if (!cena || cena.vazio) return;
      const { linhas, bx, by, bw, bh, pad, centro, totalLetras } = cena;

      // ---- Cronograma ----
      const t0 = p.inicio;
      const caixaDur = 0.4;
      const tTexto = t0 + (p.estilo === 'linha' ? 0.15 : caixaDur * 0.6);
      const tSai = p.sair ? Math.max(t0 + 0.8, tela.duracao - 0.55) : Infinity;
      const kSai = D.suave.entradaSaida(D.fase(t, tSai, 0.45));
      if (t < t0 || kSai >= 1) return;

      // Quantas letras aparecem (datilografado) e quanto do bloco já foi revelado.
      let letrasVisiveis = totalLetras;
      let vel = p.velocidade;
      if (p.entrada === 'datilografado') {
        // Acelera se a digitação não couber antes da saída.
        const disponivel = (p.sair ? tSai - 0.4 : tela.duracao - 0.3) - tTexto;
        if (disponivel > 0 && totalLetras / vel > disponivel) vel = totalLetras / disponivel;
        letrasVisiveis = Math.floor(Math.max(0, t - tTexto) * vel);
      }
      const kCaixa = p.entrada === 'surgir' ? 1 : D.suave.saida(D.fase(t, t0, p.entrada === 'revelar' ? 0.7 : caixaDur));
      const kSurgir = p.entrada === 'surgir' ? D.suave.saida(D.fase(t, t0, 0.5)) : 1;

      ctx.save();
      ctx.globalAlpha = kSurgir * (1 - kSai);
      ctx.translate((1 - kSurgir) * -m * 0.05 - kSai * m * 0.03, 0);

      // Revelado: tudo é recortado por um retângulo que cresce da esquerda.
      if (p.entrada === 'revelar') {
        ctx.beginPath();
        ctx.rect(bx - m * 0.05, by - m * 0.05, (bw + m * 0.1) * kCaixa, bh + m * 0.1);
        ctx.clip();
      }

      // ---- Caixa ----
      const barra = m * 0.011 * p.tamanho;
      if (p.estilo === 'tarja' || p.estilo === 'terminal') {
        const largCaixa = p.entrada === 'datilografado' ? bw * kCaixa : bw;
        const xCaixa = centro ? bx + (bw - largCaixa) / 2 : bx;
        if (p.opacidade > 0) {
          ctx.fillStyle = D.rgba(p.corCaixa, p.opacidade);
          ctx.fillRect(xCaixa, by, largCaixa, bh);
        }
        if (p.estilo === 'tarja') {
          ctx.fillStyle = p.corDestaque;
          if (centro) ctx.fillRect(xCaixa, by, largCaixa, barra * 0.7);
          else ctx.fillRect(bx - barra, by, barra, bh * Math.min(1, kCaixa * 1.4));
        } else {
          ctx.strokeStyle = D.rgba(p.corDestaque, 0.8);
          ctx.lineWidth = Math.max(1.5, m * 0.0025);
          ctx.strokeRect(xCaixa, by, largCaixa, bh);
          // Cantos marcados, como em visor.
          const c = m * 0.02;
          ctx.lineWidth = Math.max(2, m * 0.005);
          ctx.globalAlpha *= Math.min(1, kCaixa * 1.5);
          [[xCaixa, by, 1, 1], [xCaixa + largCaixa, by, -1, 1], [xCaixa, by + bh, 1, -1], [xCaixa + largCaixa, by + bh, -1, -1]].forEach(([x, y, sx, sy]) => {
            ctx.beginPath(); ctx.moveTo(x + sx * c, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * c); ctx.stroke();
          });
          ctx.globalAlpha = kSurgir * (1 - kSai);
        }
      }

      // ---- Texto ----
      const sombra = p.estilo === 'linha';
      let restam = letrasVisiveis;
      let cursor = null;
      linhas.forEach((l, i) => {
        const largLinha = l.largura + l.mk;
        const x0 = (centro ? bx + (bw - largLinha) / 2 : bx + pad) + l.mk;
        const yTopo = by + pad + l.y;
        const n = Math.max(0, Math.min(l.letras.length, restam));
        restam -= l.letras.length;
        if (n <= 0 && !(i === 0 && l.mk)) { if (cursor === null && restam + l.letras.length >= 0) cursor = { x: x0, y: yTopo, tam: l.tam }; return; }

        ctx.save();
        ctx.font = l.fonte;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        if (sombra) {
          ctx.shadowColor = 'rgba(0,0,0,0.6)';
          ctx.shadowBlur = m * 0.012;
          ctx.shadowOffsetY = m * 0.003;
        }
        ctx.fillStyle = l.papel === 'local' ? p.corTexto
          : l.papel === 'detalhe' ? (p.estilo === 'terminal' ? p.corDestaque : D.misturar(p.corTexto, p.corDestaque, 0.35))
          : D.rgba(p.corTexto, 0.7);
        if (n > 0) ctx.fillText(l.letras.slice(0, n).join(''), x0, yTopo);
        ctx.restore();

        if (i === 0 && l.mk) marcador(ctx, D, p, x0 - l.mk * 0.55, yTopo + l.tam * 0.55, l.tam, t, m);
        if (n < l.letras.length && cursor === null) cursor = { x: x0 + l.xs[n], y: yTopo, tam: l.tam };
        if (n === l.letras.length && i === linhas.length - 1 && cursor === null) cursor = { x: x0 + l.xs[n] + l.tam * 0.12, y: yTopo, tam: l.tam };

        // Traço do estilo "linha", entre o local e o resto.
        if (p.estilo === 'linha' && i === 0) {
          const kT = D.suave.entradaSaida(D.fase(t, tTexto + 0.1, 0.6));
          const comp = Math.max(bw, m * 0.3) * kT;
          const yT = yTopo + l.tam * 1.2 + cena.gapTraco * 0.35;
          ctx.save();
          if (sombra) { ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = m * 0.008; }
          ctx.fillStyle = p.corDestaque;
          const xT = centro ? w / 2 - comp / 2 : bx;
          ctx.fillRect(xT, yT, comp, Math.max(2, m * 0.004 * p.tamanho));
          ctx.restore();
        }
      });

      // ---- Cursor (só no datilografado e no terminal) ----
      if (cursor && (p.entrada === 'datilografado' || p.estilo === 'terminal')) {
        const digitando = letrasVisiveis < totalLetras;
        const pisca = digitando || Math.floor(t * 2.2) % 2 === 0;
        if (pisca && (p.estilo === 'terminal' || digitando)) {
          ctx.fillStyle = p.estilo === 'terminal' ? p.corDestaque : p.corTexto;
          if (p.estilo === 'terminal') ctx.fillRect(cursor.x, cursor.y + cursor.tam * 0.05, cursor.tam * 0.55, cursor.tam * 0.95);
          else ctx.fillRect(cursor.x + cursor.tam * 0.04, cursor.y + cursor.tam * 0.05, Math.max(2, cursor.tam * 0.07), cursor.tam * 0.95);
        }
      }
      ctx.restore();

      if (!tela.transparente) D.grao(ctx, tela, p.grao, t);
    },
  });

  // Ponto de gravação pulsando ou alfinete de mapa, centrado em (x, y).
  function marcador(ctx, D, p, x, y, tam, t, m) {
    ctx.save();
    if (p.marcador === 'ponto') {
      const r = tam * 0.26;
      const a = 0.55 + 0.45 * Math.cos(t * Math.PI * 2 * 0.9);
      ctx.fillStyle = D.rgba(p.corPonto, 0.25 * a);
      ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, D.TAU); ctx.fill();
      ctx.fillStyle = D.rgba(p.corPonto, 0.35 + 0.65 * a);
      ctx.beginPath(); ctx.arc(x, y, r, 0, D.TAU); ctx.fill();
    } else {
      // Alfinete: gota com furo, ponta para baixo.
      const r = tam * 0.3;
      const cy = y - r * 0.35;
      ctx.fillStyle = p.corDestaque;
      ctx.beginPath();
      ctx.arc(x, cy, r, Math.PI * 0.82, Math.PI * 2.18);
      ctx.lineTo(x, cy + r * 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(x, cy, r * 0.4, 0, D.TAU); ctx.fill();
    }
    ctx.restore();
  }

  // Fundo só para a prévia: some quando a exportação é transparente.
  function fundoPrevia(ctx, D, tela, tema, p) {
    if (tela.transparente) return;
    if (p.fundoPrevia === 'tema') { D.fundo(ctx, tela, tema.cores.fundo); return; }
    const w = tela.largura, h = tela.altura;
    const img = D.emCache(['rotulo-cena', Math.round(w), Math.round(h)].join(':'), () => {
      // Manchas borradas que lembram um quadro de vídeo fora de foco.
      const k = 8, cw = Math.ceil(w / k), ch = Math.ceil(h / k);
      const c = D.criarCanvas(cw, ch);
      const g = c.getContext('2d');
      const dados = g.createImageData(cw, ch);
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const n = D.fbm(x / 30, y / 30, 11, 4);
          const ceu = 1 - y / ch;
          const i = (y * cw + x) * 4;
          dados.data[i] = 30 + n * 70 + ceu * 25;
          dados.data[i + 1] = 34 + n * 62 + ceu * 30;
          dados.data[i + 2] = 40 + n * 55 + ceu * 45;
          dados.data[i + 3] = 255;
        }
      }
      g.putImageData(dados, 0, 0);
      return c;
    });
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  }
})();
