// Checklist de protocolo: folha com itens numerados; cada um é marcado à caneta e no fim um carimbo bate.
(function () {
  'use strict';

  const PAPEIS = { limpo: 1, envelhecido: 1, fotocopia: 1, amassado: 1 };

  Estudio.registrar({
    id: 'checklist',
    nome: 'Checklist de protocolo',
    descricao: 'Itens de um procedimento marcados um a um à caneta; carimbo no fim.',
    duracao: 9,

    controles: [
      { secao: 'Conteúdo' },
      { id: 'titulo', tipo: 'texto', rotulo: 'Título', padrao: 'PROTOCOLO 7-B' },
      { id: 'subtitulo', tipo: 'texto', rotulo: 'Subtítulo (opcional)', padrao: 'Procedimento de contenção' },
      {
        id: 'itens', tipo: 'lista', rotulo: 'Itens (marcados nesta ordem)', max: 10,
        itens: [
          { id: 'texto', tipo: 'texto', rotulo: 'Texto', padrao: 'Novo item' },
          { id: 'em', tipo: 'numero', rotulo: 'Aparece em (0 = automático)', padrao: 0, min: 0, max: 60, passo: 0.1, unidade: 's' },
          { id: 'estado', tipo: 'opcoes', rotulo: 'Marca', padrao: 'ok',
            opcoes: { ok: 'Feito', falha: 'Falhou (X vermelho)', pendente: 'Fica em branco' } },
        ],
        padrao: [
          { texto: 'Isolar o setor e lacrar as portas', estado: 'ok' },
          { texto: 'Desligar a iluminação do corredor', estado: 'ok' },
          { texto: 'Contar os presentes duas vezes', estado: 'ok' },
          { texto: 'Não responder a chamados vindos de dentro', estado: 'ok' },
        ],
      },
      { id: 'carimbo', tipo: 'texto', rotulo: 'Carimbo no fim', padrao: 'CONTENÇÃO CONFIRMADA', ajuda: 'Em branco: sem carimbo.' },
      { id: 'numerar', tipo: 'booleano', rotulo: 'Numerar os itens', padrao: true },

      { secao: 'Animação' },
      { id: 'aparecer', tipo: 'opcoes', rotulo: 'Itens', padrao: 'todos',
        opcoes: { todos: 'Já estão escritos', umAUm: 'Aparecem um a um, antes da marca' } },
      { id: 'marcaOk', tipo: 'opcoes', rotulo: 'Marca de "feito"', padrao: 'visto',
        opcoes: { visto: 'Visto à mão', x: 'X à mão', cheio: 'Quadrado preenchido' } },
      { id: 'riscar', tipo: 'booleano', rotulo: 'Riscar o texto dos itens feitos', padrao: false },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.6, min: 0, max: 10, passo: 0.1, unidade: 's',
        ajuda: 'O ritmo das marcas se ajusta para o carimbo cair perto do fim.' },

      { secao: 'Aparência' },
      { id: 'fundo', tipo: 'opcoes', rotulo: 'Fundo', padrao: 'envelhecido',
        opcoes: { limpo: 'Papel limpo', envelhecido: 'Papel envelhecido', fotocopia: 'Fotocópia', amassado: 'Papel amassado', tema: 'Cores do tema' } },
      { id: 'fonteTexto', tipo: 'opcoes', rotulo: 'Fonte', padrao: 'maquina',
        opcoes: { maquina: 'Máquina de escrever', mono: 'Mono do tema', texto: 'Texto do tema' } },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho', padrao: 1, min: 0.6, max: 1.5, passo: 0.05, unidade: '×' },
      { id: 'corTinta', tipo: 'cor', rotulo: 'Tinta (no papel)', padrao: '#1f1c18', visivelSe: p => !!PAPEIS[p.fundo] },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Texto', padrao: 'tema:texto', visivelSe: p => !PAPEIS[p.fundo] },
      { id: 'corCaneta', tipo: 'cor', rotulo: 'Caneta', padrao: '#1d3f9a', visivelSe: p => !!PAPEIS[p.fundo] },
      { id: 'corMarca', tipo: 'cor', rotulo: 'Marcas', padrao: 'tema:destaque', visivelSe: p => !PAPEIS[p.fundo] },
      { id: 'corFalha', tipo: 'cor', rotulo: 'Falha', padrao: 'tema:alerta' },
      { id: 'corCarimbo', tipo: 'cor', rotulo: 'Carimbo', padrao: 'tema:alerta' },
      { id: 'aproximacao', tipo: 'numero', rotulo: 'Aproximação lenta', padrao: 0.05, min: 0, max: 0.3, passo: 0.01 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, rnd, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const familia = { maquina: 'Special Elite', mono: tema.fontes.mono, texto: tema.fontes.texto }[p.fonteTexto] || 'Special Elite';
      const f = m * 0.048 * p.tamanho;
      const caixa = f * 1.15;
      const xEsq = w * 0.08;
      const recuoNum = p.numerar ? f * 2.1 : 0;
      const xTexto = xEsq + caixa + f * 0.7 + recuoNum;
      const larguraTexto = w * 0.92 - xTexto;
      const med = D.criarCanvas(4, 4).getContext('2d');
      med.font = D.fonte(f, familia, 400);

      // Cabeçalho.
      let y = h * (tela.vertical ? 0.14 : 0.1);
      const fTitulo = f * 1.7;
      const cab = { titulo: { y }, sub: null, regra: 0 };
      if (p.titulo) y += fTitulo * 0.4;
      if (p.subtitulo) { cab.sub = { y: y + f * 1.1 }; y += f * 1.6; }
      cab.regra = y + f * 0.6;
      y = cab.regra + f * 1.8;

      // Itens com quebra de linha.
      const lista = (p.itens || []).filter(it => String(it.texto || '').trim());
      const itens = lista.map((it, i) => {
        const linhas = D.quebrarLinhas(med, String(it.texto), larguraTexto).slice(0, 3);
        const item = {
          estado: it.estado || 'ok', linhas, y,
          largura: linhas.map(l => med.measureText(l).width),
          num: String(i + 1).padStart(2, '0') + '.',
          traco: tracoAMao(rnd.filho('marca' + i), it.estado === 'falha' ? 'x' : p.marcaOk),
        };
        y += Math.max(caixa, linhas.length * f * 1.3) + f * 1.25;
        return item;
      });

      // Carimbo pré-desenhado, com falhas de tinta.
      let carimbo = null;
      if (p.carimbo) {
        const fc = f * 1.15, k = 2;
        med.font = D.fonte(fc, tema.fontes.titulo, 700);
        const tw = med.measureText(p.carimbo).width;
        const cw = Math.min(w * 0.8, tw + fc * 1.6), ch = fc * 2.2, borda = fc * 0.14;
        const cv = D.criarCanvas((cw + borda * 4) * k, (ch + borda * 4) * k);
        const c = cv.getContext('2d');
        c.scale(k, k);
        c.strokeStyle = p.corCarimbo;
        c.fillStyle = p.corCarimbo;
        c.lineWidth = borda;
        D.retArredondado(c, borda * 2, borda * 2, cw, ch, fc * 0.2); c.stroke();
        c.lineWidth = borda * 0.4;
        D.retArredondado(c, borda * 3.6, borda * 3.6, cw - borda * 3.2, ch - borda * 3.2, fc * 0.12); c.stroke();
        c.font = D.fonte(fc, tema.fontes.titulo, 700);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(p.carimbo, borda * 2 + cw / 2, borda * 2 + ch / 2 + fc * 0.05, cw - fc * 0.8);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'destination-out';
        c.globalAlpha = 0.5;
        c.fillStyle = c.createPattern(D.texturaRuido(128, 17), 'repeat');
        c.fillRect(0, 0, cv.width, cv.height);
        carimbo = { cv, k, angulo: rnd.filho('carimbo').entre(-12, -5), y: Math.min(h * 0.86, y + f * 1.5) };
      }

      // Centraliza o bloco na altura quando sobra espaço.
      const fim = carimbo ? carimbo.y + f * 2 : y;
      const inicio = cab.titulo.y - fTitulo;
      const dy = Math.max(0, (h - (fim - inicio)) / 2 - inicio) * 0.85;
      cab.titulo.y += dy; if (cab.sub) cab.sub.y += dy; cab.regra += dy;
      itens.forEach(it => { it.y += dy; });
      if (carimbo) carimbo.y += dy;

      return { itens, cab, f, fTitulo, caixa, xEsq, xTexto, familia, carimbo, recuoNum };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const papel = !!PAPEIS[p.fundo];
      const tinta = papel ? p.corTinta : p.corTexto;
      const { itens, cab, f, fTitulo, caixa, xEsq, xTexto, familia, carimbo, recuoNum } = cena;
      const caneta = papel ? p.corCaneta : p.corMarca;
      const n = itens.length;

      // ---- Cronograma ----
      const t0 = p.inicio;
      const fimMarcas = tela.duracao * 0.9 - (carimbo ? 1.3 : 0.3);
      const slot = n ? Math.max(0.4, (fimMarcas - t0) / n) : 0;
      const hora = i => Number((p.itens[i] || {}).em) || 0;   // item preso à fala
      const tItem = i => hora(i) || t0 + i * slot;
      const umAUm = p.aparecer === 'umAUm';
      const tMarca = i => tItem(i) + (hora(i) ? 0.2 : umAUm ? slot * 0.45 : slot * 0.2);
      const durMarca = hora(0) ? 0.22 : Math.min(0.45, slot * 0.4);
      const tCarimbo = n ? tMarca(n - 1) + durMarca + 0.5 : t0;

      // ---- Fundo e câmera ----
      if (papel && !tela.transparente) ctx.drawImage(D.papel(w, h, p.fundo, 'checklist'), 0, 0, w, h);
      else D.fundo(ctx, tela, tema.cores.fundo);
      const bate = carimbo ? D.fase(t, tCarimbo, 0.25) : 0;
      const tremida = bate > 0 && bate < 1 ? Math.sin(bate * Math.PI * 4) * (1 - bate) * m * 0.006 : 0;
      const zoom = 1 + p.aproximacao * D.suave.seno(D.fase(t, 0, tela.duracao));
      ctx.save();
      ctx.translate(w / 2 + tremida, h / 2 + tremida * 0.6);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2);

      // ---- Cabeçalho ----
      const aCab = D.suave.saida(D.fase(t, 0, 0.5));
      ctx.globalAlpha = aCab;
      ctx.fillStyle = tinta;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      if (p.titulo) {
        ctx.font = D.fonte(fTitulo, tema.fontes.titulo, 700);
        ctx.fillText(p.titulo, xEsq, cab.titulo.y, w * 0.84);
      }
      if (cab.sub) {
        ctx.font = D.fonte(f * 0.95, familia, 400);
        ctx.fillStyle = D.rgba(tinta, 0.75);
        ctx.fillText(p.subtitulo, xEsq, cab.sub.y, w * 0.84);
      }
      ctx.fillStyle = tinta;
      ctx.fillRect(xEsq, cab.regra, (w * 0.84) * D.suave.entradaSaida(D.fase(t, 0.1, 0.6)), Math.max(2, f * 0.06));
      ctx.globalAlpha = 1;

      // ---- Itens ----
      itens.forEach((it, i) => {
        const a = umAUm ? D.suave.saida(D.fase(t, tItem(i), 0.35)) : D.suave.saida(D.fase(t, 0.2 + i * 0.07, 0.4));
        if (a <= 0) return;
        const yb = it.y;                     // base da primeira linha
        const yc = yb - f * 0.35;            // centro vertical da caixa
        ctx.save();
        ctx.globalAlpha = a;
        // Número e caixa.
        if (p.numerar) {
          ctx.font = D.fonte(f, familia, 400);
          ctx.fillStyle = D.rgba(tinta, 0.7);
          ctx.fillText(it.num, xEsq, yb);
        }
        const xc = xEsq + recuoNum;
        ctx.strokeStyle = tinta;
        ctx.lineWidth = Math.max(2, f * 0.07);
        ctx.strokeRect(xc, yc - caixa / 2, caixa, caixa);
        // Texto.
        ctx.font = D.fonte(f, familia, 400);
        const falhou = it.estado === 'falha' && t >= tMarca(i) + durMarca;
        ctx.fillStyle = falhou ? p.corFalha : tinta;
        it.linhas.forEach((l, j) => ctx.fillText(l, xTexto, yb + j * f * 1.3));
        ctx.restore();

        // Marca à caneta.
        if (it.estado === 'pendente') return;
        const k = D.fase(t, tMarca(i), durMarca);
        if (k <= 0) return;
        const corMarca = it.estado === 'falha' ? p.corFalha : caneta;
        ctx.save();
        if (it.estado === 'ok' && p.marcaOk === 'cheio') {
          ctx.fillStyle = corMarca;
          const s = caixa * 0.72 * D.suave.saidaVolta(k);
          ctx.fillRect(xc + caixa / 2 - s / 2, yc - s / 2, s, s);
        } else {
          ctx.strokeStyle = corMarca;
          ctx.lineWidth = f * 0.14;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const pts = s => s.map(([u, v]) => [xc + u * caixa, yc - caixa / 2 + v * caixa]);
          // Cada traço ocupa sua parte do tempo da marca.
          const nT = it.traco.length;
          it.traco.forEach((tr, j) => D.tracoParcial(ctx, pts(tr), D.limitar(k * nT - j, 0, 1)));
        }
        // Risco no texto dos itens feitos.
        if (p.riscar && it.estado === 'ok') {
          const kr = D.suave.entradaSaida(D.fase(t, tMarca(i) + durMarca, 0.35));
          ctx.strokeStyle = D.rgba(caneta, 0.85);
          ctx.lineWidth = f * 0.08;
          it.linhas.forEach((l, j) => {
            const yy = yb + j * f * 1.3 - f * 0.3;
            ctx.beginPath(); ctx.moveTo(xTexto - f * 0.1, yy); ctx.lineTo(xTexto - f * 0.1 + (it.largura[j] + f * 0.2) * kr, yy); ctx.stroke();
          });
        }
        ctx.restore();
      });

      // ---- Carimbo ----
      if (carimbo && t >= tCarimbo) {
        const e = D.suave.entrada(D.fase(t, tCarimbo, 0.18));
        ctx.save();
        ctx.translate(w / 2, carimbo.y);
        ctx.rotate(carimbo.angulo * Math.PI / 180);
        const s = D.lerp(1.8, 1, e) / carimbo.k;
        ctx.scale(s, s);
        ctx.globalAlpha = 0.9 * D.limitar(e * 1.5, 0, 1);
        ctx.drawImage(carimbo.cv, -carimbo.cv.width / 2, -carimbo.cv.height / 2);
        ctx.restore();
      }
      ctx.restore();

      if (!tela.transparente) D.grao(ctx, tela, p.grao, t);
    },
  });

  // Traços de caneta em coordenadas da caixa (0..1), com tremor de mão.
  function tracoAMao(r, tipo) {
    const j = () => r.entre(-0.05, 0.05);
    const curva = (a, b, meio) => {
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const u = k / 12;
        const mx = (a[0] + b[0]) / 2 + meio[0], my = (a[1] + b[1]) / 2 + meio[1];
        pts.push([(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * b[1]]);
      }
      return pts;
    };
    if (tipo === 'x') {
      return [
        curva([0.12 + j(), 0.1 + j()], [0.9 + j(), 0.92 + j()], [j(), j()]),
        curva([0.88 + j(), 0.1 + j()], [0.1 + j(), 0.9 + j()], [j(), j()]),
      ];
    }
    // Visto: desce curto e sobe longo, passando um pouco da caixa.
    const a = [0.12 + j(), 0.5 + j()], b = [0.4 + j(), 0.85 + j()], c = [1.05 + j(), -0.2 + j()];
    return [curva(a, b, [0, 0.02]).concat(curva(b, c, [-0.06, 0.04]).slice(1))];
  }
})();
