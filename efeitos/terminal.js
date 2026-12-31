// Terminal: tela de fósforo (verde, âmbar ou branca) onde o texto é digitado linha a linha.
// O primeiro caractere de cada linha diz o tipo: comando, saída, barra de progresso ou alerta.
(function () {
  'use strict';

  const FOSFORO = { verde: '#4dff7c', ambar: '#ffb238', branco: '#e4ecff' };

  Estudio.registrar({
    id: 'terminal',
    nome: 'Terminal',
    descricao: 'Tela de computador antiga; comandos e respostas digitados, barra de progresso e alerta.',
    duracao: 10,

    controles: [
      { secao: 'Texto' },
      { id: 'cabecalho', tipo: 'texto', rotulo: 'Cabeçalho (opcional)', padrao: 'TERMINAL 07 · ARQUIVO CENTRAL' },
      {
        id: 'texto', tipo: 'textoLongo', rotulo: 'Linhas', linhas: 9,
        padrao: '> abrir registro 0347\nVERIFICANDO CREDENCIAIS...\n% DESCRIPTOGRAFANDO\nACESSO CONCEDIDO.\n\n# REGISTRO 0347 · NÍVEL 4\n# 03:14 CONTATO PERDIDO COM A EQUIPE B\n! ALERTA: ANOMALIA ATIVA NO SETOR 7',
        ajuda: 'Começo da linha: "> " comando digitado devagar · "# " aparece de uma vez · "% " barra de progresso · "! " alerta piscando em vermelho · sem marca: resposta digitada rápido · linha vazia: pausa. "@1.4 " antes da linha: começa nesse segundo (o efeito.py aceita @palavra da fala).',
      },

      { secao: 'Digitação' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.5, min: 0, max: 10, passo: 0.1, unidade: 's' },
      { id: 'velocidade', tipo: 'numero', rotulo: 'Velocidade das respostas', padrao: 40, min: 5, max: 150, passo: 1, unidade: 'letras/s' },
      { id: 'velComando', tipo: 'numero', rotulo: 'Velocidade dos comandos', padrao: 13, min: 3, max: 60, passo: 1, unidade: 'letras/s' },
      { id: 'tempoBarra', tipo: 'numero', rotulo: 'Duração da barra', padrao: 1.4, min: 0.3, max: 6, passo: 0.1, unidade: 's' },
      { id: 'prompt', tipo: 'texto', rotulo: 'Prompt dos comandos', padrao: '>' },
      { id: 'ajustar', tipo: 'booleano', rotulo: 'Acelerar se não couber na duração', padrao: true },

      { secao: 'Tela' },
      { id: 'fosforo', tipo: 'opcoes', rotulo: 'Cor do fósforo', padrao: 'verde',
        opcoes: { verde: 'Verde', ambar: 'Âmbar', branco: 'Branco', tema: 'Destaque do tema' } },
      { id: 'corAlerta', tipo: 'cor', rotulo: 'Cor do alerta', padrao: 'tema:alerta' },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho do texto', padrao: 1, min: 0.6, max: 1.8, passo: 0.05, unidade: '×' },
      { id: 'posicao', tipo: 'opcoes', rotulo: 'Texto começa', padrao: 'topo', opcoes: { topo: 'No alto', meio: 'No meio da tela' } },
      { id: 'brilho', tipo: 'numero', rotulo: 'Brilho do fósforo', padrao: 0.6, min: 0, max: 1, passo: 0.05 },
      { id: 'varredura', tipo: 'numero', rotulo: 'Linhas de varredura', padrao: 0.5, min: 0, max: 1, passo: 0.05 },
      { id: 'tremor', tipo: 'numero', rotulo: 'Tremulação', padrao: 0.3, min: 0, max: 1, passo: 0.05 },
      { id: 'curvatura', tipo: 'numero', rotulo: 'Bordas escuras (tubo)', padrao: 0.7, min: 0, max: 1, passo: 0.05 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.25, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const f = m * 0.05 * p.tamanho;
      const alturaLinha = f * 1.5;
      const margem = w * 0.07;
      const larguraMax = w - margem * 2;
      const med = D.criarCanvas(4, 4).getContext('2d');
      med.font = D.fonte(f, tema.fontes.mono, 400);
      const largChar = med.measureText('M').width;

      // ---- Itens: tipo, texto, linhas quebradas e duração ----
      const itens = [];
      String(p.texto || '').split('\n').forEach(bruta => {
        let l = bruta.replace(/\s+$/, '');
        const hora = /^@([\d.]+)\s+/.exec(l);              // "@1.4 " no comeco: a linha comeca nesse segundo
        if (hora) l = l.slice(hora[0].length);
        let tipo = 'saida', txt = l;
        if (!l.trim()) tipo = 'pausa';
        else if (l[0] === '>') { tipo = 'comando'; txt = (p.prompt ? p.prompt + ' ' : '') + l.slice(1).trim(); }
        else if (l[0] === '#') { tipo = 'instante'; txt = l.slice(1).trim(); }
        else if (l[0] === '%') { tipo = 'barra'; txt = l.slice(1).trim(); }
        else if (l[0] === '!') { tipo = 'alerta'; txt = l.slice(1).trim(); }
        const partes = tipo === 'pausa' ? [''] : quebrar(txt, Math.max(8, Math.floor(larguraMax / largChar)));
        const fixo = tipo === 'comando' ? (p.prompt ? p.prompt.length + 1 : 0) : 0;   // o prompt aparece de uma vez
        let dur;
        const letras = txt.length - fixo;
        if (tipo === 'pausa') dur = 0.5;
        else if (tipo === 'comando') dur = letras / p.velComando + 0.45;           // + tecla Enter
        else if (tipo === 'saida') dur = letras / p.velocidade + 0.15;
        else if (tipo === 'barra') dur = p.tempoBarra + 0.25;
        else dur = 0.3;
        itens.push({ tipo, txt, partes, fixo, dur, letras, hora: hora ? Number(hora[1]) : null });
      });

      // Pausa antes de cada comando (alguém pensando) e encaixe na duração.
      itens.forEach((it, i) => { if (it.tipo === 'comando' && i > 0) it.dur += 0.35; });
      const total = itens.reduce((s, it) => s + it.dur, 0);
      const disponivel = Math.max(0.5, tela.duracao * 0.9 - p.inicio);
      const fator = p.ajustar && !itens.some(it => it.hora !== null) && total > disponivel ? disponivel / total : 1;
      let t = p.inicio;
      itens.forEach(it => { it.dur *= fator; if (it.hora !== null) t = it.hora; it.t0 = t; t += it.dur; });

      const topo = h * (p.cabecalho ? 0.13 : 0.08);
      const base = h * 0.9;
      return { itens, f, alturaLinha, margem, largChar, topo, base, fator };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const cor = p.fosforo === 'tema' ? tema.cores.destaque : FOSFORO[p.fosforo] || FOSFORO.verde;
      const quadro = Math.floor(t * tela.fps);

      // ---- Fundo do tubo ----
      D.fundo(ctx, tela, D.misturar('#050605', cor, 0.05));

      const { itens, f, alturaLinha, margem, topo, base, fator } = cena;
      const fonte = D.fonte(f, tema.fontes.mono, 400);
      const fonteNegrito = D.fonte(f, tema.fontes.mono, 700);

      // ---- Monta as linhas visíveis neste instante ----
      const linhas = [];      // { texto, tipo, cursor }
      let cursor = null;
      let alertaDesde = -1;
      for (const it of itens) {
        if (t < it.t0) break;
        const k = it.dur > 0 ? D.limitar((t - it.t0) / it.dur, 0, 1) : 1;
        if (it.tipo === 'pausa') { linhas.push({ texto: '', tipo: 'pausa' }); continue; }
        let n;
        if (it.tipo === 'comando') {
          // Ritmo humano: velocidade com pequenas variações; o Enter vem no fim.
          const tDig = (t - it.t0) / Math.max(0.001, it.dur - 0.45 * fator);
          n = it.fixo + Math.floor(D.limitar(tDig, 0, 1) * it.letras + 0.0001);
          if (tDig < 1) n = it.fixo + Math.min(it.letras, Math.floor(it.letras * tDig + (D.hash(Math.floor(tDig * it.letras), 3, 7) - 0.5) * 0.8));
          n = D.limitar(n, it.fixo, it.txt.length);
        } else if (it.tipo === 'saida') {
          n = Math.floor(D.limitar((t - it.t0) / Math.max(0.001, it.dur - 0.15 * fator), 0, 1) * it.txt.length);
        } else n = it.txt.length;
        if (it.tipo === 'alerta') alertaDesde = it.t0;

        // Distribui as n letras pelas partes quebradas.
        let resta = n;
        it.partes.forEach((parte, i) => {
          const vis = Math.max(0, Math.min(parte.length, resta));
          resta -= parte.length;
          if (vis <= 0 && i > 0) return;
          linhas.push({ texto: parte.slice(0, vis), tipo: it.tipo, completo: vis >= parte.length });
        });
        if (it.tipo === 'barra') linhas.push({ texto: '', tipo: 'barraLinha', k: D.limitar((t - it.t0) / Math.max(0.001, it.dur - 0.25 * fator), 0, 1), semente: it.txt.length });
        if (k < 1 && (it.tipo === 'saida' || it.tipo === 'comando')) cursor = linhas.length - 1;
      }

      // ---- Rolagem: se passar do fim da tela, sobe ----
      const maxLinhas = Math.max(1, Math.floor((base - topo) / alturaLinha));
      let yIni = p.posicao === 'meio' ? h * 0.42 : topo + f;
      const ocupadas = linhas.length;
      if (p.posicao === 'meio') {
        const lim = Math.floor((base - yIni) / alturaLinha);
        if (ocupadas > lim) yIni -= (ocupadas - lim) * alturaLinha;
        yIni = Math.max(yIni, topo + f - Math.max(0, ocupadas - maxLinhas) * alturaLinha);
      } else if (ocupadas > maxLinhas) yIni -= (ocupadas - maxLinhas) * alturaLinha;

      // ---- Tremulação geral ----
      const tremor = 1 - p.tremor * 0.12 * D.hash(quadro, 11, 2);

      // ---- Desenho do texto com brilho ----
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topo - f * 0.2, w, base - topo + f);
      ctx.clip();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const piscaAlerta = Math.floor(t * 2.5) % 2 === 0;
      linhas.forEach((l, i) => {
        const y = yIni + i * alturaLinha;
        if (y < topo - alturaLinha || y > base + alturaLinha) return;
        const alerta = l.tipo === 'alerta';
        const c = alerta ? p.corAlerta : cor;
        ctx.globalAlpha = tremor;
        ctx.shadowColor = c;
        ctx.shadowBlur = f * 0.6 * p.brilho;
        if (l.tipo === 'barraLinha') {
          barra(ctx, D, margem, y, w - margem * 2, f, l.k, l.semente, c, fonte);
          return;
        }
        if (alerta) {
          // Alerta: fundo vermelho piscando com texto escuro.
          ctx.font = fonteNegrito;
          const lw = ctx.measureText(l.texto).width;
          if (piscaAlerta) {
            ctx.fillStyle = c;
            ctx.fillRect(margem - f * 0.2, y - f * 0.95, lw + f * 0.4, f * 1.3);
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#100404';
          } else ctx.fillStyle = c;
          ctx.fillText(l.texto, margem, y);
          return;
        }
        ctx.font = l.tipo === 'comando' ? fonteNegrito : fonte;
        ctx.fillStyle = l.tipo === 'comando' ? D.misturar(cor, '#ffffff', 0.35) : cor;
        ctx.fillText(l.texto, margem, y);
        if (i === cursor || (cursor === null && i === linhas.length - 1 && l.tipo !== 'pausa')) {
          // Cursor em bloco: fixo enquanto digita, piscando quando para.
          const parado = cursor === null;
          if (!parado || Math.floor(t * 2) % 2 === 0) {
            const x = margem + ctx.measureText(l.texto).width + (parado ? f * 0.3 : 0);
            ctx.fillStyle = cor;
            ctx.fillRect(x, y - f * 0.8, f * 0.55, f * 0.95);
          }
        }
      });
      // Sem linhas ainda: cursor piscando no começo.
      if (!linhas.length && Math.floor(t * 2) % 2 === 0) {
        ctx.fillStyle = cor;
        ctx.shadowColor = cor;
        ctx.shadowBlur = f * 0.6 * p.brilho;
        ctx.fillRect(margem, yIni - f * 0.8, f * 0.55, f * 0.95);
      }
      ctx.restore();

      // ---- Cabeçalho (barra invertida) ----
      if (p.cabecalho) {
        const hb = f * 1.5, yb = h * 0.06;
        ctx.save();
        ctx.globalAlpha = tremor;
        ctx.fillStyle = cor;
        ctx.shadowColor = cor;
        ctx.shadowBlur = f * 0.5 * p.brilho;
        ctx.fillRect(margem - f * 0.3, yb, w - margem * 2 + f * 0.6, hb);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#071008';
        ctx.font = fonteNegrito;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(p.cabecalho, margem, yb + hb / 2, w - margem * 2 - f * 2);
        ctx.restore();
      }

      // ---- Clarão vermelho quando o alerta entra ----
      if (alertaDesde >= 0 && !tela.transparente) {
        const k = D.fase(t, alertaDesde, 0.5);
        if (k < 1) {
          ctx.fillStyle = D.rgba(p.corAlerta, 0.22 * (1 - k));
          ctx.fillRect(0, 0, w, h);
        }
      }

      if (!tela.transparente) {
        // Faixa clara que desce devagar, como no tubo.
        const yf = ((t * 0.18) % 1.3 - 0.15) * h;
        const g = ctx.createLinearGradient(0, yf - h * 0.08, 0, yf + h * 0.08);
        g.addColorStop(0, D.rgba(cor, 0));
        g.addColorStop(0.5, D.rgba(cor, 0.035 * (0.5 + p.brilho)));
        g.addColorStop(1, D.rgba(cor, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, yf - h * 0.08, w, h * 0.16);
        varredura(ctx, D, w, h, p.varredura);
        D.vinheta(ctx, tela, p.curvatura, '#000000');
        D.grao(ctx, tela, p.grao, t);
      }
    },
  });

  // Quebra o texto em pedaços de até "max" caracteres, preferindo os espaços.
  function quebrar(txt, max) {
    const partes = [];
    let resto = txt;
    while (resto.length > max) {
      let corte = resto.lastIndexOf(' ', max);
      if (corte <= 0) corte = max;
      partes.push(resto.slice(0, corte));
      resto = resto.slice(corte).replace(/^ /, '');
    }
    partes.push(resto);
    return partes;
  }

  // Barra de progresso em blocos, com avanço em saltos e a porcentagem.
  function barra(ctx, D, x, y, larg, f, k, semente, cor, fonte) {
    // Saltos: o progresso avança em degraus irregulares.
    const degraus = 9;
    const i = Math.floor(k * degraus);
    const v = k >= 1 ? 1 : D.limitar((i + D.hash(i, semente, 5) * 0.6) / degraus, 0, 1);
    const pct = Math.round(v * 100) + '%';
    ctx.font = fonte;
    const lp = ctx.measureText('100%').width + f * 0.6;
    const lb = larg - lp;
    const blocos = Math.max(8, Math.floor(lb / (f * 0.62)));
    const cheios = Math.round(v * blocos);
    const bw = lb / blocos;
    ctx.fillStyle = cor;
    ctx.globalAlpha *= 1;
    ctx.fillRect(x, y - f * 0.85, lb, Math.max(1.5, f * 0.06));
    ctx.fillRect(x, y + f * 0.15, lb, Math.max(1.5, f * 0.06));
    for (let b = 0; b < cheios; b++) ctx.fillRect(x + b * bw + bw * 0.12, y - f * 0.68, bw * 0.76, f * 0.72);
    ctx.textAlign = 'right';
    ctx.fillText(pct, x + larg, y);
    ctx.textAlign = 'left';
  }

  // Linhas de varredura horizontais (padrão gerado uma vez).
  function varredura(ctx, D, w, h, intensidade) {
    if (intensidade <= 0) return;
    const W = Math.round(w), H = Math.round(h);
    const c = D.emCache(['terminal-varredura', W, H].join(':'), () => {
      const cv = D.criarCanvas(W, H);
      const g = cv.getContext('2d');
      g.fillStyle = '#000000';
      for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);
      return cv;
    });
    ctx.save();
    ctx.globalAlpha = 0.35 * intensidade;
    ctx.drawImage(c, 0, 0, w, h);
    ctx.restore();
  }
})();
