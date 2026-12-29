// Mapa de região: ruas e quarteirões fictícios, área marcada por um traço que se desenha e aproximação lenta.
(function () {
  'use strict';

  const ESTILOS = {
    papel: {
      rua: '#f7f4ec', bloco: '#e4ded1', predio: '#d3cbba', parque: '#cbdab5', arvore: '#a8c18c',
      agua: '#a9c6d8', margem: '#8fb0c6', avenida: '#ffffff', avenidaBorda: '#cdc5b3', texto: '#6d665a', linha: null,
    },
    noturno: {
      rua: '#1b1f25', bloco: '#282e36', predio: '#323943', parque: '#203328', arvore: '#2b4535',
      agua: '#13243a', margem: '#1b3048', avenida: '#3b434f', avenidaBorda: '#16191e', texto: '#8c96a4', linha: null,
    },
    tecnico: {
      rua: '#0f3460', bloco: '#13416f', predio: '#184d84', parque: '#145863', arvore: '#1d7380',
      agua: '#0b2747', margem: '#0a2240', avenida: '#235f9f', avenidaBorda: '#0f3460', texto: '#a8c8ee', linha: '#6ea3df',
    },
  };

  // Nomes de logradouros fictícios (sem nomes de pessoas).
  const NOMES = ['Rua das Acácias', 'Av. do Mirante', 'Rua Sete', 'Rua dos Ipês', 'Av. da Lagoa', 'Rua do Porto', 'Av. Industrial',
    'Rua Central', 'Rua das Flores', 'Rua do Norte', 'Av. da Estação', 'Rua Nova', 'Rua do Moinho', 'Travessa da Ponte',
    'Rua das Palmeiras', 'Av. Beira-Rio', 'Rua do Comércio', 'Rua Quinze', 'Av. dos Trilhos', 'Rua da Fábrica', 'Rua do Cais'];

  Estudio.registrar({
    id: 'mapa-regiao',
    nome: 'Mapa de região',
    descricao: 'Ruas e quarteirões fictícios, área marcada por traço que se desenha e aproximação lenta.',
    duracao: 8,

    controles: [
      { secao: 'Ruas' },
      { id: 'densidade', tipo: 'inteiro', rotulo: 'Densidade de ruas', padrao: 5, min: 1, max: 10 },
      { id: 'irregularidade', tipo: 'numero', rotulo: 'Irregularidade', padrao: 0.35, min: 0, max: 1, passo: 0.05,
        ajuda: '0 = grade reta; 1 = ruas tortas, como um bairro antigo.' },
      { id: 'estilo', tipo: 'opcoes', rotulo: 'Estilo do mapa', padrao: 'noturno', opcoes: { papel: 'Papel claro', noturno: 'Noturno', tecnico: 'Planta técnica' } },
      { id: 'agua', tipo: 'booleano', rotulo: 'Rio', padrao: true },
      { id: 'parques', tipo: 'booleano', rotulo: 'Praças e parques', padrao: true },
      { id: 'nomesRuas', tipo: 'booleano', rotulo: 'Nomes de ruas (fictícios)', padrao: true },

      { secao: 'Marcação' },
      { id: 'forma', tipo: 'opcoes', rotulo: 'Forma', padrao: 'circulo',
        opcoes: { circulo: 'Círculo feito à mão', retangulo: 'Retângulo', irregular: 'Contorno irregular', alfinete: 'Alfinete' } },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho', padrao: 45, min: 10, max: 90, passo: 1, unidade: '% da tela',
        ajuda: 'Medido no zoom final.' },
      { id: 'corMarca', tipo: 'cor', rotulo: 'Cor da marcação', padrao: 'tema:alerta' },
      { id: 'espessura', tipo: 'numero', rotulo: 'Espessura do traço', padrao: 9, min: 2, max: 30, passo: 1 },
      { id: 'tracejado', tipo: 'booleano', rotulo: 'Traço tracejado', padrao: false },
      { id: 'hachura', tipo: 'booleano', rotulo: 'Hachura dentro da área', padrao: false },
      { id: 'holofote', tipo: 'numero', rotulo: 'Escurecer fora da marcação', padrao: 0.45, min: 0, max: 0.9, passo: 0.05 },
      { id: 'pulso', tipo: 'booleano', rotulo: 'Pulso depois de marcar', padrao: true },
      { id: 'posicao', tipo: 'opcoes', rotulo: 'Posição', padrao: 'sorteada', opcoes: { sorteada: 'Sorteada pela semente', centro: 'Centro', manual: 'Manual' } },
      { id: 'posX', tipo: 'numero', rotulo: 'Posição horizontal', padrao: 0, min: -1, max: 1, passo: 0.01, visivelSe: p => p.posicao === 'manual' },
      { id: 'posY', tipo: 'numero', rotulo: 'Posição vertical', padrao: 0, min: -1, max: 1, passo: 0.01, visivelSe: p => p.posicao === 'manual' },
      { id: 'inicioMarca', tipo: 'numero', rotulo: 'Marcação começa em', padrao: 1.5, min: 0, max: 20, passo: 0.1, unidade: 's' },
      { id: 'duracaoTraco', tipo: 'numero', rotulo: 'Duração do traço', padrao: 1.3, min: 0.2, max: 6, passo: 0.1, unidade: 's' },

      { secao: 'Rótulo' },
      { id: 'rotulo', tipo: 'texto', rotulo: 'Texto', padrao: 'ÁREA MARCADA' },
      { id: 'rotuloPos', tipo: 'opcoes', rotulo: 'Posição do rótulo', padrao: 'acima', opcoes: { acima: 'Acima', abaixo: 'Abaixo' } },

      { secao: 'Câmera' },
      { id: 'zoomInicial', tipo: 'numero', rotulo: 'Zoom inicial', padrao: 0.9, min: 0.5, max: 4, passo: 0.05, unidade: '×' },
      { id: 'zoomFinal', tipo: 'numero', rotulo: 'Zoom final', padrao: 1.8, min: 0.5, max: 6, passo: 0.05, unidade: '×' },
      { id: 'deriva', tipo: 'numero', rotulo: 'Rotação lenta', padrao: 0.3, min: 0, max: 1, passo: 0.05 },

      { secao: 'Extras' },
      { id: 'grade', tipo: 'booleano', rotulo: 'Grade de coordenadas', padrao: false },
      { id: 'bussola', tipo: 'booleano', rotulo: 'Bússola', padrao: true },
      { id: 'escala', tipo: 'booleano', rotulo: 'Escala gráfica', padrao: true },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, rnd, tela, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const zi = p.zoomInicial, zf = p.zoomFinal;
      const zmin = Math.min(zi, zf);
      const meio = Math.hypot(w, h) / 2 / zmin * 1.2 + m * 0.3;   // metade do lado do mundo
      const sp = D.lerp(300, 80, (p.densidade - 1) / 9);          // distância entre ruas
      const N = Math.ceil(meio / sp) + 1;
      const ang = rnd.filho('angulo').entre(-0.6, 0.6);
      const cosA = Math.cos(ang), sinA = Math.sin(ang);
      const sem = rnd.filho('ruido').inteiro(1, 99999);
      const A1 = p.irregularidade * sp * 0.45, A2 = p.irregularidade * sp * 2.2;

      // Grade deformada por ruído: as ruas acompanham a deformação.
      const P = [];
      for (let i = -N; i <= N; i++) {
        const col = [];
        for (let j = -N; j <= N; j++) {
          const bx = i * sp, by = j * sp;
          let x = bx * cosA - by * sinA, y = bx * sinA + by * cosA;
          x += (D.fbm(x / (sp * 3), y / (sp * 3), sem, 3) - 0.5) * 2 * A1 + (D.ruido2(x / (sp * 10), y / (sp * 10), sem + 7) - 0.5) * 2 * A2;
          y += (D.fbm(x / (sp * 3) + 40, y / (sp * 3), sem + 1, 3) - 0.5) * 2 * A1 + (D.ruido2(x / (sp * 10) + 9, y / (sp * 10), sem + 8) - 0.5) * 2 * A2;
          col.push([x, y]);
        }
        P.push(col);
      }
      const ponto = (i, j) => P[i + N][j + N];

      // Rio: uma curva atravessando o mapa.
      const rr = rnd.filho('rio');
      const rio = [];
      const larguraRio = sp * 0.9;
      const rioY0 = rr.entre(-0.35, 0.35) * meio, rioInc = rr.entre(-0.5, 0.5);
      const rioY = x => rioY0 + x * rioInc + (D.ruido2(x / 900, 0, sem + 3) - 0.5) * meio * 0.7;
      if (p.agua) for (let x = -meio * 1.3; x <= meio * 1.3; x += sp / 3) rio.push([x, rioY(x)]);
      const longeDoRio = (x, y) => !p.agua || Math.abs(y - rioY(x)) > larguraRio * 1.2 + sp * 0.3;

      // Quarteirões, prédios e parques em Path2D (um só desenho por camada, rápido).
      const blocos = new Path2D(), predios = new Path2D(), parques = new Path2D(), arvores = new Path2D();
      const rb = rnd.filho('blocos');
      const recuo = 0.12;
      const centros = [];
      const bil = (q, u, v) => [
        (q[0][0] * (1 - u) + q[1][0] * u) * (1 - v) + (q[3][0] * (1 - u) + q[2][0] * u) * v,
        (q[0][1] * (1 - u) + q[1][1] * u) * (1 - v) + (q[3][1] * (1 - u) + q[2][1] * u) * v,
      ];
      const poli = (path, pts) => { path.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) path.lineTo(pts[k][0], pts[k][1]); path.closePath(); };
      for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) {
        const q0 = [ponto(i, j), ponto(i + 1, j), ponto(i + 1, j + 1), ponto(i, j + 1)];
        const q = [bil(q0, recuo, recuo), bil(q0, 1 - recuo, recuo), bil(q0, 1 - recuo, 1 - recuo), bil(q0, recuo, 1 - recuo)];
        const c = bil(q0, 0.5, 0.5);
        const r1 = rb(), r2 = rb(), r3 = rb();
        if (p.parques && r1 < 0.07) {
          poli(parques, q);
          for (let k = 0; k < 7; k++) {
            const a = bil(q, 0.15 + 0.7 * D.hash(i * 31 + k, j, 4), 0.15 + 0.7 * D.hash(i, j * 17 + k, 5));
            arvores.moveTo(a[0] + sp * 0.06, a[1]);
            arvores.arc(a[0], a[1], sp * 0.06, 0, Math.PI * 2);
          }
          continue;
        }
        poli(blocos, q);
        // Lotes: subdivisão do quarteirão.
        const nx = r2 < 0.5 ? 2 : 3, ny = r3 < 0.6 ? 2 : 3;
        const gap = 0.07;
        for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
          if (D.hash(i * 7 + a, j * 13 + b, 2) < 0.14) continue;
          const u0 = a / nx + gap, u1 = (a + 1) / nx - gap, v0 = b / ny + gap, v1 = (b + 1) / ny - gap;
          poli(predios, [bil(q, u0, v0), bil(q, u1, v0), bil(q, u1, v1), bil(q, u0, v1)]);
        }
        centros.push(c);
      }

      // Avenidas: algumas linhas da grade ficam mais largas.
      const avenidas = [];
      const passoAv = rnd.filho('avenidas').inteiro(3, 5);
      const desl = rnd.filho('avenidas2').inteiro(0, passoAv - 1);
      for (let i = -N; i <= N; i++) if ((i + N + desl) % passoAv === 0) {
        avenidas.push({ pts: P[i + N].slice(), tipo: 'i', idx: i });
      }
      for (let j = -N; j <= N; j++) if ((j + N + desl) % passoAv === 0) {
        avenidas.push({ pts: P.map(col => col[j + N]), tipo: 'j', idx: j });
      }

      // Nomes: no trecho de cada avenida mais próximo do centro.
      const nomes = [];
      if (p.nomesRuas) {
        const lista = rnd.filho('nomes').embaralhar(NOMES);
        avenidas.slice().sort((a, b) => Math.abs(a.idx) - Math.abs(b.idx)).slice(0, 8).forEach((av, k) => {
          let melhor = 1;
          let dMin = Infinity;
          for (let s = 1; s < av.pts.length - 2; s++) {
            const d = Math.hypot(av.pts[s][0], av.pts[s][1]);
            if (d < dMin) { dMin = d; melhor = s; }
          }
          const s = Math.min(av.pts.length - 2, melhor + (k % 2 ? 1 : 0));
          const a = av.pts[s], b = av.pts[s + 1];
          let rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
          if (rot > Math.PI / 2) rot -= Math.PI; else if (rot < -Math.PI / 2) rot += Math.PI;
          nomes.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, rot, txt: lista[k % lista.length] });
        });
      }

      // Posição da marcação.
      let alvo = [0, 0];
      if (p.posicao === 'manual') alvo = [p.posX * w / 2 / zi, p.posY * h / 2 / zi];
      else if (p.posicao === 'sorteada') {
        const raio = m * 0.3 / Math.max(zi, 0.8);
        const candidatos = centros.filter(c => Math.hypot(c[0], c[1]) < raio && longeDoRio(c[0], c[1]));
        if (candidatos.length) alvo = rnd.filho('alvo').escolher(candidatos);
      }
      const raioMarca = p.tamanho / 100 * m / 2 / zf;

      // Formas da marcação (pontos em coordenadas do mundo).
      const rf = rnd.filho('forma');
      let contorno = [];
      if (p.forma === 'circulo') {
        const a0 = rf.entre(0, Math.PI * 2), voltas = 1.12;
        for (let k = 0; k <= 140; k++) {
          const f = k / 140, a = a0 + f * voltas * Math.PI * 2;
          const rr2 = raioMarca * (1 + (D.ruido2(f * 6, 0, sem + 11) - 0.5) * 0.1 + f * 0.05);
          contorno.push([alvo[0] + Math.cos(a) * rr2 * 1.05, alvo[1] + Math.sin(a) * rr2 * 0.95]);
        }
      } else if (p.forma === 'retangulo') {
        const j = () => rf.entre(-0.06, 0.06) * raioMarca;
        const cs = [[-1.2, -0.85], [1.2, -0.85], [1.2, 0.85], [-1.2, 0.85], [-1.2, -0.85], [-0.9, -0.85]];
        contorno = cs.map(([x, y]) => [alvo[0] + x * raioMarca + j(), alvo[1] + y * raioMarca + j()]);
      } else if (p.forma === 'irregular') {
        for (let k = 0; k <= 60; k++) {
          const a = k / 60 * Math.PI * 2;
          const rr2 = raioMarca * (0.7 + 0.6 * D.fbm(Math.cos(a) * 1.5 + 5, Math.sin(a) * 1.5 + 5, sem + 13, 3));
          contorno.push([alvo[0] + Math.cos(a) * rr2, alvo[1] + Math.sin(a) * rr2]);
        }
      } else {
        for (let k = 0; k <= 60; k++) {
          const a = k / 60 * Math.PI * 2;
          contorno.push([alvo[0] + Math.cos(a) * raioMarca, alvo[1] + Math.sin(a) * raioMarca]);
        }
      }

      const rc = rnd.filho('camera');
      const desvio = [rc.entre(-1, 1) * m * 0.18 / zi, rc.entre(-1, 1) * m * 0.18 / zi];
      return { sp, blocos, predios, parques, arvores, avenidas, rio, larguraRio, nomes, alvo, raioMarca, contorno, desvio, rotDir: rc.sinal(), ang };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const E = ESTILOS[p.estilo] || ESTILOS.noturno;
      const { sp, alvo, raioMarca } = cena;

      // ---- Câmera ----
      const e = D.suave.entradaSaida(D.fase(t, 0, tela.duracao));
      const zoom = p.zoomInicial * Math.pow(p.zoomFinal / p.zoomInicial, e);
      const cx = alvo[0] + cena.desvio[0] * (1 - e), cy = alvo[1] + cena.desvio[1] * (1 - e);
      const rot = cena.rotDir * p.deriva * 0.25 * (e - 0.5);
      const paraTela = (x, y) => {
        const dx = (x - cx) * zoom, dy = (y - cy) * zoom;
        return [w / 2 + dx * Math.cos(rot) - dy * Math.sin(rot), h / 2 + dx * Math.sin(rot) + dy * Math.cos(rot)];
      };

      ctx.fillStyle = E.rua;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(rot);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cy);

      // ---- Mapa ----
      ctx.fillStyle = E.bloco; ctx.fill(cena.blocos);
      ctx.fillStyle = E.predio; ctx.fill(cena.predios);
      if (E.linha) { ctx.strokeStyle = D.rgba(E.linha, 0.5); ctx.lineWidth = 1 / zoom; ctx.stroke(cena.blocos); }
      ctx.fillStyle = E.parque; ctx.fill(cena.parques);
      ctx.fillStyle = E.arvore; ctx.fill(cena.arvores);

      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (cena.rio.length) {
        const rio = new Path2D();
        cena.rio.forEach(([x, y], k) => (k ? rio.lineTo(x, y) : rio.moveTo(x, y)));
        ctx.strokeStyle = E.margem; ctx.lineWidth = cena.larguraRio * 1.15; ctx.stroke(rio);
        ctx.strokeStyle = E.agua; ctx.lineWidth = cena.larguraRio; ctx.stroke(rio);
      }
      const av = new Path2D();
      cena.avenidas.forEach(a => a.pts.forEach(([x, y], k) => (k ? av.lineTo(x, y) : av.moveTo(x, y))));
      ctx.strokeStyle = E.avenidaBorda; ctx.lineWidth = sp * 0.24; ctx.stroke(av);
      ctx.strokeStyle = E.avenida; ctx.lineWidth = sp * 0.19; ctx.stroke(av);

      // Grade de coordenadas (no mundo, acompanha o mapa).
      if (p.grade) {
        const passo = sp * 4, lim = Math.hypot(w, h) / zoom;
        ctx.strokeStyle = D.rgba(E.texto, 0.35);
        ctx.lineWidth = 1.5 / zoom;
        ctx.setLineDash([8 / zoom, 6 / zoom]);
        ctx.beginPath();
        const x0 = Math.floor((cx - lim) / passo) * passo, y0 = Math.floor((cy - lim) / passo) * passo;
        for (let x = x0; x < cx + lim; x += passo) { ctx.moveTo(x, cy - lim); ctx.lineTo(x, cy + lim); }
        for (let y = y0; y < cy + lim; y += passo) { ctx.moveTo(cx - lim, y); ctx.lineTo(cx + lim, y); }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = D.rgba(E.texto, 0.7);
        ctx.font = D.fonte(m * 0.02 / zoom, tema.fontes.mono, 700);
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        for (let x = x0; x < cx + lim; x += passo) for (let y = y0; y < cy + lim; y += passo) {
          const col = String.fromCharCode(65 + ((Math.round(x / passo) % 26) + 26) % 26);
          ctx.fillText(col + (Math.round(y / passo) + 50), x + m * 0.008 / zoom, y + m * 0.008 / zoom);
        }
      }

      // Nomes de ruas.
      const tamNome = sp * 0.12;
      const legivel = D.limitar((tamNome * zoom - 9) / 6, 0, 1);
      if (cena.nomes.length && legivel > 0) {
        ctx.fillStyle = D.rgba(E.texto, legivel);
        ctx.font = D.fonte(tamNome, tema.fontes.texto, 600);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        cena.nomes.forEach(n => {
          ctx.save(); ctx.translate(n.x, n.y); ctx.rotate(n.rot); ctx.fillText(n.txt, 0, 0); ctx.restore();
        });
      }
      ctx.restore();

      // ---- Holofote ----
      const tm = p.inicioMarca, dt = p.duracaoTraco;
      const kTraco = D.fase(t, tm, dt);
      const [mx, my] = paraTela(alvo[0], alvo[1]);
      const rTela = raioMarca * zoom * (p.forma === 'retangulo' ? 1.45 : 1.15);
      const kHol = D.suave.seno(D.fase(t, tm, dt + 0.6));
      if (p.holofote > 0 && kHol > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.arc(mx, my, rTela, 0, D.TAU, true);
        ctx.fillStyle = 'rgba(0,0,0,' + (p.holofote * kHol).toFixed(3) + ')';
        ctx.fill('evenodd');
        ctx.restore();
      }

      // ---- Marcação ----
      const cor = p.corMarca;
      ctx.save();
      ctx.translate(w / 2, h / 2); ctx.rotate(rot); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
      const esp = p.espessura / zoom;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (p.hachura && kTraco > 0) {
        const kh = D.fase(t, tm + dt * 0.6, 0.6);
        ctx.save();
        ctx.beginPath();
        cena.contorno.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath(); ctx.clip();
        ctx.strokeStyle = D.rgba(cor, 0.35 * kh);
        ctx.lineWidth = esp * 0.4;
        const R = raioMarca * 1.6, passo = raioMarca * 0.14;
        ctx.beginPath();
        for (let d = -R * 2; d < R * 2; d += passo) { ctx.moveTo(alvo[0] + d - R, alvo[1] - R); ctx.lineTo(alvo[0] + d + R, alvo[1] + R); }
        ctx.stroke();
        ctx.restore();
      }
      if (p.forma === 'alfinete') {
        // Círculo tracejado embaixo do alfinete.
        if (kTraco > 0) {
          ctx.strokeStyle = D.rgba(cor, 0.8 * kTraco);
          ctx.lineWidth = esp * 0.6;
          ctx.setLineDash([esp * 2, esp * 1.6]);
          ctx.beginPath(); ctx.arc(alvo[0], alvo[1], raioMarca * D.suave.saida(kTraco), 0, D.TAU); ctx.stroke();
          ctx.setLineDash([]);
        }
      } else if (kTraco > 0) {
        ctx.strokeStyle = cor;
        ctx.lineWidth = esp;
        ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = esp;
        if (p.tracejado) ctx.setLineDash([esp * 2.6, esp * 2]);
        D.tracoParcial(ctx, cena.contorno, D.suave.saida(kTraco));
        ctx.setLineDash([]);
      }
      // Pulso.
      if (p.pulso && kTraco >= 1) {
        const tp = t - tm - dt;
        for (let k = 0; k < 2; k++) {
          const f = D.frac(tp / 1.6 + k * 0.5);
          if (tp / 1.6 + k * 0.5 < 0.5 && k) continue;
          ctx.strokeStyle = D.rgba(cor, 0.55 * (1 - f));
          ctx.lineWidth = esp * 0.5;
          ctx.beginPath(); ctx.arc(alvo[0], alvo[1], raioMarca * (1.1 + 0.5 * f), 0, D.TAU); ctx.stroke();
        }
      }
      ctx.restore();

      // Alfinete (em tamanho de tela).
      if (p.forma === 'alfinete' && t >= tm) {
        const k = D.fase(t, tm, Math.min(0.7, dt));
        const queda = (1 - D.suave.saidaVolta(k)) * m * 0.25;
        const tam = m * 0.06;
        const px = mx, py = my - queda;
        ctx.save();
        ctx.globalAlpha = D.limitar(k * 4, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(mx, my, tam * 0.35 * (1 - queda / (m * 0.3)), tam * 0.12, 0, 0, D.TAU); ctx.fill();
        ctx.fillStyle = cor;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.bezierCurveTo(px - tam * 0.15, py - tam * 0.6, px - tam * 0.62, py - tam * 0.95, px - tam * 0.62, py - tam * 1.45);
        ctx.arc(px, py - tam * 1.45, tam * 0.62, Math.PI, 0);
        ctx.bezierCurveTo(px + tam * 0.62, py - tam * 0.95, px + tam * 0.15, py - tam * 0.6, px, py);
        ctx.fill();
        ctx.fillStyle = D.contraste(cor, '#222222', '#ffffff');
        ctx.beginPath(); ctx.arc(px, py - tam * 1.45, tam * 0.24, 0, D.TAU); ctx.fill();
        ctx.restore();
      }

      // ---- Rótulo ----
      const kRot = D.suave.saida(D.fase(t, tm + dt * 0.85, 0.5));
      if (p.rotulo && kRot > 0) {
        const fs = m * 0.042;
        ctx.save();
        ctx.font = D.fonte(fs, tema.fontes.titulo, 700);
        const tw = ctx.measureText(p.rotulo).width;
        const bw = tw + fs * 1.2, bh = fs * 1.6;
        const acima = p.rotuloPos === 'acima';
        const alcance = p.forma === 'alfinete' ? Math.max(rTela, m * 0.1) : rTela;
        let by = acima ? my - alcance - m * 0.06 - bh : my + alcance + m * 0.06;
        by = D.limitar(by, m * 0.04, h - bh - m * 0.04);
        const bx = D.limitar(mx - bw / 2, m * 0.04, w - bw - m * 0.04);
        const sobe = (1 - kRot) * m * 0.03 * (acima ? 1 : -1);
        ctx.globalAlpha = kRot;
        ctx.strokeStyle = cor; ctx.lineWidth = m * 0.004;
        ctx.beginPath();
        ctx.moveTo(D.limitar(mx, bx + 10, bx + bw - 10), acima ? by + bh + sobe : by + sobe);
        ctx.lineTo(mx, acima ? my - alcance * 0.98 : my + alcance * 0.98);
        ctx.stroke();
        ctx.fillStyle = cor;
        ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = m * 0.02;
        ctx.fillRect(bx, by + sobe, bw, bh);
        ctx.shadowBlur = 0;
        ctx.fillStyle = D.contraste(cor);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.rotulo, bx + bw / 2, by + bh / 2 + sobe + fs * 0.05);
        ctx.restore();
      }

      // ---- Bússola e escala ----
      if (p.bussola) {
        const r = m * 0.045, bx = w - m * 0.1, by = tela.vertical ? h * 0.15 : m * 0.1;
        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = D.rgba(E.rua, 0.85);
        ctx.strokeStyle = E.texto; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, D.TAU); ctx.fill(); ctx.stroke();
        ctx.rotate(rot);
        ctx.fillStyle = p.corMarca;
        ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.lineTo(r * 0.25, 0); ctx.lineTo(-r * 0.25, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = E.texto;
        ctx.beginPath(); ctx.moveTo(0, r * 0.8); ctx.lineTo(r * 0.25, 0); ctx.lineTo(-r * 0.25, 0); ctx.closePath(); ctx.fill();
        ctx.font = D.fonte(r * 0.5, tema.fontes.mono, 700);
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText('N', 0, -r * 1.05);
        ctx.restore();
      }
      if (p.escala) {
        // 1 unidade do mundo = 0,6 m (escala fictícia).
        const metrosPorPx = 0.6 / zoom;
        const alvoPx = m * 0.22;
        const bruto = alvoPx * metrosPorPx;
        const pot = Math.pow(10, Math.floor(Math.log10(bruto)));
        const bonito = [1, 2, 5, 10].map(v => v * pot).reduce((a, b) => (Math.abs(b - bruto) < Math.abs(a - bruto) ? b : a));
        const comp = bonito / metrosPorPx;
        const x0 = m * 0.07, y0 = tela.vertical ? h * 0.76 : h - m * 0.08;
        ctx.save();
        ctx.fillStyle = D.rgba(E.rua, 0.85);
        ctx.fillRect(x0 - 10, y0 - m * 0.045, comp + 20, m * 0.065);
        ctx.strokeStyle = ctx.fillStyle = E.texto;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x0, y0 - 8); ctx.lineTo(x0, y0); ctx.lineTo(x0 + comp, y0); ctx.lineTo(x0 + comp, y0 - 8); ctx.stroke();
        ctx.font = D.fonte(m * 0.026, tema.fontes.mono);
        ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText(bonito >= 1000 ? (bonito / 1000) + ' km' : bonito + ' m', x0, y0 - 12);
        ctx.restore();
      }

      D.vinheta(ctx, tela, 0.35, '#000000');
      D.grao(ctx, tela, p.grao, t);
    },
  });
})();
