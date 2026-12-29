// Quadro de investigação: cartões presos num quadro, ligados por um fio vermelho que se desenha.
(function () {
  'use strict';

  const TIPOS_EXTRA = ['nota', 'nota', 'recorte', 'foto', 'ficha', 'mapa'];
  const CORES_NOTA = ['#f2d65a', '#f5a3b5', '#9fd3e6', '#b6e08f'];
  const CORES_PINO = ['#d9433b', '#e8c13a', '#3b7dd8', '#3fa55b', '#eeeeee'];
  // Proporção (largura, altura) de cada tipo de cartão, relativa ao tamanho base.
  const DIMENSOES = { foto: [1, 1.2], nota: [0.9, 0.9], recorte: [1.15, 0.85], ficha: [1.15, 0.72], mapa: [1.1, 0.85] };

  Estudio.registrar({
    id: 'quadro',
    nome: 'Quadro de investigação',
    descricao: 'Cartões presos num quadro, ligados por um fio vermelho que se desenha.',
    duracao: 10,

    controles: [
      { secao: 'Cartões' },
      {
        id: 'cartoes', tipo: 'lista', rotulo: 'Cartões (o fio segue esta ordem)', max: 12,
        itens: [
          { id: 'texto', tipo: 'texto', rotulo: 'Texto', padrao: 'NOVO CARTÃO' },
          { id: 'tipo', tipo: 'opcoes', rotulo: 'Tipo', padrao: 'foto',
            opcoes: { foto: 'Foto', nota: 'Nota adesiva', recorte: 'Recorte de jornal', ficha: 'Ficha' } },
          { id: 'foto', tipo: 'imagem', rotulo: 'Foto (só no tipo Foto)', padrao: null },
        ],
        padrao: [
          { texto: 'SUSPEITO', tipo: 'foto', foto: null },
          { texto: 'Visto às 23h perto do galpão', tipo: 'nota', foto: null },
          { texto: 'ARMA', tipo: 'foto', foto: null },
          { texto: 'Objeto nunca foi encontrado', tipo: 'recorte', foto: null },
          { texto: 'POLICIAL', tipo: 'foto', foto: null },
        ],
        ajuda: 'Sem foto, o cartão mostra uma silhueta. Fotos não vão no link compartilhado.',
      },
      { id: 'extras', tipo: 'inteiro', rotulo: 'Cartões extras (enfeite)', padrao: 12, min: 0, max: 30,
        ajuda: 'Notas, recortes, fotos e mapas sem conteúdo, só para encher o quadro. Ficam fora do fio.' },
      { id: 'fiosExtras', tipo: 'booleano', rotulo: 'Fios extras entre os enfeites', padrao: true, visivelSe: p => p.extras > 0 },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho dos cartões', padrao: 1, min: 0.6, max: 1.5, passo: 0.05, unidade: '×' },

      { secao: 'Fio e animação' },
      { id: 'corFio', tipo: 'cor', rotulo: 'Cor do fio', padrao: '#c62f2f' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Fio começa em', padrao: 0.8, min: 0, max: 10, passo: 0.1, unidade: 's',
        ajuda: 'O fio é ajustado para chegar ao último cartão perto do fim do vídeo.' },
      { id: 'aparecer', tipo: 'opcoes', rotulo: 'Cartões principais', padrao: 'todos',
        opcoes: { todos: 'Já estão no quadro', conforme: 'Surgem quando o fio chega' } },
      { id: 'destacar', tipo: 'booleano', rotulo: 'Cartão salta quando o fio chega', padrao: true },

      { secao: 'Câmera' },
      { id: 'camera', tipo: 'opcoes', rotulo: 'Câmera', padrao: 'segue', opcoes: { segue: 'Acompanha o fio', fixa: 'Fixa (quadro inteiro)' } },
      { id: 'zoom', tipo: 'numero', rotulo: 'Aproximação', padrao: 1.7, min: 1.1, max: 3, passo: 0.05, unidade: '×', visivelSe: p => p.camera === 'segue' },
      { id: 'afastar', tipo: 'booleano', rotulo: 'Afastar no fim para mostrar tudo', padrao: true, visivelSe: p => p.camera === 'segue' },

      { secao: 'Aparência' },
      { id: 'fundo', tipo: 'opcoes', rotulo: 'Quadro', padrao: 'cortica', opcoes: { cortica: 'Cortiça', feltro: 'Feltro escuro', parede: 'Parede de concreto' } },
      { id: 'luz', tipo: 'numero', rotulo: 'Bordas escuras (luz de luminária)', padrao: 0.55, min: 0, max: 1, passo: 0.05 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, rnd, tela, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const lista = (p.cartoes || []).filter(c => c.texto || c.foto);
      const n = lista.length;
      const base = m * 0.27 * p.tamanho * Math.min(1, Math.sqrt(5 / Math.max(1, n)));
      const margem = m * 0.035;

      // Posição sorteada: entre vários candidatos, fica o mais afastado dos já colocados.
      const colocados = [];
      const posicionar = (r, cw, ch, viesCentro) => {
        const raio = Math.hypot(cw, ch) / 2 * 0.72;
        let melhor = null, nota = -Infinity;
        for (let k = 0; k < 40; k++) {
          const x = margem + cw / 2 + r() * Math.max(0, w - 2 * margem - cw);
          const y = margem + ch / 2 + r() * Math.max(0, h - 2 * margem - ch);
          let d = m * 2;
          for (const q of colocados) d = Math.min(d, Math.hypot(q.x - x, q.y - y) - q.raio - raio);
          const s = d - viesCentro * Math.hypot(x - w / 2, y - h / 2) * 0.3;
          if (s > nota) { nota = s; melhor = { x, y, raio }; }
        }
        colocados.push(melhor);
        return melhor;
      };
      const pino = (x, y, ch, ang) => {
        const dy = -ch / 2 + ch * 0.07;
        return [x - dy * Math.sin(ang), y + dy * Math.cos(ang)];
      };

      const rp = rnd.filho('principais');
      const principais = lista.map((c, i) => {
        const tipo = DIMENSOES[c.tipo] ? c.tipo : 'foto';
        const cw = base * DIMENSOES[tipo][0], ch = base * DIMENSOES[tipo][1];
        const pos = posicionar(rp, cw, ch, 0.35);
        const ang = rp.entre(-7, 7) * Math.PI / 180;
        const img = c.foto && c.foto.width ? c.foto : null;
        return {
          x: pos.x, y: pos.y, cw, ch, ang, pino: pino(pos.x, pos.y, ch, ang), corPino: CORES_PINO[0],
          cv: criarCartao(D, tipo, c.texto, img, cw, ch, rnd.filho('cartao' + i), false, rp.escolher(CORES_NOTA)),
        };
      });

      const re = rnd.filho('extras');
      const extras = [];
      for (let j = 0; j < p.extras; j++) {
        const tipo = re.escolher(TIPOS_EXTRA);
        const cw = base * 0.62 * DIMENSOES[tipo][0], ch = base * 0.62 * DIMENSOES[tipo][1];
        const pos = posicionar(re, cw, ch, 0);
        const ang = re.entre(-11, 11) * Math.PI / 180;
        extras.push({
          x: pos.x, y: pos.y, cw, ch, ang, pino: pino(pos.x, pos.y, ch, ang), corPino: re.escolher(CORES_PINO.slice(1)),
          cv: criarCartao(D, tipo, '', null, cw, ch, rnd.filho('extra' + j), true, re.escolher(CORES_NOTA)),
        });
      }

      // Fio com caimento: curva entre dois pinos, amostrada em pontos.
      const fio = (a, b) => {
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 + d * 0.1 + m * 0.01;
        const pts = [];
        for (let k = 0; k <= 30; k++) {
          const u = k / 30;
          pts.push([(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * cx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * cy + u * u * b[1]]);
        }
        return pts;
      };
      const fios = [];
      for (let i = 0; i + 1 < n; i++) fios.push(fio(principais[i].pino, principais[i + 1].pino));

      // Fios extras: alguns enfeites ligados ao vizinho mais próximo.
      const fiosExtras = [];
      if (p.fiosExtras && extras.length > 1) {
        const rf = rnd.filho('fiosExtras');
        extras.forEach((a, j) => {
          if (!rf.chance(0.4)) return;
          let alvo = null, dist = Infinity;
          extras.forEach((b, k) => { if (k !== j) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < dist) { dist = d; alvo = b; } } });
          if (alvo && dist < m * 0.6) fiosExtras.push(fio(a.pino, alvo.pino));
        });
      }
      return { principais, extras, fios, fiosExtras };
    },

    desenhar({ ctx, t, p, cena, tela, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const { principais, extras, fios, fiosExtras } = cena;
      const n = principais.length;

      // ---- Cronograma ----
      const t0 = p.inicio;
      const segue = p.camera === 'segue';
      const folgaFim = segue && p.afastar ? 1.6 : 0.6;
      const total = Math.max(0.5, tela.duracao * 0.92 - t0 - folgaFim);
      const seg = n > 1 ? total / (n - 1) : 0;
      const desenhoFio = seg * 0.7;
      const progressoFio = i => D.suave.entradaSaida(D.fase(t, t0 + i * seg, desenhoFio));
      const chegada = i => (i === 0 ? t0 : t0 + (i - 1) * seg + desenhoFio);
      const fimFio = n > 1 ? chegada(n - 1) : t0;

      // ---- Câmera ----
      let Z = 1, fx = w / 2, fy = h / 2;
      if (segue && n) {
        let i = 0;
        while (i < n - 2 && t >= t0 + (i + 1) * seg) i++;
        const e = n > 1 ? progressoFio(i) : 0;
        const a = principais[i], b = principais[Math.min(n - 1, i + 1)];
        fx = D.lerp(a.x, b.x, e); fy = D.lerp(a.y, b.y, e);
        Z = p.zoom;
        if (p.afastar) {
          const k = D.suave.entradaSaida(D.fase(t, fimFio + 0.4, 1.2));
          Z = D.lerp(Z, 1, k); fx = D.lerp(fx, w / 2, k); fy = D.lerp(fy, h / 2, k);
        }
        const mx = w / (2 * Z), my = h / (2 * Z);
        fx = D.limitar(fx, mx, w - mx); fy = D.limitar(fy, my, h - my);
      }
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(Z, Z);
      ctx.translate(-fx, -fy);

      if (!tela.transparente) ctx.drawImage(textura(D, w, h, p.fundo), 0, 0, w, h);

      // ---- Enfeites ----
      extras.forEach((c, j) => desenharCartao(ctx, D, c, D.suave.saida(D.fase(t, j * 0.025, 0.3)), 0, m));
      ctx.save();
      ctx.globalAlpha = 0.55 * D.fase(t, 0.2, 0.5);
      fiosExtras.forEach(pts => desenharFio(ctx, D, pts, 1, p.corFio, m * 0.8));
      ctx.restore();
      extras.forEach((c, j) => desenharPino(ctx, D, c, D.fase(t, j * 0.025 + 0.15, 0.15), m));

      // ---- Cartões principais ----
      const aparicao = principais.map((c, i) => (p.aparecer === 'conforme'
        ? D.suave.saida(D.fase(t, chegada(i) - (i === 0 ? 0.5 : 0.18), 0.3))
        : D.suave.saida(D.fase(t, 0.15 + i * 0.08, 0.35))));
      principais.forEach((c, i) => {
        const salto = p.destacar ? Math.sin(Math.PI * D.fase(t, chegada(i), 0.35)) : 0;
        desenharCartao(ctx, D, c, aparicao[i], salto, m);
      });
      fios.forEach((pts, i) => desenharFio(ctx, D, pts, progressoFio(i), p.corFio, m));
      principais.forEach((c, i) => desenharPino(ctx, D, c, D.fase(t, (p.aparecer === 'conforme' ? chegada(i) - 0.05 : 0.3 + i * 0.08), 0.15), m));
      ctx.restore();

      if (!tela.transparente) {
        D.vinheta(ctx, tela, p.luz * 0.85, '#000000');
        D.grao(ctx, tela, p.grao, t);
      }
    },
  });

  // ---------- Desenho por quadro ----------

  function desenharCartao(ctx, D, c, a, salto, m) {
    if (a <= 0) return;
    const s = D.lerp(1.25, 1, a) + salto * 0.07;
    ctx.save();
    ctx.globalAlpha = Math.min(1, a * 1.4);
    ctx.translate(c.x, c.y);
    ctx.rotate(c.ang);
    ctx.scale(s, s);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = m * (0.012 + salto * 0.02);
    ctx.shadowOffsetX = m * 0.004;
    ctx.shadowOffsetY = m * (0.008 + salto * 0.01);
    ctx.drawImage(c.cv, -c.cw / 2, -c.ch / 2, c.cw, c.ch);
    ctx.restore();
  }

  function desenharFio(ctx, D, pts, k, cor, m) {
    if (k <= 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Sombra do fio no quadro.
    ctx.translate(m * 0.004, m * 0.007);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = m * 0.005;
    D.tracoParcial(ctx, pts, k);
    ctx.translate(-m * 0.004, -m * 0.007);
    ctx.strokeStyle = cor;
    ctx.lineWidth = m * 0.0045;
    D.tracoParcial(ctx, pts, k);
    // Brilho fino, como fio de lã.
    ctx.strokeStyle = D.rgba(D.misturar(cor, '#ffffff', 0.5), 0.35);
    ctx.lineWidth = m * 0.0012;
    D.tracoParcial(ctx, pts, k);
    ctx.restore();
  }

  function desenharPino(ctx, D, c, a, m) {
    if (a <= 0) return;
    const [x, y] = c.pino;
    const r = m * 0.011 * D.lerp(1.6, 1, D.suave.saida(a));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.arc(x + r * 0.5, y + r * 0.8, r, 0, D.TAU); ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, D.misturar(c.corPino, '#ffffff', 0.6));
    g.addColorStop(0.5, c.corPino);
    g.addColorStop(1, D.misturar(c.corPino, '#000000', 0.45));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, D.TAU); ctx.fill();
    ctx.restore();
  }

  // ---------- Fundo do quadro (gerado uma vez) ----------

  function textura(D, w, h, tipo) {
    const W = Math.round(w), H = Math.round(h);
    return D.emCache(['quadro-fundo', W, H, tipo].join(':'), () => {
      const c = D.criarCanvas(W, H);
      const g = c.getContext('2d');
      const img = g.createImageData(W, H);
      const base = { cortica: [172, 128, 84], feltro: [42, 62, 51], parede: [124, 123, 118] }[tipo] || [172, 128, 84];
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const manchas = D.fbm(x / 90, y / 90, 7, 3) - 0.5;
          const hs = D.hash(x, y, 3);
          let v;
          if (tipo === 'feltro') v = manchas * 22 + (hs - 0.5) * 16;
          else if (tipo === 'parede') v = manchas * 40 + (hs - 0.5) * 18 + (hs < 0.006 ? -30 : 0);
          else {
            // Cortiça: grânulos escuros e claros sobre manchas.
            const gr = D.hash(x >> 1, y >> 1, 5);
            v = manchas * 36 + (gr < 0.14 ? -50 * (1 - gr / 0.14) : gr > 0.93 ? 28 : 0) + (hs - 0.5) * 14;
          }
          const i = (y * W + x) * 4;
          img.data[i] = base[0] + v; img.data[i + 1] = base[1] + v * 0.9; img.data[i + 2] = base[2] + v * 0.8;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      return c;
    });
  }

  // ---------- Cartões (desenhados uma vez em canvas próprio) ----------

  function criarCartao(D, tipo, texto, img, cw, ch, r, extra, corNota) {
    const k = 2;
    const cv = D.criarCanvas(cw * k, ch * k);
    const g = cv.getContext('2d');
    g.scale(k, k);
    texto = String(texto || '');
    const tinta = '#26241f';

    if (tipo === 'foto') {
      g.fillStyle = '#f3f0e8';
      g.fillRect(0, 0, cw, ch);
      const mg = cw * 0.07, px = mg, py = mg, pw = cw - 2 * mg, ph = ch - mg - ch * 0.2;
      g.save();
      g.beginPath(); g.rect(px, py, pw, ph); g.clip();
      if (img) {
        const s = Math.max(pw / img.width, ph / img.height);
        g.filter = 'grayscale(0.35) contrast(1.05)';
        g.drawImage(img, px + (pw - img.width * s) / 2, py + (ph - img.height * s) / 2, img.width * s, img.height * s);
        g.filter = 'none';
      } else silhueta(g, px, py, pw, ph);
      g.restore();
      if (extra) rabiscos(g, D, r, cw * 0.2, ch - ch * 0.12, cw * 0.6, 1, ch * 0.02, tinta);
      else if (texto) {
        g.fillStyle = tinta;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = D.fonte(ch * 0.08, 'Special Elite', 400);
        g.fillText(texto, cw / 2, ch - ch * 0.1, cw * 0.9);
      }
    } else if (tipo === 'nota') {
      g.fillStyle = corNota;
      g.fillRect(0, 0, cw, ch);
      const gr = g.createLinearGradient(0, 0, cw * 0.3, ch);
      gr.addColorStop(0, 'rgba(0,0,0,0.08)'); gr.addColorStop(0.25, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)');
      g.fillStyle = gr;
      g.fillRect(0, 0, cw, ch);
      if (extra) rabiscos(g, D, r, cw * 0.12, ch * 0.3, cw * 0.76, r.inteiro(2, 4), ch * 0.14, tinta);
      else {
        g.fillStyle = tinta;
        g.textAlign = 'center';
        g.textBaseline = 'top';
        let f = cw * 0.12, linhas;
        for (let i = 0; i < 8; i++) {
          g.font = D.fonte(f, 'Special Elite', 400);
          linhas = D.quebrarLinhas(g, texto, cw * 0.82);
          if (linhas.length * f * 1.2 <= ch * 0.78) break;
          f *= 0.88;
        }
        const y0 = ch / 2 - (linhas.length * f * 1.2) / 2 + ch * 0.03;
        linhas.forEach((l, i) => g.fillText(l, cw / 2, y0 + i * f * 1.2));
      }
    } else if (tipo === 'recorte') {
      // Bordas rasgadas.
      g.beginPath();
      const passos = 18, j = Math.min(cw, ch) * 0.025;
      for (let i = 0; i <= passos; i++) g.lineTo(cw * i / passos, r.entre(0, j));
      for (let i = 0; i <= passos; i++) g.lineTo(cw - r.entre(0, j), ch * i / passos);
      for (let i = passos; i >= 0; i--) g.lineTo(cw * i / passos, ch - r.entre(0, j));
      for (let i = passos; i >= 0; i--) g.lineTo(r.entre(0, j), ch * i / passos);
      g.closePath();
      g.fillStyle = '#e8e3d4';
      g.fill();
      g.clip();
      const mg = cw * 0.08;
      let y = ch * 0.1;
      g.fillStyle = tinta;
      if (extra) {
        for (let i = 0; i < 2; i++) { g.fillRect(mg, y, (cw - 2 * mg) * r.entre(0.5, 1), ch * 0.06); y += ch * 0.09; }
      } else {
        g.textAlign = 'left';
        g.textBaseline = 'top';
        const f = ch * 0.11;
        g.font = D.fonte(f, 'Sistema serifada', 700);
        const linhas = D.quebrarLinhas(g, texto.toUpperCase(), cw - 2 * mg).slice(0, 3);
        linhas.forEach(l => { g.fillText(l, mg, y, cw - 2 * mg); y += f * 1.1; });
      }
      y += ch * 0.04;
      // Colunas de texto ilegível e uma foto cinza.
      const colW = (cw - 2 * mg - cw * 0.04) / 2;
      g.fillStyle = 'rgba(40,38,34,0.45)';
      const fotoCol = r.inteiro(0, 1);
      for (let col = 0; col < 2; col++) {
        const x = mg + col * (colW + cw * 0.04);
        let yy = y;
        if (col === fotoCol) {
          g.fillStyle = 'rgba(40,38,34,0.3)';
          g.fillRect(x, yy, colW, ch * 0.22);
          g.fillStyle = 'rgba(40,38,34,0.45)';
          yy += ch * 0.26;
        }
        while (yy < ch - mg) {
          g.fillRect(x, yy, colW * r.entre(0.7, 1), ch * 0.018);
          yy += ch * 0.04;
        }
      }
    } else if (tipo === 'ficha') {
      g.fillStyle = '#fbfaf5';
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = 'rgba(200,60,60,0.7)';
      g.fillRect(0, ch * 0.24, cw, Math.max(1, ch * 0.01));
      g.fillStyle = 'rgba(80,130,200,0.45)';
      for (let y = ch * 0.38; y < ch; y += ch * 0.13) g.fillRect(0, y, cw, Math.max(1, ch * 0.006));
      if (extra) {
        rabiscos(g, D, r, cw * 0.08, ch * 0.16, cw * 0.5, 1, 0, tinta);
        rabiscos(g, D, r, cw * 0.08, ch * 0.34, cw * 0.8, r.inteiro(1, 3), ch * 0.13, tinta);
      } else {
        g.fillStyle = tinta;
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        const f = ch * 0.1;
        g.font = D.fonte(f, 'Special Elite', 400);
        const linhas = D.quebrarLinhas(g, texto, cw * 0.86).slice(0, 5);
        linhas.forEach((l, i) => g.fillText(l, cw * 0.07, (i === 0 ? ch * 0.2 : ch * 0.36 + i * ch * 0.13)));
      }
    } else {
      // Pedaço de mapa fictício (só nos enfeites).
      g.fillStyle = '#e6dfc8';
      g.fillRect(0, 0, cw, ch);
      g.strokeStyle = 'rgba(120,160,200,0.8)';
      g.lineWidth = ch * 0.05;
      g.beginPath(); g.moveTo(0, ch * r.entre(0.2, 0.8));
      g.quadraticCurveTo(cw * 0.5, ch * r.entre(0, 1), cw, ch * r.entre(0.2, 0.8)); g.stroke();
      g.strokeStyle = 'rgba(90,80,60,0.5)';
      g.lineWidth = Math.max(1, ch * 0.012);
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        if (i % 2) { const x = r() * cw; g.moveTo(x, 0); g.lineTo(x + r.entre(-0.2, 0.2) * cw, ch); }
        else { const y = r() * ch; g.moveTo(0, y); g.lineTo(cw, y + r.entre(-0.2, 0.2) * ch); }
        g.stroke();
      }
      g.strokeStyle = 'rgba(200,40,40,0.85)';
      g.lineWidth = Math.max(1, ch * 0.025);
      g.beginPath(); g.ellipse(cw * r.entre(0.3, 0.7), ch * r.entre(0.3, 0.7), cw * 0.12, ch * 0.12, 0, 0, D.TAU); g.stroke();
    }

    // Enfeites ficam um pouco mais escuros que os cartões principais.
    if (extra) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(0,0,0,0.14)';
      g.fillRect(0, 0, cw, ch);
    }
    return cv;
  }

  // Silhueta de pessoa para fotos sem imagem.
  function silhueta(g, x, y, w, h) {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#4a4d52'); gr.addColorStop(1, '#25272b');
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    g.fillStyle = '#6b6f75';
    g.beginPath(); g.arc(x + w / 2, y + h * 0.4, w * 0.17, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x + w / 2, y + h * 1.02, w * 0.38, h * 0.4, 0, 0, Math.PI * 2); g.fill();
  }

  // Linhas onduladas que imitam letra à mão.
  function rabiscos(g, D, r, x, y, larg, linhas, passo, cor) {
    g.save();
    g.strokeStyle = D.rgba(cor, 0.75);
    g.lineWidth = Math.max(1, larg * 0.02);
    g.lineCap = 'round';
    for (let i = 0; i < linhas; i++) {
      const l = larg * r.entre(0.55, 1);
      const yy = y + i * passo;
      const sem = r.inteiro(0, 99999);
      g.beginPath();
      for (let k = 0; k <= 40; k++) {
        const u = k / 40;
        const px = x + u * l;
        const py = yy + Math.sin(u * 38 + sem) * larg * 0.025 + (D.ruido2(u * 6, 0, sem) - 0.5) * larg * 0.04;
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
    }
    g.restore();
  }
})();
