// Ficha com tarja: documento fictício em que tarjas cobrem os campos, uma a uma.
(function () {
  'use strict';

  // Sílabas para gerar palavras sem sentido no bloco de relatório.
  const SILABAS = ['ra', 'te', 'mon', 'ci', 'pa', 'lo', 'ver', 'sa', 'di', 'cor', 'ne', 'tu', 'man', 'pre', 'vi', 'gal', 'to',
    'res', 'for', 'na', 'ces', 'li', 'do', 'tri', 'bu', 'ma', 'en', 'ção', 'gra', 'mos', 'ri', 'la', 'com', 'des', 'ter'];

  const FONTES_DOC = { maquina: 'Special Elite', mono: 'IBM Plex Mono' };

  Estudio.registrar({
    id: 'ficha-tarja',
    nome: 'Ficha com tarja',
    descricao: 'Documento fictício em que tarjas cobrem campos, uma a uma.',
    duracao: 9,

    controles: [
      { secao: 'Documento' },
      { id: 'titulo', tipo: 'texto', rotulo: 'Título', padrao: 'FICHA DE REGISTRO' },
      { id: 'orgao', tipo: 'texto', rotulo: 'Cabeçalho', padrao: 'ARQUIVO CENTRAL · SEÇÃO 4' },
      {
        id: 'campos', tipo: 'lista', rotulo: 'Campos', max: 12,
        ajuda: 'Marque "Censurar" nos campos que recebem tarja.',
        itens: [
          { id: 'rotulo', tipo: 'texto', rotulo: 'Rótulo', padrao: 'CAMPO' },
          { id: 'valor', tipo: 'texto', rotulo: 'Valor', padrao: 'Conteúdo do campo' },
          { id: 'censurar', tipo: 'booleano', rotulo: 'Censurar', padrao: true },
        ],
        padrao: [
          { rotulo: 'IDENTIFICAÇÃO', valor: 'Indivíduo A', censurar: true },
          { rotulo: 'CÓDIGO DE REGISTRO', valor: '0413-B / 77', censurar: true },
          { rotulo: 'ORIGEM', valor: 'Setor 7, unidade norte', censurar: false },
          { rotulo: 'DATA DE ENTRADA', valor: '12/03/1998', censurar: true },
          { rotulo: 'SITUAÇÃO', valor: 'Em análise', censurar: false },
          { rotulo: 'OBSERVAÇÕES', valor: 'Acesso restrito. Consultar apenas com autorização do arquivo central.', censurar: true },
        ],
      },
      { id: 'foto', tipo: 'booleano', rotulo: 'Foto 3x4 (silhueta)', padrao: true },
      { id: 'textoFalso', tipo: 'booleano', rotulo: 'Bloco de relatório (texto ilegível)', padrao: true },
      { id: 'tarjarTexto', tipo: 'booleano', rotulo: 'Tarjar trechos do relatório', padrao: true, visivelSe: p => p.textoFalso },

      { id: 'relatorio', tipo: 'textoLongo', rotulo: 'Texto do relatório (vazio = ilegível)', padrao: '', linhas: 8,
        visivelSe: p => p.textoFalso },

      { secao: 'Papel' },
      { id: 'papel', tipo: 'opcoes', rotulo: 'Estilo do papel', padrao: 'envelhecido',
        opcoes: { limpo: 'Limpo', envelhecido: 'Envelhecido', fotocopia: 'Fotocópia', amassado: 'Amassado' } },
      { id: 'fonteDoc', tipo: 'opcoes', rotulo: 'Letra do documento', padrao: 'maquina',
        opcoes: { maquina: 'Máquina de escrever', mono: 'Monoespaçada', tema: 'Fonte de texto do tema' } },
      { id: 'inclinacao', tipo: 'numero', rotulo: 'Inclinação', padrao: -1.5, min: -8, max: 8, passo: 0.5, unidade: '°' },
      { id: 'corMesa', tipo: 'cor', rotulo: 'Cor da mesa (fundo)', padrao: 'tema:fundo' },

      { secao: 'Tarjas' },
      { id: 'corTarja', tipo: 'cor', rotulo: 'Cor da tarja', padrao: '#111111' },
      { id: 'estiloTarja', tipo: 'opcoes', rotulo: 'Estilo', padrao: 'solida', opcoes: { solida: 'Sólida', marcador: 'Marcador (traço irregular)' } },
      { id: 'entrada', tipo: 'opcoes', rotulo: 'Entrada', padrao: 'desliza', opcoes: { desliza: 'Desliza da esquerda', surge: 'Surge' } },
      { id: 'ordem', tipo: 'opcoes', rotulo: 'Ordem', padrao: 'sequencial', opcoes: { sequencial: 'De cima para baixo', inversa: 'De baixo para cima', sorteada: 'Sorteada' } },
      { id: 'inicio', tipo: 'numero', rotulo: 'Primeira tarja em', padrao: 0.8, min: 0, max: 10, passo: 0.1, unidade: 's' },
      { id: 'intervalo', tipo: 'numero', rotulo: 'Intervalo entre tarjas', padrao: 0.55, min: 0.1, max: 3, passo: 0.05, unidade: 's' },

      { secao: 'Carimbo e câmera' },
      { id: 'carimbo', tipo: 'booleano', rotulo: 'Carimbo no final', padrao: true },
      { id: 'carimboTexto', tipo: 'texto', rotulo: 'Texto do carimbo', padrao: 'CONFIDENCIAL', visivelSe: p => p.carimbo },
      { id: 'carimboCor', tipo: 'cor', rotulo: 'Cor do carimbo', padrao: 'tema:alerta', visivelSe: p => p.carimbo },
      { id: 'carimboAngulo', tipo: 'numero', rotulo: 'Ângulo do carimbo', padrao: -12, min: -45, max: 45, passo: 1, unidade: '°', visivelSe: p => p.carimbo },
      { id: 'aproximacao', tipo: 'numero', rotulo: 'Aproximação da câmera', padrao: 0.12, min: 0, max: 0.6, passo: 0.01 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.25, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, rnd, tela, tema, D }) {
      const w = tela.largura, h = tela.altura;
      const pw = Math.min(w * 0.86, h * 0.9 / 1.38), ph = pw * 1.38;
      const u = pw / 100;
      const fonteDoc = p.fonteDoc === 'tema' ? tema.fontes.texto : FONTES_DOC[p.fonteDoc];
      const tinta = { fotocopia: '#2b2b2b', envelhecido: '#2a2318' }[p.papel] || '#1b1a19';

      const med = D.criarCanvas(4, 4).getContext('2d');
      const itens = [];   // textos a desenhar
      const tarjas = [];  // { rets: [...], chave } cada uma é um passo da animação
      const rTarja = rnd.filho('tarjas');

      // Cabeçalho.
      itens.push({ txt: p.orgao, x: pw / 2, y: 7 * u, fonte: D.fonte(2.3 * u, 'IBM Plex Mono', 700), alinhar: 'center', alfa: 0.75 });
      itens.push({ txt: p.titulo, x: pw / 2, y: 14 * u, fonte: D.fonte(5.6 * u, tema.fontes.titulo, 700), alinhar: 'center', alfa: 1 });
      const num = 'Nº ' + String(rnd.inteiro(100, 9999)).padStart(4, '0') + '/' + rnd.inteiro(70, 99) + '-' + rnd.escolher('ABCDEFGHJKLMNPR'.split(''));
      itens.push({ txt: num, x: 92 * u, y: 21 * u, fonte: D.fonte(2.5 * u, fonteDoc), alinhar: 'right', alfa: 0.85 });
      itens.push({ txt: 'FOLHA 1/1', x: 8 * u, y: 21 * u, fonte: D.fonte(2.5 * u, fonteDoc), alinhar: 'left', alfa: 0.85 });
      const linhas = [[8 * u, 17 * u, 92 * u, 17 * u], [8 * u, 17.6 * u, 92 * u, 17.6 * u]];

      // Campos.
      const larguraCampo = (p.foto ? 60 : 84) * u;
      let y = 27 * u;
      const fRot = D.fonte(2.1 * u, 'IBM Plex Mono', 700), fVal = D.fonte(3.4 * u, fonteDoc);
      (p.campos || []).forEach((c, ci) => {
        itens.push({ txt: c.rotulo, x: 8 * u, y, fonte: fRot, alinhar: 'left', alfa: 0.6 });
        med.font = fVal;
        const ls = D.quebrarLinhas(med, c.valor, larguraCampo).slice(0, 3);
        const rets = [];
        ls.forEach((l, li) => {
          const yl = y + 4.6 * u + li * 4.4 * u;
          itens.push({ txt: l, x: 8 * u, y: yl, fonte: fVal, alinhar: 'left', alfa: 1 });
          linhas.push([8 * u, yl + 1.1 * u, 8 * u + larguraCampo, yl + 1.1 * u, true]);
          const lw = Math.max(6 * u, med.measureText(l).width);
          rets.push({ x: 7.2 * u, y: yl - 3.3 * u, w: lw + 1.6 * u, h: 4.3 * u, j: rTarja() });
        });
        if (c.censurar && rets.length) tarjas.push({ rets, chave: ci });
        y += 4.6 * u + ls.length * 4.4 * u + 3 * u;
      });

      // Foto.
      const foto = p.foto ? { x: 70 * u, y: 25 * u, w: 22 * u, h: 29.3 * u } : null;
      y = Math.max(y, foto ? foto.y + foto.h + 4 * u : 0);

      // Relatório com palavras sem sentido.
      if (p.textoFalso && y < ph - 16 * u) {
        const rr = rnd.filho('relatorio');
        itens.push({ txt: 'RELATÓRIO', x: 8 * u, y: y + 2 * u, fonte: fRot, alinhar: 'left', alfa: 0.6 });
        y += 6.5 * u;
        const fRel = D.fonte(2.7 * u, fonteDoc);
        med.font = fRel;
        const espaco = med.measureText(' ').width;
        let chave = 100;
        const reais = (p.relatorio || '').split(/\s+/).filter(Boolean);
        while (y < ph - 10 * u && (!p.relatorio || reais.length)) {
          let x = 8 * u;
          const fimLinha = 92 * u - (rr.chance(0.15) ? rr.entre(10, 40) * u : 0);
          const palavras = [];
          while (p.relatorio) {                  // texto de verdade: quebra em linhas
            const w = reais.length ? med.measureText(reais[0]).width : 0;
            if (!reais.length || (palavras.length && x + w > 92 * u)) break;
            palavras.push({ pal: reais.shift(), x, w });
            x += w + espaco;
          }
          while (!p.relatorio) {
            let pal = '';
            const nSil = rr.inteiro(1, 4);
            for (let k = 0; k < nSil; k++) pal += rr.escolher(SILABAS);
            const pw2 = med.measureText(pal).width;
            if (x + pw2 > fimLinha) break;
            palavras.push({ pal, x, w: pw2 });
            x += pw2 + espaco;
          }
          itens.push({ txt: palavras.map(q => q.pal).join(' '), x: 8 * u, y, fonte: fRel, alinhar: 'left', alfa: 0.85 });
          if (p.tarjarTexto && palavras.length > 3 && rr.chance(0.3)) {
            const ini = rr.inteiro(0, palavras.length - 2);
            const fim = Math.min(palavras.length - 1, ini + rr.inteiro(1, 4));
            const x0 = palavras[ini].x - 0.6 * u, x1 = palavras[fim].x + palavras[fim].w + 0.6 * u;
            tarjas.push({ rets: [{ x: x0, y: y - 2.6 * u, w: x1 - x0, h: 3.4 * u, j: rr() }], chave: chave++ });
          }
          y += 4 * u;
        }
      }

      // Ordem das tarjas.
      let ordem = tarjas.slice();
      if (p.ordem === 'inversa') ordem.reverse();
      else if (p.ordem === 'sorteada') ordem = rnd.filho('ordem').embaralhar(ordem);

      // Carimbo pré-desenhado (com falhas de tinta).
      let carimbo = null;
      if (p.carimbo && p.carimboTexto) {
        const k = 2;
        const fC = D.fonte(7 * u * k, tema.fontes.titulo, 700);
        med.font = fC;
        const tw = med.measureText(p.carimboTexto).width;
        const cw = tw + 8 * u * k, chh = 12 * u * k;
        const cv = D.criarCanvas(cw + 4 * k, chh + 4 * k);
        const g = cv.getContext('2d');
        g.strokeStyle = g.fillStyle = p.carimboCor;
        g.lineWidth = 1.1 * u * k;
        D.retArredondado(g, 2 * k + g.lineWidth / 2, 2 * k + g.lineWidth / 2, cw - g.lineWidth, chh - g.lineWidth, 1.5 * u * k);
        g.stroke();
        g.lineWidth = 0.4 * u * k;
        D.retArredondado(g, 2 * k + 1.8 * u * k, 2 * k + 1.8 * u * k, cw - 3.6 * u * k, chh - 3.6 * u * k, 0.8 * u * k);
        g.stroke();
        g.font = fC; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(p.carimboTexto, cv.width / 2, cv.height / 2 + 0.4 * u * k);
        // Falhas: apaga pontos e manchas.
        g.globalCompositeOperation = 'destination-out';
        g.globalAlpha = 0.55;
        g.fillStyle = g.createPattern(D.texturaRuido(128, 3), 'repeat');
        g.fillRect(0, 0, cv.width, cv.height);
        g.globalAlpha = 1;
        const rc = rnd.filho('carimbo');
        for (let i = 0; i < 26; i++) {
          g.fillStyle = 'rgba(0,0,0,' + rc.entre(0.2, 0.7).toFixed(2) + ')';
          g.beginPath();
          g.arc(rc() * cv.width, rc() * cv.height, rc.entre(0.3, 1.8) * u * k, 0, D.TAU);
          g.fill();
        }
        carimbo = { cv, k, x: pw * rnd.entre(0.5, 0.62), y: ph * rnd.entre(0.36, 0.46) };
      }

      return {
        pw, ph, u, tinta, itens, linhas, foto, ordem, carimbo,
        textura: D.papel(pw, ph, p.papel, rnd.semente),
      };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura;
      const { pw, ph, u, tinta } = cena;

      // ---- Mesa ----
      if (!tela.transparente) {
        D.fundo(ctx, tela, p.corMesa);
        D.vinheta(ctx, tela, 0.5, '#000000');
      }

      // ---- Cronograma ----
      const animT = Math.min(0.45, p.intervalo * 0.85);
      const fimTarjas = p.inicio + Math.max(0, cena.ordem.length - 1) * p.intervalo + animT;
      const tCarimbo = fimTarjas + 0.45;
      const impacto = cena.carimbo ? D.fase(t, tCarimbo, 0.22) : 0;
      const tremor = impacto > 0 && impacto < 1 ? 0 : (cena.carimbo && t > tCarimbo + 0.22 ? Math.exp(-(t - tCarimbo - 0.22) * 14) : 0);

      // ---- Câmera ----
      const zoom = 1 + p.aproximacao * D.suave.seno(D.fase(t, 0, tela.duracao));
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(Math.sin(t * 70) * tremor * u * 0.6, Math.cos(t * 63) * tremor * u * 0.6);
      ctx.rotate(p.inclinacao * Math.PI / 180);
      ctx.translate(-pw / 2, -ph / 2);

      // ---- Papel ----
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 4 * u;
      ctx.shadowOffsetY = 1.5 * u;
      ctx.drawImage(cena.textura, 0, 0, pw, ph);
      ctx.restore();

      // ---- Linhas e textos ----
      ctx.strokeStyle = D.rgba(tinta, 0.55);
      cena.linhas.forEach(([x1, y1, x2, y2, pontilhada]) => {
        ctx.lineWidth = pontilhada ? 0.15 * u : 0.25 * u;
        ctx.setLineDash(pontilhada ? [0.4 * u, 0.6 * u] : []);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.textBaseline = 'alphabetic';
      cena.itens.forEach(it => {
        ctx.font = it.fonte;
        ctx.textAlign = it.alinhar;
        ctx.fillStyle = D.rgba(tinta, it.alfa);
        ctx.fillText(it.txt, it.x, it.y);
      });

      // ---- Foto ----
      if (cena.foto) {
        const f = cena.foto;
        ctx.fillStyle = D.rgba(tinta, 0.08);
        ctx.fillRect(f.x, f.y, f.w, f.h);
        ctx.strokeStyle = D.rgba(tinta, 0.6);
        ctx.lineWidth = 0.25 * u;
        ctx.strokeRect(f.x, f.y, f.w, f.h);
        ctx.save();
        ctx.beginPath(); ctx.rect(f.x, f.y, f.w, f.h); ctx.clip();
        ctx.fillStyle = D.rgba(tinta, 0.32);
        ctx.beginPath(); ctx.arc(f.x + f.w / 2, f.y + f.h * 0.4, f.w * 0.2, 0, D.TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(f.x + f.w / 2, f.y + f.h * 1.02, f.w * 0.42, f.h * 0.38, 0, 0, D.TAU); ctx.fill();
        ctx.restore();
        ctx.fillStyle = D.rgba(tinta, 0.5);
        ctx.font = D.fonte(1.8 * u, 'IBM Plex Mono', 700);
        ctx.textAlign = 'center';
        ctx.fillText('FOTO', f.x + f.w / 2, f.y + f.h + 2.6 * u);
      }

      // ---- Tarjas ----
      cena.ordem.forEach((tj, i) => {
        tj.rets.forEach((r, li) => {
          const k = D.fase(t, p.inicio + i * p.intervalo + li * animT * 0.5, animT);
          if (k <= 0) return;
          const e = D.suave.saida(k);
          ctx.save();
          if (p.estiloTarja === 'marcador') {
            ctx.strokeStyle = D.rgba(p.corTarja, 0.93);
            ctx.lineCap = 'round';
            ctx.lineWidth = r.h * 0.5;
            const fim = p.entrada === 'desliza' ? e : 1;
            if (p.entrada === 'surge') ctx.globalAlpha = e;
            for (let s = 0; s < 3; s++) {
              const yy = r.y + r.h * (0.25 + s * 0.25) + (D.hash(s, Math.floor(r.j * 1e6), 1) - 0.5) * r.h * 0.15;
              const inc = (D.hash(s, Math.floor(r.j * 1e6), 2) - 0.5) * r.h * 0.2;
              ctx.beginPath();
              ctx.moveTo(r.x + r.h * 0.2, yy);
              ctx.lineTo(r.x + r.h * 0.2 + (r.w - r.h * 0.4) * fim, yy + inc * fim);
              ctx.stroke();
            }
          } else {
            ctx.fillStyle = p.corTarja;
            let largura = r.w, altura = r.h, yy = r.y;
            if (p.entrada === 'desliza') largura = r.w * e;
            else { ctx.globalAlpha = e; altura = r.h * D.lerp(1.4, 1, e); yy = r.y - (altura - r.h) / 2; }
            // Borda levemente irregular.
            const sem = Math.floor(r.j * 1e6);
            const jit = q => (D.hash(q, sem, 5) - 0.5) * r.h * 0.12;
            ctx.beginPath();
            ctx.moveTo(r.x + jit(1), yy + jit(2));
            ctx.lineTo(r.x + largura + jit(3), yy + jit(4));
            ctx.lineTo(r.x + largura + jit(5), yy + altura + jit(6));
            ctx.lineTo(r.x + jit(7), yy + altura + jit(8));
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        });
      });

      // ---- Carimbo ----
      if (cena.carimbo && impacto > 0) {
        const c = cena.carimbo;
        const esc = D.lerp(1.9, 1, D.suave.entrada(impacto));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(p.carimboAngulo * Math.PI / 180);
        ctx.scale(esc / c.k, esc / c.k);
        ctx.globalAlpha = 0.88 * D.limitar(impacto * 1.5, 0, 1);
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(c.cv, -c.cv.width / 2, -c.cv.height / 2);
        ctx.restore();
      }
      ctx.restore();

      if (!tela.transparente) D.grao(ctx, tela, p.grao, t);
    },
  });
})();
