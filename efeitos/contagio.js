// Rede de contágio: um ponto contamina os vizinhos pela rede, que mudam de cor, com contador de casos.
(function () {
  'use strict';

  Estudio.registrar({
    id: 'contagio',
    nome: 'Rede de contágio',
    descricao: 'Um ponto contamina os vizinhos pela rede, com contador.',
    duracao: 10,

    controles: [
      { secao: 'Textos' },
      { id: 'titulo', tipo: 'texto', rotulo: 'Título', padrao: 'CASO 02' },
      { id: 'rotuloContador', tipo: 'texto', rotulo: 'Nome do contador', padrao: 'CASOS' },
      { id: 'mostrarTotal', tipo: 'booleano', rotulo: 'Mostrar o total (37 de 90)', padrao: false },
      { id: 'rotuloOrigem', tipo: 'texto', rotulo: 'Rótulo do ponto inicial', padrao: 'ORIGEM' },

      { secao: 'Rede' },
      { id: 'pontos', tipo: 'inteiro', rotulo: 'Pontos', padrao: 90, min: 10, max: 300 },
      { id: 'conexoes', tipo: 'inteiro', rotulo: 'Conexões por ponto', padrao: 3, min: 1, max: 6 },
      { id: 'formato', tipo: 'opcoes', rotulo: 'Distribuição', padrao: 'organica',
        opcoes: { organica: 'Orgânica', grade: 'Grade irregular' } },
      { id: 'origem', tipo: 'opcoes', rotulo: 'Ponto inicial', padrao: 'centro',
        opcoes: { centro: 'No centro', borda: 'Na borda', sorteado: 'Sorteado' } },

      { secao: 'Contágio' },
      { id: 'chance', tipo: 'numero', rotulo: 'Chance de transmitir', padrao: 0.8, min: 0.1, max: 1, passo: 0.05,
        ajuda: 'Abaixo de 1, alguns pontos podem nunca ser atingidos.' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.8, min: 0, max: 10, passo: 0.1, unidade: 's' },
      { id: 'ajustar', tipo: 'booleano', rotulo: 'Espalhar até o fim do vídeo', padrao: true,
        ajuda: 'Ajusta a velocidade para o último caso acontecer perto do fim.' },
      { id: 'salto', tipo: 'numero', rotulo: 'Tempo por salto', padrao: 0.5, min: 0.05, max: 3, passo: 0.05, unidade: 's',
        visivelSe: p => !p.ajustar },
      { id: 'variacao', tipo: 'numero', rotulo: 'Irregularidade', padrao: 0.5, min: 0, max: 0.9, passo: 0.05 },
      { id: 'recuperar', tipo: 'booleano', rotulo: 'Pontos se recuperam depois', padrao: false },
      { id: 'tempoRecuperar', tipo: 'numero', rotulo: 'Recuperação após', padrao: 2.5, min: 0.3, max: 20, passo: 0.1, unidade: 's',
        visivelSe: p => p.recuperar },
      { id: 'rotuloRecuperados', tipo: 'texto', rotulo: 'Nome do segundo contador', padrao: 'RECUPERADOS', visivelSe: p => p.recuperar },

      { secao: 'Aparência' },
      { id: 'transmissao', tipo: 'booleano', rotulo: 'Mostrar a transmissão pela linha', padrao: true },
      { id: 'pulso', tipo: 'booleano', rotulo: 'Onda ao contaminar', padrao: true },
      { id: 'tamanhoPonto', tipo: 'numero', rotulo: 'Tamanho dos pontos', padrao: 1, min: 0.4, max: 2.5, passo: 0.05, unidade: '×' },
      { id: 'corSaudavel', tipo: 'cor', rotulo: 'Ponto sem contágio', padrao: 'tema:textoSuave' },
      { id: 'corInfectado', tipo: 'cor', rotulo: 'Ponto contaminado', padrao: 'tema:alerta' },
      { id: 'corRecuperado', tipo: 'cor', rotulo: 'Ponto recuperado', padrao: 'tema:destaque', visivelSe: p => p.recuperar },
      { id: 'corLinha', tipo: 'cor', rotulo: 'Linhas', padrao: 'tema:textoSuave' },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Textos', padrao: 'tema:texto' },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, rnd, tela }) {
      const w = tela.largura, h = tela.altura;
      const area = tela.vertical
        ? { x0: w * 0.08, x1: w * 0.92, y0: h * 0.19, y1: h * 0.77 }
        : { x0: w * 0.06, x1: w * 0.94, y0: h * 0.24, y1: h * 0.93 };
      const AW = area.x1 - area.x0, AH = area.y1 - area.y0;
      const n = p.pontos;

      // ---- Pontos ----
      const pts = [];
      if (p.formato === 'grade') {
        const r = rnd.filho('grade');
        const cols = Math.max(2, Math.round(Math.sqrt(n * AW / AH)));
        const rows = Math.ceil(n / cols);
        const dx = AW / cols, dy = AH / rows;
        for (let i = 0; i < rows * cols && pts.length < n; i++) {
          const rr = Math.floor(i / cols), c = i % cols;
          pts.push([area.x0 + (c + 0.5 + (rr % 2 ? 0.25 : -0.25)) * dx + r.entre(-0.22, 0.22) * dx,
            area.y0 + (rr + 0.5) * dy + r.entre(-0.22, 0.22) * dy]);
        }
      } else {
        // Melhor candidato: espalha sem amontoar. Os primeiros pontos não mudam ao aumentar a quantidade.
        const r = rnd.filho('pontos');
        for (let i = 0; i < n; i++) {
          let melhor = null, dist = -1;
          for (let k = 0; k < 14; k++) {
            const c = [area.x0 + r() * AW, area.y0 + r() * AH];
            let d = Infinity;
            for (const q of pts) d = Math.min(d, (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2);
            if (d > dist) { dist = d; melhor = c; }
          }
          pts.push(melhor);
        }
      }

      // ---- Ligações: cada ponto aos vizinhos mais próximos ----
      const chaves = new Set();
      const arestas = [];
      const viz = pts.map(() => []);
      pts.forEach((a, i) => {
        const ordem = pts.map((b, j) => [j, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2]).filter(x => x[0] !== i).sort((x, y) => x[1] - y[1]);
        ordem.slice(0, p.conexoes).forEach(([j]) => {
          const ch = Math.min(i, j) + ':' + Math.max(i, j);
          if (chaves.has(ch)) return;
          chaves.add(ch);
          arestas.push([i, j]);
        });
      });

      // ---- Contágio: caminho mais rápido a partir da origem (só pelas ligações que transmitem) ----
      const rc = rnd.filho('contagio');
      arestas.forEach(([i, j]) => {
        if (rc.chance(p.chance)) {
          const atraso = rc.entre(1 - p.variacao, 1 + p.variacao);
          viz[i].push([j, atraso]); viz[j].push([i, atraso]);
        }
      });
      const cx = area.x0 + AW / 2, cy = area.y0 + AH / 2;
      let origem = 0;
      if (p.origem === 'sorteado') origem = rnd.filho('origem').inteiro(0, n - 1);
      else {
        let melhor = Infinity;
        pts.forEach((q, i) => {
          const d = p.origem === 'borda' ? q[0] + Math.abs(q[1] - cy) * 0.3 : (q[0] - cx) ** 2 + (q[1] - cy) ** 2;
          if (d < melhor) { melhor = d; origem = i; }
        });
      }
      const tInf = pts.map(() => Infinity), pai = pts.map(() => -1), feito = pts.map(() => false);
      tInf[origem] = 0;
      for (let passo = 0; passo < n; passo++) {
        let u = -1;
        for (let i = 0; i < n; i++) if (!feito[i] && tInf[i] < Infinity && (u < 0 || tInf[i] < tInf[u])) u = i;
        if (u < 0) break;
        feito[u] = true;
        viz[u].forEach(([v, d]) => { if (tInf[u] + d < tInf[v]) { tInf[v] = tInf[u] + d; pai[v] = u; } });
      }

      // Converte para segundos.
      const ultimo = Math.max(0, ...tInf.filter(isFinite));
      const fimDesejado = Math.max(0.5, tela.duracao * 0.78 - p.inicio);
      const escalaT = p.ajustar ? (ultimo > 0 ? fimDesejado / ultimo : 1) : p.salto;
      const rr = rnd.filho('recuperar');
      const nos = pts.map((q, i) => ({
        x: q[0], y: q[1],
        t: isFinite(tInf[i]) ? p.inicio + tInf[i] * escalaT : Infinity,
        pai: pai[i],
        tRec: p.tempoRecuperar * rr.entre(0.7, 1.3),
      }));
      const tempos = nos.map(q => q.t).filter(isFinite).sort((a, b) => a - b);
      const tempoRec = nos.filter(q => isFinite(q.t)).map(q => q.t + q.tRec).sort((a, b) => a - b);
      const raio = Math.sqrt(AW * AH / n) * 0.09 * p.tamanhoPonto;
      return { nos, arestas, origem, tempos, tempoRec, raio };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const { nos, arestas, origem, raio } = cena;
      D.fundo(ctx, tela, tema.cores.fundo);
      const aIni = D.suave.saida(D.fase(t, 0, 0.7));

      // ---- Ligações ----
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = D.rgba(p.corLinha, 0.22 * aIni);
      ctx.lineWidth = Math.max(1, raio * 0.22);
      ctx.beginPath();
      arestas.forEach(([i, j]) => { ctx.moveTo(nos[i].x, nos[i].y); ctx.lineTo(nos[j].x, nos[j].y); });
      ctx.stroke();

      // Caminho do contágio.
      if (p.transmissao) {
        ctx.lineWidth = Math.max(1.5, raio * 0.32);
        nos.forEach(v => {
          if (v.pai < 0 || !isFinite(v.t)) return;
          const u = nos[v.pai];
          const e = D.fase(t, u.t, v.t - u.t);
          if (e <= 0) return;
          const x = D.lerp(u.x, v.x, e), y = D.lerp(u.y, v.y, e);
          ctx.strokeStyle = D.rgba(p.corInfectado, e < 1 ? 0.9 : 0.5);
          ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(x, y); ctx.stroke();
          if (e < 1) {
            ctx.fillStyle = p.corInfectado;
            ctx.beginPath(); ctx.arc(x, y, raio * 0.45, 0, D.TAU); ctx.fill();
          }
        });
      }
      ctx.restore();

      // ---- Pontos ----
      nos.forEach((v, i) => {
        const k = D.fase(t, v.t, 0.25);
        let cor = p.corSaudavel, r = raio;
        if (k > 0) {
          cor = D.misturar(p.corSaudavel, p.corInfectado, k);
          r = raio * (1 + 0.45 * Math.sin(Math.PI * k) + 0.2 * k);
          if (p.recuperar) {
            const kr = D.fase(t, v.t + v.tRec, 0.6);
            if (kr > 0) { cor = D.misturar(p.corInfectado, p.corRecuperado, kr); r = D.lerp(r, raio, kr); }
          }
          if (p.pulso) {
            const kp = D.fase(t, v.t, 0.9);
            if (kp > 0 && kp < 1) {
              ctx.strokeStyle = D.rgba(p.corInfectado, (1 - kp) * 0.8);
              ctx.lineWidth = Math.max(1, raio * 0.25);
              ctx.beginPath(); ctx.arc(v.x, v.y, raio * (1 + kp * 3.5), 0, D.TAU); ctx.stroke();
            }
          }
        }
        ctx.save();
        ctx.globalAlpha = aIni;
        ctx.fillStyle = cor;
        if (k > 0 && !(p.recuperar && t > v.t + v.tRec + 0.6)) { ctx.shadowColor = p.corInfectado; ctx.shadowBlur = raio * 2; }
        ctx.beginPath(); ctx.arc(v.x, v.y, r, 0, D.TAU); ctx.fill();
        ctx.restore();
      });

      // Rótulo da origem.
      if (p.rotuloOrigem) {
        const o = nos[origem];
        const a = D.fase(t, 0.2, 0.5) * (1 - D.fase(t, o.t + 2.5, 0.6));
        if (a > 0) {
          ctx.save();
          ctx.globalAlpha = a;
          ctx.strokeStyle = p.corTexto;
          ctx.lineWidth = Math.max(1, m * 0.002);
          ctx.beginPath(); ctx.arc(o.x, o.y, raio * 3, 0, D.TAU); ctx.stroke();
          ctx.fillStyle = p.corTexto;
          ctx.font = D.fonte(m * 0.026, tema.fontes.mono, 700);
          ctx.textAlign = o.x > w * 0.7 ? 'right' : 'left';
          ctx.textBaseline = 'bottom';
          const dx = o.x > w * 0.7 ? -raio * 3.2 : raio * 3.2;
          ctx.fillText(p.rotuloOrigem, o.x + dx, o.y - raio * 2.6);
          ctx.restore();
        }
      }

      // ---- Título e contador ----
      const quantos = lista => { let a = 0, b = lista.length; while (a < b) { const c = (a + b) >> 1; if (lista[c] <= t) a = c + 1; else b = c; } return a; };
      const casos = quantos(cena.tempos);
      const ultimoCaso = casos ? cena.tempos[casos - 1] : -Infinity;
      const salto = D.fase(t, ultimoCaso, 0.18);
      const vertical = tela.vertical;
      ctx.save();
      ctx.globalAlpha = aIni;
      ctx.textBaseline = 'alphabetic';
      if (p.titulo) {
        ctx.fillStyle = p.corTexto;
        ctx.font = D.fonte(m * 0.07, tema.fontes.titulo, 600);
        ctx.textAlign = 'left';
        ctx.fillText(p.titulo, w * (vertical ? 0.08 : 0.06), h * (vertical ? 0.12 : 0.15), w * (vertical ? 0.84 : 0.5));
      }
      const fNum = m * (vertical ? 0.12 : 0.1), fRot = m * 0.028;
      const contador = (valor, rotulo, x, y, alinhar, cor, pulsar) => {
        ctx.textAlign = alinhar;
        ctx.fillStyle = D.rgba(p.corTexto, 0.7);
        ctx.font = D.fonte(fRot, tema.fontes.mono, 700);
        ctx.fillText(rotulo, x, y - fNum * 0.95);
        ctx.save();
        const s = 1 + (pulsar ? Math.sin(Math.PI * salto) * 0.08 : 0);
        ctx.translate(x, y); ctx.scale(s, s);
        const txt = String(valor);
        const extra = p.mostrarTotal && pulsar ? ' de ' + nos.length : '';
        const fonteNum = D.fonte(fNum, tema.fontes.mono, 700), fonteExtra = D.fonte(fNum * 0.4, tema.fontes.mono, 400);
        ctx.font = fonteNum;
        const lw = ctx.measureText(txt).width;
        ctx.font = fonteExtra;
        const ew = extra ? ctx.measureText(extra).width : 0;
        const x0 = alinhar === 'right' ? -(lw + ew) : 0;
        ctx.textAlign = 'left';
        ctx.fillStyle = cor;
        ctx.font = fonteNum;
        ctx.fillText(txt, x0, 0);
        if (extra) {
          ctx.font = fonteExtra;
          ctx.fillStyle = D.rgba(p.corTexto, 0.6);
          ctx.fillText(extra, x0 + lw, 0);
        }
        ctx.restore();
      };
      const corCasos = casos > 0 ? p.corInfectado : p.corTexto;
      if (vertical) {
        contador(casos, p.rotuloContador, w * 0.08, h * 0.92, 'left', corCasos, true);
        if (p.recuperar) contador(quantos(cena.tempoRec), p.rotuloRecuperados, w * 0.92, h * 0.92, 'right', p.corRecuperado, false);
      } else {
        contador(casos, p.rotuloContador, w * 0.94, h * 0.15, 'right', corCasos, true);
        if (p.recuperar) contador(quantos(cena.tempoRec), p.rotuloRecuperados, w * 0.94 - m * 0.36, h * 0.15, 'right', p.corRecuperado, false);
      }
      ctx.restore();

      if (!tela.transparente) D.grao(ctx, tela, p.grao, t);
    },
  });
})();
