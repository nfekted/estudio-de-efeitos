// Utilidades de desenho para os efeitos: suavizações, ruído, cores, texto e texturas geradas.
// Tudo aqui é determinístico: nada usa Math.random.
(function (E) {
  'use strict';

  const D = {};

  // ---------- Fontes ----------
  // Nome que aparece no tema -> pilha CSS. As três primeiras estão embutidas em fontes/fontes.css.
  D.FONTES = {
    'Oswald': '"Oswald", "Arial Narrow", sans-serif',
    'IBM Plex Mono': '"IBM Plex Mono", "Consolas", monospace',
    'Special Elite': '"Special Elite", "Courier New", monospace',
    'Sistema sem serifa': 'system-ui, "Segoe UI", Arial, sans-serif',
    'Sistema serifada': 'Georgia, "Times New Roman", serif',
  };

  D.fonte = function (tamanho, familia, peso) {
    const pilha = D.FONTES[familia] || ('"' + familia + '", sans-serif');
    return (peso || 400) + ' ' + Math.max(1, tamanho).toFixed(1) + 'px ' + pilha;
  };

  // ---------- Matemática ----------
  D.lerp = (a, b, t) => a + (b - a) * t;
  D.limitar = (v, min, max) => (v < min ? min : v > max ? max : v);
  D.mapear = (v, a, b, c, d) => c + (d - c) * ((v - a) / (b - a));
  // Progresso 0..1 de uma etapa que começa em "inicio" e dura "duracao" segundos.
  D.fase = (t, inicio, duracao) => (duracao <= 0 ? (t >= inicio ? 1 : 0) : D.limitar((t - inicio) / duracao, 0, 1));
  D.frac = v => v - Math.floor(v);
  D.TAU = Math.PI * 2;

  D.suave = {
    linear: t => t,
    entrada: t => t * t * t,
    saida: t => 1 - Math.pow(1 - t, 3),
    entradaSaida: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    seno: t => -(Math.cos(Math.PI * t) - 1) / 2,
    saidaVolta: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    saidaElastica: t => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1),
  };

  // ---------- Ruído determinístico ----------
  // Hash de inteiros -> [0, 1). Útil para "aleatório por posição ou por quadro".
  D.hash = function (a, b, c) {
    let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ ((b | 0) + 0x7f4a7c15), 0xc2b2ae35);
    h = Math.imul(h ^ ((c | 0) + 0x165667b1), 0x27d4eb2f);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
    return (h >>> 0) / 4294967296;
  };

  // Ruído de valor 2D suave, em [0, 1).
  D.ruido2 = function (x, y, semente) {
    const s = semente | 0;
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = D.hash(xi, yi, s), b = D.hash(xi + 1, yi, s);
    const c = D.hash(xi, yi + 1, s), d = D.hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };

  // Soma de oitavas de ruído (fractal), em [0, 1).
  D.fbm = function (x, y, semente, oitavas) {
    let total = 0, amp = 0.5, freq = 1, norma = 0;
    for (let i = 0; i < (oitavas || 4); i++) {
      total += amp * D.ruido2(x * freq, y * freq, (semente | 0) + i * 31);
      norma += amp; amp *= 0.5; freq *= 2;
    }
    return total / norma;
  };

  // ---------- Cores ----------
  D.rgb = function (hex) {
    let h = String(hex || '#000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h.slice(0, 6), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  D.hex = (r, g, b) => '#' + [r, g, b].map(v => D.limitar(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  D.rgba = function (hex, alfa) {
    const c = D.rgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + D.limitar(alfa, 0, 1).toFixed(3) + ')';
  };
  D.misturar = function (a, b, t) {
    const x = D.rgb(a), y = D.rgb(b);
    return D.hex(D.lerp(x[0], y[0], t), D.lerp(x[1], y[1], t), D.lerp(x[2], y[2], t));
  };
  D.luminancia = function (hex) {
    const c = D.rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  // Cor de texto legível sobre o fundo informado.
  D.contraste = (fundo, escuro, claro) => (D.luminancia(fundo) > 0.35 ? (escuro || '#111111') : (claro || '#ffffff'));

  // ---------- Desenho básico ----------
  // Pinta o fundo, exceto quando a exportação pede fundo transparente.
  D.fundo = function (ctx, tela, cor) {
    if (tela.transparente) return;
    ctx.save();
    ctx.fillStyle = cor;
    ctx.fillRect(-2, -2, tela.largura + 4, tela.altura + 4);
    ctx.restore();
  };

  D.retArredondado = function (ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  // Desenha uma linha poligonal só até "progresso" (0..1) do comprimento total.
  D.tracoParcial = function (ctx, pontos, progresso) {
    if (pontos.length < 2 || progresso <= 0) return;
    let total = 0;
    const seg = [];
    for (let i = 1; i < pontos.length; i++) {
      const l = Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]);
      seg.push(l); total += l;
    }
    let resta = total * D.limitar(progresso, 0, 1);
    ctx.beginPath();
    ctx.moveTo(pontos[0][0], pontos[0][1]);
    for (let i = 1; i < pontos.length && resta > 0; i++) {
      const l = seg[i - 1];
      if (resta >= l) { ctx.lineTo(pontos[i][0], pontos[i][1]); resta -= l; }
      else {
        const k = resta / l;
        ctx.lineTo(D.lerp(pontos[i - 1][0], pontos[i][0], k), D.lerp(pontos[i - 1][1], pontos[i][1], k));
        resta = 0;
      }
    }
    ctx.stroke();
  };

  // ---------- Texto ----------
  // Quebra o texto em linhas que caibam em larguraMax (respeita \n). Use depois de definir ctx.font.
  D.quebrarLinhas = function (ctx, texto, larguraMax) {
    const linhas = [];
    String(texto == null ? '' : texto).split('\n').forEach(par => {
      const palavras = par.split(/\s+/).filter(Boolean);
      if (!palavras.length) { linhas.push(''); return; }
      let atual = palavras[0];
      for (let i = 1; i < palavras.length; i++) {
        const teste = atual + ' ' + palavras[i];
        if (ctx.measureText(teste).width <= larguraMax) atual = teste;
        else { linhas.push(atual); atual = palavras[i]; }
      }
      linhas.push(atual);
    });
    return linhas;
  };

  // Escreve texto quebrado em linhas. Devolve a altura ocupada.
  D.textoQuebrado = function (ctx, texto, x, y, larguraMax, alturaLinha, maxLinhas) {
    let linhas = D.quebrarLinhas(ctx, texto, larguraMax);
    if (maxLinhas && linhas.length > maxLinhas) {
      linhas = linhas.slice(0, maxLinhas);
      linhas[maxLinhas - 1] += '…';
    }
    linhas.forEach((l, i) => ctx.fillText(l, x, y + i * alturaLinha));
    return linhas.length * alturaLinha;
  };

  // ---------- Canvas auxiliares e texturas ----------
  D.criarCanvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };

  const cacheTexturas = new Map();
  function emCache(chave, criar) {
    if (cacheTexturas.has(chave)) return cacheTexturas.get(chave);
    if (cacheTexturas.size > 40) cacheTexturas.delete(cacheTexturas.keys().next().value);
    const v = criar();
    cacheTexturas.set(chave, v);
    return v;
  }
  D.emCache = emCache;

  // Ladrilho de ruído (pixels claros e escuros com transparência), usado em grão e estática.
  D.texturaRuido = function (tamanho, semente) {
    return emCache('ruido:' + tamanho + ':' + semente, () => {
      const c = D.criarCanvas(tamanho, tamanho);
      const g = c.getContext('2d');
      const img = g.createImageData(tamanho, tamanho);
      for (let i = 0; i < tamanho * tamanho; i++) {
        const v = D.hash(i, semente, 7);
        const claro = v > 0.5;
        img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = claro ? 255 : 0;
        img.data[i * 4 + 3] = Math.abs(v - 0.5) * 2 * 255;
      }
      g.putImageData(img, 0, 0);
      return c;
    });
  };

  // Grão de filme sobre a tela inteira. Muda a cada quadro de forma determinística.
  D.grao = function (ctx, tela, intensidade, t) {
    if (intensidade <= 0) return;
    const tile = D.texturaRuido(256, 11);
    const quadro = Math.floor(t * 24);
    ctx.save();
    ctx.globalAlpha = D.limitar(intensidade, 0, 1) * 0.35;
    const pad = ctx.createPattern(tile, 'repeat');
    const dx = Math.floor(D.hash(quadro, 1, 3) * 256), dy = Math.floor(D.hash(quadro, 2, 3) * 256);
    ctx.translate(-dx, -dy);
    ctx.fillStyle = pad;
    ctx.fillRect(0, 0, tela.largura + 256, tela.altura + 256);
    ctx.restore();
  };

  // Escurece as bordas.
  D.vinheta = function (ctx, tela, intensidade, cor) {
    if (intensidade <= 0) return;
    const cx = tela.largura / 2, cy = tela.altura / 2;
    const r = Math.hypot(cx, cy);
    const gr = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
    gr.addColorStop(0, D.rgba(cor || '#000000', 0));
    gr.addColorStop(1, D.rgba(cor || '#000000', D.limitar(intensidade, 0, 1)));
    ctx.save();
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, tela.largura, tela.altura);
    ctx.restore();
  };

  /**
   * Folha de papel gerada por código (canvas em cache).
   * estilo: 'limpo' | 'envelhecido' | 'fotocopia' | 'amassado'
   */
  D.papel = function (largura, altura, estilo, semente) {
    const w = Math.round(largura), h = Math.round(altura);
    const s = E.aleatorio.hash('papel:' + semente) % 100000;
    return emCache(['papel', w, h, estilo, s].join(':'), () => {
      const c = D.criarCanvas(w, h);
      const g = c.getContext('2d');
      const base = { limpo: '#f5f2ea', envelhecido: '#e9dcbc', fotocopia: '#eeeeec', amassado: '#f1ece0' }[estilo] || '#f5f2ea';
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);

      // Manchas suaves: ruído em baixa resolução ampliado.
      const pw = Math.ceil(w / 10), ph = Math.ceil(h / 10);
      const peq = D.criarCanvas(pw, ph);
      const gp = peq.getContext('2d');
      const im = gp.createImageData(pw, ph);
      const forca = { limpo: 0.05, envelhecido: 0.28, fotocopia: 0.08, amassado: 0.12 }[estilo] || 0.05;
      const tom = estilo === 'envelhecido' ? [120, 85, 30] : [90, 90, 90];
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        const n = D.fbm(x / 14, y / 14, s, 4);
        const borda = Math.max(Math.abs(x / pw - 0.5), Math.abs(y / ph - 0.5)) * 2;
        let a = Math.max(0, n - 0.45) * 2 * forca + Math.pow(borda, 6) * forca * 1.6;
        const i = (y * pw + x) * 4;
        im.data[i] = tom[0]; im.data[i + 1] = tom[1]; im.data[i + 2] = tom[2];
        im.data[i + 3] = D.limitar(a, 0, 1) * 255;
      }
      gp.putImageData(im, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(peq, 0, 0, w, h);

      // Fibras e pontinhos finos.
      const img = g.getImageData(0, 0, w, h);
      const d = img.data;
      const fino = { limpo: 10, envelhecido: 16, fotocopia: 22, amassado: 14 }[estilo] || 10;
      for (let i = 0; i < w * h; i++) {
        const v = (D.hash(i, s, 1) - 0.5) * fino;
        d[i * 4] += v; d[i * 4 + 1] += v; d[i * 4 + 2] += v;
      }
      if (estilo === 'fotocopia') {
        // Pontos de toner.
        for (let k = 0; k < w * h * 0.0015; k++) {
          const p = Math.floor(D.hash(k, s, 9) * w * h);
          const v = 60 + D.hash(k, s, 10) * 80;
          d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v;
        }
      }
      g.putImageData(img, 0, 0);

      if (estilo === 'fotocopia') {
        // Faixas escuras nas bordas, típicas de cópia.
        const gr = g.createLinearGradient(0, 0, w, 0);
        gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.03, 'rgba(0,0,0,0)');
        gr.addColorStop(0.97, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }

      if (estilo === 'envelhecido') {
        // Marca de copo.
        const cx = w * (0.55 + D.hash(1, s, 4) * 0.35), cy = h * (0.6 + D.hash(2, s, 4) * 0.3), r = w * 0.09;
        g.strokeStyle = 'rgba(120,80,30,0.18)';
        g.lineWidth = w * 0.006;
        g.beginPath();
        for (let a = 0; a <= 1.75 * Math.PI; a += 0.05) {
          const rr = r * (1 + (D.ruido2(a * 2, 0, s) - 0.5) * 0.08);
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }

      if (estilo === 'amassado') {
        // Vincos: linhas com um lado claro e outro escuro.
        for (let k = 0; k < 9; k++) {
          const x1 = D.hash(k, s, 21) * w, y1 = D.hash(k, s, 22) * h;
          const ang = D.hash(k, s, 23) * Math.PI;
          const len = (0.4 + D.hash(k, s, 24) * 0.8) * Math.max(w, h);
          const dx = Math.cos(ang) * len / 2, dy = Math.sin(ang) * len / 2;
          const nx = -Math.sin(ang), ny = Math.cos(ang);
          for (const [lado, cor] of [[1, 'rgba(255,255,255,0.35)'], [-1, 'rgba(0,0,0,0.10)']]) {
            g.strokeStyle = cor;
            g.lineWidth = w * 0.004;
            g.beginPath();
            g.moveTo(x1 - dx + nx * lado * 1.5, y1 - dy + ny * lado * 1.5);
            g.lineTo(x1 + dx + nx * lado * 1.5, y1 + dy + ny * lado * 1.5);
            g.stroke();
          }
        }
      }
      return c;
    });
  };

  E.desenho = D;
})(window.Estudio);
