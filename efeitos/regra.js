// Regra em destaque: a frase é datilografada e a palavra-chave (entre *asteriscos*) recebe um destaque.
(function () {
  'use strict';

  const FUNDOS_PAPEL = { limpo: 1, envelhecido: 1, fotocopia: 1 };

  Estudio.registrar({
    id: 'regra',
    nome: 'Regra em destaque',
    descricao: 'Frase datilografada; a palavra-chave ganha sublinhado, círculo ou carimbo.',
    duracao: 6,

    controles: [
      { secao: 'Texto' },
      { id: 'frase', tipo: 'textoLongo', rotulo: 'Frase', padrao: 'Não *toque* em nada.', linhas: 3,
        ajuda: 'Coloque a palavra-chave entre asteriscos: Não *toque* em nada. Pode marcar mais de uma.' },
      { id: 'rotulo', tipo: 'texto', rotulo: 'Rótulo acima (opcional)', padrao: 'REGRA 01' },

      { secao: 'Digitação' },
      { id: 'velocidade', tipo: 'numero', rotulo: 'Velocidade', padrao: 14, min: 3, max: 60, passo: 1, unidade: 'letras/s',
        ajuda: 'Se a frase não couber na duração, a digitação acelera sozinha.' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.5, min: 0, max: 10, passo: 0.1, unidade: 's' },
      { id: 'ritmo', tipo: 'booleano', rotulo: 'Ritmo irregular (mais humano)', padrao: true },
      { id: 'suspense', tipo: 'booleano', rotulo: 'Pausa antes da palavra-chave', padrao: true },
      { id: 'cursor', tipo: 'opcoes', rotulo: 'Cursor', padrao: 'barra', opcoes: { barra: 'Barra', bloco: 'Bloco', nenhum: 'Sem cursor' } },

      { secao: 'Destaque' },
      { id: 'tipo', tipo: 'opcoes', rotulo: 'Tipo', padrao: 'sublinhado',
        opcoes: { sublinhado: 'Sublinhado à mão', circulo: 'Círculo à mão', marcatexto: 'Marca-texto', carimbo: 'Carimbo em volta', riscado: 'Riscado (por cima da palavra)' } },
      { id: 'correcao', tipo: 'texto', rotulo: 'Correção escrita acima (riscado)', padrao: '', visivelSe: p => p.tipo === 'riscado' },
      { id: 'tracoEm', tipo: 'numero', rotulo: 'Traço em (0 = logo após digitar)', padrao: 0, min: 0, max: 30, passo: 0.1, unidade: 's' },
      { id: 'correcaoEm', tipo: 'numero', rotulo: 'Correção em (0 = após o traço)', padrao: 0, min: 0, max: 30, passo: 0.1, unidade: 's' },
      { id: 'corDestaque', tipo: 'cor', rotulo: 'Cor do destaque', padrao: 'tema:alerta' },
      { id: 'colorir', tipo: 'booleano', rotulo: 'Palavra-chave muda de cor', padrao: true, visivelSe: p => p.tipo !== 'marcatexto' },
      { id: 'atraso', tipo: 'numero', rotulo: 'Espera depois de digitar', padrao: 0.4, min: 0, max: 5, passo: 0.1, unidade: 's' },
      { id: 'duracaoDestaque', tipo: 'numero', rotulo: 'Duração do traço', padrao: 0.6, min: 0.1, max: 3, passo: 0.05, unidade: 's' },
      { id: 'espessura', tipo: 'numero', rotulo: 'Espessura', padrao: 1, min: 0.4, max: 2.5, passo: 0.1, unidade: '×',
        visivelSe: p => p.tipo !== 'marcatexto' },

      { secao: 'Aparência' },
      { id: 'fundo', tipo: 'opcoes', rotulo: 'Fundo', padrao: 'tema',
        opcoes: { tema: 'Cor do tema', limpo: 'Papel limpo', envelhecido: 'Papel envelhecido', fotocopia: 'Fotocópia' } },
      { id: 'fonteTexto', tipo: 'opcoes', rotulo: 'Fonte', padrao: 'maquina',
        opcoes: { maquina: 'Máquina de escrever', mono: 'Mono do tema', titulo: 'Título do tema', texto: 'Texto do tema' } },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho', padrao: 1, min: 0.4, max: 1.8, passo: 0.05, unidade: '×',
        ajuda: 'Frases longas são reduzidas para caber.' },
      { id: 'alinhar', tipo: 'opcoes', rotulo: 'Alinhamento', padrao: 'centro', opcoes: { centro: 'Centro', esquerda: 'Esquerda' } },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Texto', padrao: 'tema:texto', visivelSe: p => !FUNDOS_PAPEL[p.fundo] },
      { id: 'corTinta', tipo: 'cor', rotulo: 'Tinta (no papel)', padrao: '#1f1c18', visivelSe: p => !!FUNDOS_PAPEL[p.fundo] },
      { id: 'aproximacao', tipo: 'numero', rotulo: 'Aproximação lenta', padrao: 0.06, min: 0, max: 0.4, passo: 0.01 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, rnd, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const familia = { maquina: 'Special Elite', mono: tema.fontes.mono, titulo: tema.fontes.titulo, texto: tema.fontes.texto }[p.fonteTexto] || 'Special Elite';
      const peso = p.fonteTexto === 'titulo' ? 600 : 400;

      // Letras com a marca de palavra-chave; cada trecho entre asteriscos é um grupo.
      const letras = [];
      let dentro = false, grupo = -1;
      for (const ch of String(p.frase || '')) {
        if (ch === '*') { dentro = !dentro; if (dentro) grupo++; continue; }
        letras.push({ ch, grupo: dentro ? grupo : -1 });
      }
      const totalGrupos = grupo + 1;

      // Palavras e quebras de linha.
      const med = D.criarCanvas(4, 4).getContext('2d');
      const paragrafos = [[]];
      let palavra = [];
      const fecharPalavra = () => { if (palavra.length) paragrafos[paragrafos.length - 1].push(palavra); palavra = []; };
      letras.forEach(l => {
        if (l.ch === '\n') { fecharPalavra(); paragrafos.push([]); }
        else if (/\s/.test(l.ch)) { fecharPalavra(); }
        else palavra.push(l);
      });
      fecharPalavra();
      const texto = ls => ls.map(l => l.ch).join('');

      // Reduz a fonte até caber.
      const larguraMax = w * 0.8, alturaMax = h * (tela.vertical ? 0.5 : 0.56);
      let tam = m * 0.09 * p.tamanho, linhas = [];
      for (let tentativa = 0; tentativa < 30; tentativa++) {
        med.font = D.fonte(tam, familia, peso);
        linhas = [];
        let maiorPalavra = 0;
        paragrafos.forEach(par => {
          let atual = [];
          par.forEach(pal => {
            maiorPalavra = Math.max(maiorPalavra, med.measureText(texto(pal)).width);
            if (!atual.length) { atual = pal.slice(); return; }
            const espaco = { ch: ' ', grupo: pal[0].grupo >= 0 && atual[atual.length - 1].grupo === pal[0].grupo ? pal[0].grupo : -1 };
            const teste = atual.concat([espaco], pal);
            if (med.measureText(texto(teste)).width <= larguraMax) atual = teste;
            else { linhas.push(atual); atual = pal.slice(); }
          });
          linhas.push(atual);
        });
        if (linhas.length * tam * 1.35 <= alturaMax && maiorPalavra <= larguraMax) break;
        tam *= 0.92;
      }
      const lh = tam * (p.tipo === 'riscado' && p.correcao ? 2.1 : 1.35);   // abre espaço para a correção

      // Posição e instante de cada letra.
      const r = rnd.filho('ritmo');
      const tremido = p.fonteTexto === 'maquina';
      const yTopo = h / 2 - (linhas.length * lh) / 2;
      const xEsq = (w - larguraMax) / 2;
      const itens = [];
      let tempo = p.inicio;
      const intervalo = 1 / p.velocidade;
      linhas.forEach((linha, li) => {
        const s = texto(linha);
        // No carimbo, abre um respiro antes e depois da palavra-chave para a moldura não encostar.
        const folga = p.tipo === 'carimbo' ? tam * 0.3 : 0;
        const fronteira = i => i > 0 && linha[i].grupo !== linha[i - 1].grupo;
        const extras = linha.reduce((a, _, i) => a + (fronteira(i) ? folga : 0), 0);
        const lw = med.measureText(s).width + extras;
        const x0 = p.alinhar === 'esquerda' ? xEsq : (w - lw) / 2;
        const base = yTopo + li * lh + tam;
        let desloc = 0;
        linha.forEach((l, i) => {
          const anterior = linha[i - 1];
          if (p.suspense && l.grupo >= 0 && (!anterior || anterior.grupo !== l.grupo)) tempo += 0.45;
          if (fronteira(i)) desloc += folga;
          const x = x0 + desloc + med.measureText(s.slice(0, i)).width;
          const largura = med.measureText(l.ch).width;
          itens.push({
            ch: l.ch, grupo: l.grupo, x, largura, base, t: tempo,
            dy: tremido ? r.entre(-0.025, 0.025) * tam : 0,
            tinta: tremido ? r.entre(0.78, 1) : 1,
          });
          let dt = intervalo * (p.ritmo ? r.entre(0.55, 1.6) : 1);
          if (/[.!?]/.test(l.ch)) dt += intervalo * 4;
          else if (/[,;:]/.test(l.ch)) dt += intervalo * 2;
          tempo += dt;
        });
        tempo += intervalo * 2.5;   // retorno do carro
      });
      // Se a digitação e os destaques não couberem no vídeo, acelera a digitação.
      let fimDigitacao = itens.length ? itens[itens.length - 1].t + intervalo : p.inicio;
      const caudas = p.atraso + totalGrupos * (p.duracaoDestaque + 0.25) + 0.6;
      const limite = tela.duracao - caudas;
      if (fimDigitacao > limite && fimDigitacao > p.inicio) {
        const k = Math.max(0.15, (limite - p.inicio) / (fimDigitacao - p.inicio));
        itens.forEach(it => { it.t = p.inicio + (it.t - p.inicio) * k; });
        fimDigitacao = p.inicio + (fimDigitacao - p.inicio) * k;
      }

      // Retângulos de cada grupo (um por linha ocupada).
      const grupos = [];
      for (let g = 0; g < totalGrupos; g++) {
        const rets = [];
        itens.filter(it => it.grupo === g).forEach(it => {
          let ret = rets.find(rr => rr.base === it.base);
          if (!ret) { ret = { base: it.base, x0: it.x, x1: it.x + it.largura }; rets.push(ret); }
          ret.x0 = Math.min(ret.x0, it.x); ret.x1 = Math.max(ret.x1, it.x + it.largura);
        });
        rets.forEach(rr => { rr.semente = Math.floor(rnd.filho('traco' + g + ':' + rr.base)() * 1e6); });
        grupos.push({ rets, inicio: p.tracoEm > 0 ? p.tracoEm : fimDigitacao + p.atraso + g * (p.duracaoDestaque + 0.25) });
      }

      // Carimbos pré-desenhados com falhas de tinta.
      if (p.tipo === 'carimbo') {
        grupos.forEach((g, gi) => g.rets.forEach((rr, ri) => {
          const k = 2, pad = tam * 0.2, borda = tam * 0.09 * p.espessura;
          const cw = (rr.x1 - rr.x0 + pad * 2) * k, ch = tam * 1.5 * k;
          const cv = D.criarCanvas(cw + borda * 4 * k, ch + borda * 4 * k);
          const c = cv.getContext('2d');
          c.strokeStyle = p.corDestaque;
          c.lineWidth = borda * k;
          D.retArredondado(c, borda * 2 * k, borda * 2 * k, cw, ch, tam * 0.15 * k); c.stroke();
          c.lineWidth = borda * k * 0.4;
          D.retArredondado(c, borda * 4 * k, borda * 4 * k, cw - borda * 4 * k, ch - borda * 4 * k, tam * 0.08 * k); c.stroke();
          c.globalCompositeOperation = 'destination-out';
          c.globalAlpha = 0.55;
          c.fillStyle = c.createPattern(D.texturaRuido(128, 9 + gi), 'repeat');
          c.fillRect(0, 0, cv.width, cv.height);
          rr.carimbo = { cv, k, angulo: rnd.filho('ang' + gi + ':' + ri).entre(-6, 6) };
        }));
      }

      return { itens, grupos, tam, lh, familia, peso, fimDigitacao, yTopo, xEsq, primeiraBase: linhas.length ? yTopo + tam : h / 2 };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const { itens, grupos, tam, familia, peso } = cena;
      const papel = !!FUNDOS_PAPEL[p.fundo];
      const corTexto = papel ? p.corTinta : p.corTexto;

      if (papel && !tela.transparente) ctx.drawImage(D.papel(w, h, p.fundo, 'regra'), 0, 0, w, h);
      else D.fundo(ctx, tela, tema.cores.fundo);

      const zoom = 1 + p.aproximacao * D.suave.seno(D.fase(t, 0, tela.duracao));
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2);

      // Progresso do destaque de cada grupo.
      const progresso = grupos.map(g => D.fase(t, g.inicio, p.duracaoDestaque));

      // ---- Rótulo ----
      if (p.rotulo) {
        const a = D.suave.saida(D.fase(t, 0, 0.5));
        const fr = Math.max(m * 0.028, tam * 0.36);
        const y = cena.primeiraBase - tam - fr * 1.6;
        ctx.save();
        ctx.globalAlpha = a * 0.75;
        ctx.fillStyle = corTexto;
        ctx.font = D.fonte(fr, tema.fontes.mono, 700);
        ctx.textBaseline = 'alphabetic';
        const esquerda = p.alinhar === 'esquerda';
        ctx.textAlign = esquerda ? 'left' : 'center';
        const x = esquerda ? cena.xEsq : w / 2;
        ctx.fillText(p.rotulo, x, y);
        const lw = ctx.measureText(p.rotulo).width;
        ctx.fillStyle = p.corDestaque;
        ctx.fillRect(esquerda ? x : x - lw / 2, y + fr * 0.45, lw * a, Math.max(2, fr * 0.1));
        ctx.restore();
      }

      // ---- Marca-texto (atrás das letras) ----
      if (p.tipo === 'marcatexto') {
        grupos.forEach((g, gi) => {
          const k = progresso[gi];
          if (k <= 0) return;
          trechos(g.rets, k).forEach(([rr, f]) => {
            const x0 = rr.x0 - tam * 0.12, x1 = rr.x1 + tam * 0.12;
            const xf = D.lerp(x0, x1, D.suave.saida(f));
            const y0 = rr.base - tam * 0.78, y1 = rr.base + tam * 0.2;
            const inc = tam * 0.12;
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.fillStyle = p.corDestaque;
            ctx.beginPath();
            ctx.moveTo(x0 + inc, y0); ctx.lineTo(xf + inc, y0 + (D.hash(1, rr.semente, 2) - 0.5) * tam * 0.06);
            ctx.lineTo(xf, y1); ctx.lineTo(x0, y1 + (D.hash(2, rr.semente, 2) - 0.5) * tam * 0.06);
            ctx.closePath(); ctx.fill();
            ctx.restore();
          });
        });
      }

      // ---- Letras ----
      ctx.font = D.fonte(tam, familia, peso);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      let ultima = null;
      for (const it of itens) {
        if (t < it.t) break;
        ultima = it;
        const batida = D.fase(t, it.t, 0.07);
        let cor = corTexto;
        if (it.grupo >= 0 && p.colorir && p.tipo !== 'marcatexto') cor = D.misturar(corTexto, p.corDestaque, D.limitar(progresso[it.grupo] * 1.5, 0, 1));
        ctx.globalAlpha = it.tinta;
        ctx.fillStyle = cor;
        ctx.fillText(it.ch, it.x, it.base + it.dy - (1 - batida) * tam * 0.06);
      }
      ctx.globalAlpha = 1;

      // ---- Correção escrita por cima da palavra riscada ----
      if (p.tipo === 'riscado' && p.correcao && grupos.length && grupos[0].rets.length) {
        const em = p.correcaoEm > 0 ? p.correcaoEm : grupos[0].inicio + p.duracaoDestaque;
        const n = Math.floor(Math.max(0, t - em) * 16);
        if (t >= em && n > 0) {
          const rr = grupos[0].rets[0];
          ctx.save();
          ctx.font = D.fonte(tam * 0.85, familia, peso);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = p.corDestaque;
          ctx.translate((rr.x0 + rr.x1) / 2, rr.base - tam * 1.05);
          ctx.rotate(-0.05);
          ctx.fillText(p.correcao.slice(0, n), 0, 0);
          ctx.restore();
        }
      }

      // ---- Cursor ----
      if (p.cursor !== 'nenhum' && t >= p.inicio * 0.5) {
        const digitando = ultima && t - ultima.t < 0.5 && t < cena.fimDigitacao;
        if (digitando || Math.floor(t * 2.2) % 2 === 0) {
          const primeiro = itens[0];
          const x = ultima ? ultima.x + ultima.largura + tam * 0.04 : (primeiro ? primeiro.x : w / 2);
          const base = ultima ? ultima.base : (primeiro ? primeiro.base : h / 2);
          ctx.fillStyle = p.corDestaque;
          if (p.cursor === 'bloco') {
            ctx.globalAlpha = 0.75;
            ctx.fillRect(x, base - tam * 0.78, tam * 0.55, tam * 0.98);
            ctx.globalAlpha = 1;
          } else ctx.fillRect(x, base - tam * 0.82, Math.max(2, tam * 0.07), tam * 1.02);
        }
      }

      // ---- Destaques à frente ----
      const esp = tam * 0.075 * p.espessura;
      grupos.forEach((g, gi) => {
        const k = progresso[gi];
        if (k <= 0 || p.tipo === 'marcatexto') return;
        if (p.tipo === 'carimbo') {
          g.rets.forEach(rr => {
            const c = rr.carimbo;
            if (!c) return;
            const e = D.suave.entrada(k);
            ctx.save();
            ctx.translate((rr.x0 + rr.x1) / 2, rr.base - tam * 0.3);
            ctx.rotate(c.angulo * Math.PI / 180);
            const s = D.lerp(1.7, 1, e) / c.k;
            ctx.scale(s, s);
            ctx.globalAlpha = 0.92 * D.limitar(k * 1.6, 0, 1);
            ctx.drawImage(c.cv, -c.cv.width / 2, -c.cv.height / 2);
            ctx.restore();
          });
          return;
        }
        ctx.save();
        ctx.strokeStyle = p.corDestaque;
        ctx.lineWidth = esp;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        trechos(g.rets, k).forEach(([rr, f]) => {
          const sem = rr.semente;
          if (p.tipo === 'sublinhado') {
            const y = rr.base + tam * 0.2;
            const pontos = [];
            const x0 = rr.x0 - tam * 0.15, x1 = rr.x1 + tam * 0.25;
            for (let i = 0; i <= 24; i++) {
              const u = i / 24;
              pontos.push([D.lerp(x0, x1, u), y + (D.ruido2(u * 3, 0, sem) - 0.5) * tam * 0.1 + u * tam * 0.04]);
            }
            D.tracoParcial(ctx, pontos, D.suave.saida(D.limitar(f / 0.65, 0, 1)));
            // Segundo traço, mais curto, como quem reforça.
            if (f > 0.55) {
              const pontos2 = [];
              for (let i = 0; i <= 24; i++) {
                const u = i / 24;
                pontos2.push([D.lerp(x0 + tam * 0.2, x1 - tam * 0.1, u), y + tam * 0.14 + (D.ruido2(u * 3, 5, sem) - 0.5) * tam * 0.1 - u * tam * 0.03]);
              }
              ctx.lineWidth = esp * 0.8;
              D.tracoParcial(ctx, pontos2, D.suave.saida((f - 0.55) / 0.45));
              ctx.lineWidth = esp;
            }
          } else if (p.tipo === 'riscado') {
            const x0 = rr.x0 - tam * 0.15, x1 = rr.x1 + tam * 0.15;
            [[0.34, 0.05, 1], [0.24, -0.08, 0.7]].forEach(([alt, inc, grosso], n) => {
              const pontos = [];
              for (let i = 0; i <= 24; i++) {
                const u = i / 24;
                pontos.push([D.lerp(x0, x1, u), rr.base - tam * alt + (D.ruido2(u * 3, n * 5, sem) - 0.5) * tam * 0.1 + (u - 0.5) * tam * inc]);
              }
              ctx.lineWidth = esp * 1.4 * grosso;
              D.tracoParcial(ctx, pontos, D.suave.saida(D.limitar((f - n * 0.35) / 0.65, 0, 1)));
            });
          } else {
            // Círculo à mão: pouco mais de uma volta, com raio irregular.
            const cx = (rr.x0 + rr.x1) / 2, cy = rr.base - tam * 0.32;
            const rx = (rr.x1 - rr.x0) / 2 + tam * 0.3, ry = tam * 0.74;
            const a0 = -2.4 + D.hash(3, sem, 1) * 0.6;
            const pontos = [];
            for (let i = 0; i <= 80; i++) {
              const u = i / 80;
              const a = a0 + u * D.TAU * 1.12;
              const k2 = 1 + (D.ruido2(u * 4, 1, sem) - 0.5) * 0.12 + u * 0.06;
              pontos.push([cx + Math.cos(a) * rx * k2, cy + Math.sin(a) * ry * k2]);
            }
            D.tracoParcial(ctx, pontos, D.suave.entradaSaida(f));
          }
        });
        ctx.restore();
      });
      ctx.restore();

      if (!tela.transparente) D.grao(ctx, tela, p.grao, t);
    },
  });

  // Divide o progresso k (0..1) de um grupo entre os seus retângulos, em sequência.
  function trechos(rets, k) {
    const total = rets.reduce((a, r) => a + (r.x1 - r.x0), 0) || 1;
    let resta = k * total;
    const lista = [];
    for (const r of rets) {
      const l = r.x1 - r.x0;
      if (resta <= 0) break;
      lista.push([r, Math.min(1, resta / l)]);
      resta -= l;
    }
    return lista;
  }
})();
