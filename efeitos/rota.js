// Rota em mapa antigo: pergaminho com geografia fictícia sorteada; uma linha tracejada
// percorre os pontos da lista e cada nome aparece quando a rota chega nele.
(function () {
  'use strict';

  Estudio.registrar({
    id: 'rota',
    nome: 'Rota em mapa antigo',
    descricao: 'Mapa fictício em pergaminho; a rota tracejada passa pelos lugares da lista.',
    duracao: 12,

    controles: [
      { secao: 'Rota' },
      { id: 'titulo', tipo: 'texto', rotulo: 'Título (opcional)', padrao: 'A JORNADA' },
      {
        id: 'pontos', tipo: 'lista', rotulo: 'Lugares (a rota segue esta ordem)', max: 12,
        itens: [{ id: 'nome', tipo: 'texto', rotulo: 'Nome', padrao: 'Novo lugar' }],
        padrao: [{ nome: 'Ponto de partida' }, { nome: 'Vale do norte' }, { nome: 'Deserto' }, { nome: 'Monte' }, { nome: 'Destino' }],
        ajuda: 'O mapa e a posição dos lugares são sorteados pela semente. Sorteie até gostar do traçado.',
      },
      { id: 'direcao', tipo: 'opcoes', rotulo: 'Direção da rota', padrao: 'descendo',
        opcoes: { descendo: 'De cima para baixo', subindo: 'De baixo para cima', direita: 'Da esquerda para a direita', esquerda: 'Da direita para a esquerda' } },
      { id: 'linha', tipo: 'opcoes', rotulo: 'Linha', padrao: 'tracejada', opcoes: { tracejada: 'Tracejada', pontilhada: 'Pontilhada', continua: 'Contínua' } },
      { id: 'pausas', tipo: 'booleano', rotulo: 'Parar um pouco em cada lugar', padrao: true },

      { secao: 'Mapa' },
      { id: 'mar', tipo: 'numero', rotulo: 'Quantidade de mar', padrao: 0.45, min: 0, max: 1, passo: 0.05 },
      { id: 'montanhas', tipo: 'booleano', rotulo: 'Montanhas', padrao: true },
      { id: 'rosa', tipo: 'booleano', rotulo: 'Rosa dos ventos', padrao: true },
      { id: 'moldura', tipo: 'booleano', rotulo: 'Moldura', padrao: true },
      { id: 'papel', tipo: 'opcoes', rotulo: 'Papel', padrao: 'envelhecido', opcoes: { envelhecido: 'Pergaminho', limpo: 'Claro', amassado: 'Amassado' } },

      { secao: 'Câmera' },
      { id: 'camera', tipo: 'opcoes', rotulo: 'Câmera', padrao: 'segue', opcoes: { segue: 'Acompanha a rota', fixa: 'Fixa (mapa inteiro)' } },
      { id: 'zoom', tipo: 'numero', rotulo: 'Aproximação', padrao: 1.7, min: 1.1, max: 3, passo: 0.05, unidade: '×', visivelSe: p => p.camera === 'segue' },
      { id: 'afastar', tipo: 'booleano', rotulo: 'Afastar no fim para mostrar tudo', padrao: true, visivelSe: p => p.camera === 'segue' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Rota começa em', padrao: 0.8, min: 0, max: 10, passo: 0.1, unidade: 's' },

      { secao: 'Cores' },
      { id: 'corRota', tipo: 'cor', rotulo: 'Rota', padrao: '#a8281e' },
      { id: 'corTinta', tipo: 'cor', rotulo: 'Tinta do mapa', padrao: '#3a2a1a' },
      { id: 'corMar', tipo: 'cor', rotulo: 'Mar', padrao: '#6f8c8a' },
      { id: 'luz', tipo: 'numero', rotulo: 'Bordas escuras', padrao: 0.45, min: 0, max: 1, passo: 0.05 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.25, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, rnd, tela, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const nomes = (p.pontos || []).map(x => String(x.nome || '').trim()).filter(Boolean);
      const n = nomes.length;

      // ---- Lugares: avançam na direção escolhida, desviando para os lados ----
      const rp = rnd.filho('pontos');
      const horizontal = p.direcao === 'direita' || p.direcao === 'esquerda';
      const invertido = p.direcao === 'subindo' || p.direcao === 'esquerda';
      const pontos = [];
      let lateral = rp.entre(0.35, 0.65);
      for (let i = 0; i < n; i++) {
        const ao = n > 1 ? i / (n - 1) : 0.5;
        const longo = invertido ? 1 - ao : ao;
        if (i > 0) lateral = D.limitar(lateral + rp.entre(-0.32, 0.32), 0.2, 0.8);
        const jit = rp.entre(-0.03, 0.03);
        const x = horizontal ? w * (0.16 + 0.68 * longo + jit) : w * lateral;
        const y = horizontal ? h * (0.25 + 0.5 * lateral) : h * (0.2 + 0.62 * longo + jit);
        pontos.push({ nome: nomes[i], x, y });
      }

      // Caminho suave (Catmull-Rom) entre os lugares, com o comprimento acumulado.
      const caminho = [];
      const indiceDoPonto = [];
      for (let i = 0; i < n; i++) {
        indiceDoPonto.push(caminho.length);
        if (i === n - 1) { caminho.push([pontos[i].x, pontos[i].y]); break; }
        const p0 = pontos[Math.max(0, i - 1)], p1 = pontos[i], p2 = pontos[i + 1], p3 = pontos[Math.min(n - 1, i + 2)];
        for (let k = 0; k < 24; k++) {
          const u = k / 24, u2 = u * u, u3 = u2 * u;
          const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
          caminho.push([cr(p0.x, p1.x, p2.x, p3.x), cr(p0.y, p1.y, p2.y, p3.y)]);
        }
      }
      const acum = [0];
      for (let i = 1; i < caminho.length; i++) acum.push(acum[i - 1] + Math.hypot(caminho[i][0] - caminho[i - 1][0], caminho[i][1] - caminho[i - 1][1]));

      // ---- Relevo: ruído + elevação perto da rota (a rota fica sempre em terra) ----
      const semente = rnd.filho('mapa').inteiro(0, 99999);
      const G = 4;                                   // grade grossa: 1 amostra a cada 4 px
      const gw = Math.ceil(w / G) + 1, gh = Math.ceil(h / G) + 1;
      const elev = new Float32Array(gw * gh);
      const amostras = caminho.filter((_, i) => i % 3 === 0);
      const sig = m * 0.11;
      for (let gy = 0; gy < gh; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          const x = gx * G, y = gy * G;
          let d2 = Infinity;
          for (const a of amostras) { const dx = a[0] - x, dy = a[1] - y; const q = dx * dx + dy * dy; if (q < d2) d2 = q; }
          const perto = n ? Math.exp(-d2 / (2 * sig * sig)) : 0;
          elev[gy * gw + gx] = D.fbm(x / (m * 0.32), y / (m * 0.32), semente, 5) - 0.12 - p.mar * 0.7 + perto * 0.6;
        }
      }
      const E = (x, y) => {
        const fx = D.limitar(x / G, 0, gw - 1.001), fy = D.limitar(y / G, 0, gh - 1.001);
        const ix = Math.floor(fx), iy = Math.floor(fy), ux = fx - ix, uy = fy - iy;
        const a = elev[iy * gw + ix], b = elev[iy * gw + ix + 1], c = elev[(iy + 1) * gw + ix], d = elev[(iy + 1) * gw + ix + 1];
        return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
      };

      // ---- Desenho do mapa (uma vez) ----
      const mapa = D.criarCanvas(w, h);
      const g = mapa.getContext('2d');
      g.drawImage(D.papel(w, h, p.papel, 'rota:' + semente), 0, 0, w, h);

      // Mar, linha da costa e hachuras paralelas à costa, em meia resolução.
      const R = 2, rw = Math.ceil(w / R), rh = Math.ceil(h / R);
      const camada = D.criarCanvas(rw, rh);
      const cg = camada.getContext('2d');
      const img = cg.createImageData(rw, rh);
      const mar = D.rgb(p.corMar), tinta = D.rgb(p.corTinta);
      for (let y = 0; y < rh; y++) {
        for (let x = 0; x < rw; x++) {
          const e = E(x * R, y * R);
          const i = (y * rw + x) * 4;
          let cor = null, a = 0;
          if (Math.abs(e) < 0.006) { cor = tinta; a = 0.85; }                     // costa
          else if (e < 0) {
            const prof = -e;
            const onda = D.frac(prof * 34);
            if (prof < 0.12 && onda < 0.13) { cor = tinta; a = 0.35 * (1 - prof / 0.12); }   // hachuras
            else { cor = mar; a = 0.22 + Math.min(0.2, prof * 0.6); }
          } else if (e > 0.32) { cor = tinta; a = Math.min(0.12, (e - 0.32) * 0.5); }        // terras altas
          if (cor) { img.data[i] = cor[0]; img.data[i + 1] = cor[1]; img.data[i + 2] = cor[2]; img.data[i + 3] = a * 255; }
        }
      }
      cg.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(camada, 0, 0, w, h);

      // Montanhas: pequenos picos com sombra de um lado, em terras altas e longe da rota.
      if (p.montanhas) {
        const rm = rnd.filho('montanhas');
        const tam = m * 0.035;
        for (let k = 0; k < 900; k++) {
          const x = rm.entre(w * 0.05, w * 0.95), y = rm.entre(h * 0.05, h * 0.95);
          const e = E(x, y);
          if (e < 0.3) continue;
          if (amostras.some(a => Math.hypot(a[0] - x, a[1] - y) < m * 0.06)) continue;
          if (rm() > 0.2) continue;
          const s = tam * rm.entre(0.7, 1.3);
          g.fillStyle = D.rgba(p.corTinta, 0.18);
          g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.7, y); g.lineTo(x, y); g.closePath(); g.fill();
          g.strokeStyle = D.rgba(p.corTinta, 0.75);
          g.lineWidth = Math.max(1.2, m * 0.0025);
          g.beginPath(); g.moveTo(x - s * 0.7, y); g.lineTo(x, y - s); g.lineTo(x + s * 0.7, y); g.stroke();
        }
      }

      // Rosa dos ventos.
      if (p.rosa) rosaDosVentos(g, D, w * 0.8, h * 0.86, m * 0.09, p.corTinta, p.corRota);

      // Moldura dupla.
      if (p.moldura) {
        g.strokeStyle = D.rgba(p.corTinta, 0.8);
        g.lineWidth = m * 0.006;
        g.strokeRect(w * 0.035, h * 0.022, w * 0.93, h * 0.956);
        g.lineWidth = m * 0.002;
        g.strokeRect(w * 0.048, h * 0.03, w * 0.904, h * 0.94);
      }

      return { pontos, caminho, acum, indiceDoPonto, mapa, n };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const { pontos, caminho, acum, indiceDoPonto, mapa, n } = cena;
      if (!tela.transparente && !(p.camera === 'segue' && n)) ctx.drawImage(mapa, 0, 0, w, h);

      // ---- Cronograma: chegada em cada lugar proporcional à distância ----
      const t0 = p.inicio;
      const segue = p.camera === 'segue';
      const folga = segue && p.afastar ? 1.8 : 0.5;
      const pausa = p.pausas ? 0.4 : 0;
      const total = acum[acum.length - 1] || 1;
      const andar = Math.max(0.5, tela.duracao * 0.92 - t0 - folga - pausa * Math.max(0, n - 2));
      const chegada = i => (i === 0 ? t0 : t0 + (acum[indiceDoPonto[i]] / total) * andar + pausa * (i - 1));
      // Distância percorrida no instante t.
      let dist = 0;
      if (n > 1 && t > t0) {
        for (let i = 1; i < n; i++) {
          const a = chegada(i - 1) + (i > 1 ? pausa : 0), b = chegada(i);
          if (t >= b) { dist = acum[indiceDoPonto[i]]; continue; }
          const k = D.suave.entradaSaida(D.fase(t, a, b - a));
          dist = D.lerp(acum[indiceDoPonto[i - 1]], acum[indiceDoPonto[i]], k);
          break;
        }
      }
      const kRota = dist / total;
      const cabeca = pontoNa(caminho, acum, dist);
      const fimRota = n > 1 ? chegada(n - 1) : t0;

      // ---- Câmera ----
      let Z = 1, fx = w / 2, fy = h / 2;
      if (segue && n) {
        Z = p.zoom; fx = n > 1 ? cabeca[0] : pontos[0].x; fy = n > 1 ? cabeca[1] : pontos[0].y;
        const entra = D.suave.entradaSaida(D.fase(t, 0, Math.max(0.3, t0)));
        Z = D.lerp(1, Z, entra); fx = D.lerp(w / 2, fx, entra); fy = D.lerp(h / 2, fy, entra);
        if (p.afastar) {
          const k = D.suave.entradaSaida(D.fase(t, fimRota + 0.4, 1.3));
          Z = D.lerp(Z, 1, k); fx = D.lerp(fx, w / 2, k); fy = D.lerp(fy, h / 2, k);
        }
        const mx = w / (2 * Z), my = h / (2 * Z);
        fx = D.limitar(fx, mx, w - mx); fy = D.limitar(fy, my, h - my);
        // Redesenha o mapa sob a câmera.
        ctx.save();
        ctx.translate(w / 2, h / 2); ctx.scale(Z, Z); ctx.translate(-fx, -fy);
        if (!tela.transparente) ctx.drawImage(mapa, 0, 0, w, h);
      } else ctx.save();

      // ---- Rota ----
      if (n > 1 && kRota > 0) {
        ctx.save();
        ctx.strokeStyle = p.corRota;
        ctx.lineWidth = m * 0.008;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (p.linha === 'tracejada') ctx.setLineDash([m * 0.025, m * 0.017]);
        else if (p.linha === 'pontilhada') ctx.setLineDash([0.1, m * 0.02]);
        if (p.linha === 'pontilhada') ctx.lineWidth = m * 0.011;
        D.tracoParcial(ctx, caminho, kRota);
        ctx.restore();
      }

      // ---- Lugares ----
      const fonte = D.fonte(m * 0.042, 'Special Elite', 400);
      pontos.forEach((pt, i) => {
        const tc = chegada(i);
        const a = D.fase(t, tc - 0.1, 0.35);
        if (a <= 0) return;
        const pulso = Math.sin(Math.PI * D.fase(t, tc, 0.5));
        ctx.save();
        // Marca: anel de tinta e ponto da cor da rota.
        ctx.globalAlpha = Math.min(1, a * 1.5);
        const r = m * 0.016 * D.suave.saidaVolta(a) * (1 + pulso * 0.4);
        ctx.fillStyle = p.corRota;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, D.TAU); ctx.fill();
        ctx.strokeStyle = p.corTinta;
        ctx.lineWidth = m * 0.004;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, r * 1.7, 0, D.TAU); ctx.stroke();
        // Nome, do lado com mais espaço, com contorno de papel para ler sobre o desenho.
        ctx.font = fonte;
        const larg = ctx.measureText(pt.nome).width;
        const esquerda = pt.x + m * 0.04 + larg > w * 0.93 && pt.x - m * 0.04 - larg > w * 0.07 ? true : pt.x > w * 0.7;
        ctx.textAlign = esquerda ? 'right' : 'left';
        ctx.textBaseline = 'middle';
        const tx = pt.x + (esquerda ? -1 : 1) * m * 0.04, ty = pt.y - m * 0.004;
        ctx.globalAlpha = D.suave.saida(D.fase(t, tc + 0.05, 0.4));
        ctx.lineWidth = m * 0.012;
        ctx.strokeStyle = 'rgba(236,224,196,0.85)';
        ctx.lineJoin = 'round';
        ctx.strokeText(pt.nome, tx, ty);
        ctx.fillStyle = p.corTinta;
        ctx.fillText(pt.nome, tx, ty);
        ctx.restore();
      });

      // Cabeça da rota: ponto que anda na frente da linha.
      if (n > 1 && kRota > 0 && t < fimRota + 0.2) {
        ctx.save();
        ctx.fillStyle = p.corRota;
        ctx.shadowColor = p.corRota;
        ctx.shadowBlur = m * 0.02;
        ctx.beginPath(); ctx.arc(cabeca[0], cabeca[1], m * 0.011, 0, D.TAU); ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // ---- Título em cartela (fixo na tela) ----
      if (p.titulo) {
        const a = D.suave.saida(D.fase(t, 0.1, 0.6));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = D.fonte(m * 0.07, 'Special Elite', 400);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(p.titulo).width + m * 0.12, th = m * 0.11, y = h * 0.085;
        ctx.fillStyle = 'rgba(238,226,198,0.92)';
        ctx.fillRect(w / 2 - tw / 2, y - th / 2, tw, th);
        ctx.strokeStyle = p.corTinta;
        ctx.lineWidth = m * 0.004;
        ctx.strokeRect(w / 2 - tw / 2, y - th / 2, tw, th);
        ctx.strokeRect(w / 2 - tw / 2 + m * 0.01, y - th / 2 + m * 0.01, tw - m * 0.02, th - m * 0.02);
        ctx.fillStyle = p.corTinta;
        ctx.fillText(p.titulo, w / 2, y + m * 0.004, w * 0.8);
        ctx.restore();
      }

      if (!tela.transparente) {
        D.vinheta(ctx, tela, p.luz, '#2a1a0a');
        D.grao(ctx, tela, p.grao, t);
      }
    },
  });

  // Ponto do caminho a uma distância "d" do começo.
  function pontoNa(caminho, acum, d) {
    if (!caminho.length) return [0, 0];
    for (let i = 1; i < caminho.length; i++) {
      if (acum[i] >= d) {
        const k = (d - acum[i - 1]) / Math.max(1e-6, acum[i] - acum[i - 1]);
        return [caminho[i - 1][0] + (caminho[i][0] - caminho[i - 1][0]) * k, caminho[i - 1][1] + (caminho[i][1] - caminho[i - 1][1]) * k];
      }
    }
    return caminho[caminho.length - 1];
  }

  // Rosa dos ventos de 8 pontas com o N em cima.
  function rosaDosVentos(g, D, x, y, r, tinta, destaque) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = D.rgba(tinta, 0.8);
    g.lineWidth = r * 0.025;
    g.beginPath(); g.arc(0, 0, r * 0.62, 0, D.TAU); g.stroke();
    g.beginPath(); g.arc(0, 0, r * 0.68, 0, D.TAU); g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, grande = i % 2 === 0;
      const L = r * (grande ? 1 : 0.6), lw = r * (grande ? 0.16 : 0.1);
      for (const lado of [-1, 1]) {
        g.fillStyle = lado > 0 ? D.rgba(tinta, 0.85) : 'rgba(240,228,200,0.9)';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.sin(a) * L, -Math.cos(a) * L);
        g.lineTo(Math.sin(a + lado * Math.PI / 2) * lw, -Math.cos(a + lado * Math.PI / 2) * lw);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }
    g.fillStyle = destaque;
    g.beginPath(); g.arc(0, 0, r * 0.06, 0, D.TAU); g.fill();
    g.fillStyle = tinta;
    g.font = D.fonte(r * 0.32, 'Special Elite', 400);
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.fillText('N', 0, -r * 1.02);
    g.restore();
  }
})();
