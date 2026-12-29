// Comparação de escala: objetos lado a lado sobre o chão; cada um cresce com sua medida
// e a câmera se afasta para caber o próximo. Uma régua na lateral acompanha o zoom.
(function () {
  'use strict';

  // Silhuetas em coordenadas de unidade: base no centro (0, 0), altura 1 para cima (y negativo).
  // "a" = largura / altura.
  const SILHUETAS = {
    pessoa: { nome: 'Pessoa', a: 0.3 },
    entidade: { nome: 'Entidade (alta e magra)', a: 0.32 },
    arvore: { nome: 'Árvore', a: 0.7 },
    casa: { nome: 'Casa', a: 1.15 },
    predio: { nome: 'Prédio', a: 0.42 },
    torre: { nome: 'Torre', a: 0.22 },
    onibus: { nome: 'Ônibus', a: 3.7 },
    arca: { nome: 'Barco / arca', a: 6 },
    bloco: { nome: 'Bloco simples', a: 1 },
  };
  const OPCOES = {};
  Object.keys(SILHUETAS).forEach(k => { OPCOES[k] = SILHUETAS[k].nome; });

  Estudio.registrar({
    id: 'escala',
    nome: 'Comparação de escala',
    descricao: 'Objetos lado a lado; cada um cresce com sua medida e a câmera se afasta. Régua na lateral.',
    duracao: 10,

    controles: [
      { secao: 'Objetos' },
      {
        id: 'objetos', tipo: 'lista', rotulo: 'Objetos (entram nesta ordem; do menor para o maior fica melhor)', max: 6,
        itens: [
          { id: 'nome', tipo: 'texto', rotulo: 'Nome', padrao: 'Objeto' },
          { id: 'forma', tipo: 'opcoes', rotulo: 'Silhueta', padrao: 'bloco', opcoes: OPCOES },
          { id: 'medida', tipo: 'numero', rotulo: 'Medida', padrao: 10, min: 0.01, max: 100000, passo: 0.01 },
          { id: 'sentido', tipo: 'opcoes', rotulo: 'A medida é', padrao: 'altura', opcoes: { altura: 'Altura', comprimento: 'Comprimento' } },
          { id: 'destaque', tipo: 'booleano', rotulo: 'Cor de destaque', padrao: false },
          { id: 'imagem', tipo: 'imagem', rotulo: 'Imagem no lugar da silhueta (PNG transparente)', padrao: null },
        ],
        padrao: [
          { nome: 'Pessoa', forma: 'pessoa', medida: 1.75, sentido: 'altura', destaque: false, imagem: null },
          { nome: 'Árvore', forma: 'arvore', medida: 12, sentido: 'altura', destaque: false, imagem: null },
          { nome: 'Prédio', forma: 'predio', medida: 30, sentido: 'altura', destaque: false, imagem: null },
          { nome: 'Entidade', forma: 'entidade', medida: 60, sentido: 'altura', destaque: true, imagem: null },
        ],
        ajuda: 'A imagem não vai no link compartilhado.',
      },
      { id: 'unidade', tipo: 'texto', rotulo: 'Unidade', padrao: 'm', ajuda: 'Vale para todas as medidas e para a régua. Ex.: m, côvados, pés.' },

      { secao: 'Animação' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.4, min: 0, max: 10, passo: 0.1, unidade: 's' },
      { id: 'regua', tipo: 'booleano', rotulo: 'Régua na lateral', padrao: true },
      { id: 'cotas', tipo: 'booleano', rotulo: 'Cota com a medida de cada objeto', padrao: true },
      { id: 'nomes', tipo: 'booleano', rotulo: 'Nome embaixo de cada objeto', padrao: true },
      { id: 'titulo', tipo: 'texto', rotulo: 'Título (opcional)', padrao: '' },

      { secao: 'Cores' },
      { id: 'corObjeto', tipo: 'cor', rotulo: 'Objetos', padrao: 'tema:secundaria' },
      { id: 'corDestaque', tipo: 'cor', rotulo: 'Objeto em destaque', padrao: 'tema:destaque' },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Textos e régua', padrao: 'tema:texto' },
      { id: 'corChao', tipo: 'cor', rotulo: 'Chão', padrao: 'tema:textoSuave' },
      { id: 'luz', tipo: 'numero', rotulo: 'Bordas escuras', padrao: 0.35, min: 0, max: 1, passo: 0.05 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, tela }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const objs = (p.objetos || []).filter(o => o && Number(o.medida) > 0).map(o => {
        const img = o.imagem && o.imagem.width ? o.imagem : null;
        const a = img ? img.width / img.height : (SILHUETAS[o.forma] || SILHUETAS.bloco).a;
        const med = Number(o.medida);
        const alt = o.sentido === 'comprimento' ? med / a : med;
        return { nome: String(o.nome || ''), forma: SILHUETAS[o.forma] ? o.forma : 'bloco', img, a, med, sentido: o.sentido, alt, larg: alt * a, destaque: !!o.destaque };
      });
      const n = objs.length;
      if (!n) return { n: 0 };

      // Lado a lado, com um vão proporcional aos vizinhos.
      let x = 0;
      objs.forEach((o, i) => {
        if (i > 0) {
          const ant = objs[i - 1];
          x += ant.larg / 2 + 0.3 * Math.min(ant.larg, o.larg) + 0.15 * Math.min(ant.alt, o.alt) + o.larg / 2;
        }
        o.x = x;
      });

      // Enquadramento de cada etapa: do primeiro até o objeto k.
      const chao = h * 0.74;
      const quadros = objs.map((o, k) => {
        let esq = Infinity, dir = -Infinity, topo = 0;
        for (let i = 0; i <= k; i++) {
          esq = Math.min(esq, objs[i].x - objs[i].larg / 2);
          dir = Math.max(dir, objs[i].x + objs[i].larg / 2);
          topo = Math.max(topo, objs[i].alt);
        }
        const S = Math.min((w * 0.7 - (p.cotas ? m * 0.16 : 0)) / (dir - esq), (chao - h * 0.24) / topo);
        return { S, fx: (esq + dir) / 2 };
      });
      return { n, objs, quadros, chao };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      D.fundo(ctx, tela, tema.cores.fundo);
      if (!cena || !cena.n) {
        ctx.fillStyle = p.corTexto;
        ctx.font = D.fonte(m * 0.04, tema.fontes.texto);
        ctx.textAlign = 'center';
        ctx.fillText('Adicione objetos no painel.', w / 2, h / 2);
        return;
      }
      const { n, objs, quadros, chao } = cena;

      // ---- Cronograma ----
      const t0 = p.inicio;
      const seg = n > 1 ? Math.max(0.6, (tela.duracao * 0.92 - t0 - 1.2) / (n - 1)) : 0;
      const zoomDur = Math.min(seg * 0.55, 1.4);
      const passo = k => (k === 0 ? t0 : t0 + 0.9 + (k - 1) * seg);           // começo da etapa k
      const cresce = k => (k === 0 ? t0 : passo(k) + zoomDur * 0.6);           // objeto k começa a crescer
      const CRESCER = 0.8;

      // ---- Câmera: escala (px por unidade) e centro, interpolados em log ----
      let S = quadros[0].S, fx = quadros[0].fx;
      for (let k = 1; k < n; k++) {
        const e = D.suave.entradaSaida(D.fase(t, passo(k), zoomDur));
        if (e <= 0) break;
        S = Math.exp(D.lerp(Math.log(S), Math.log(quadros[k].S), e));
        fx = D.lerp(fx, quadros[k].fx, e);
      }
      // Centro deslocado: espaço para a régua à esquerda e para a cota à direita.
      const X = x => w * (p.regua ? 0.54 : 0.5) - (p.cotas ? m * 0.08 : 0) + (x - fx) * S;
      const Y = y => chao - y * S;

      // ---- Chão ----
      ctx.save();
      ctx.strokeStyle = p.corChao;
      ctx.lineWidth = Math.max(2, m * 0.004);
      ctx.beginPath(); ctx.moveTo(0, chao); ctx.lineTo(w, chao); ctx.stroke();
      ctx.fillStyle = D.rgba(p.corChao, 0.08);
      ctx.fillRect(0, chao, w, h - chao);
      ctx.restore();

      // ---- Régua ----
      if (p.regua) regua(ctx, D, tema, p, S, chao, w, h, m, D.fase(t, 0, 0.5));

      // ---- Objetos ----
      objs.forEach((o, k) => {
        const g = D.fase(t, cresce(k), CRESCER);
        if (g <= 0) return;
        const kAlt = D.suave.saidaVolta(g);
        const cor = o.destaque ? p.corDestaque : p.corObjeto;
        const hp = o.alt * S, cx = X(o.x);
        ctx.save();
        ctx.translate(cx, chao);
        ctx.scale(1, Math.max(0.001, kAlt));
        if (o.img) ctx.drawImage(o.img, -hp * o.a / 2, -hp, hp * o.a, hp);
        else silhueta(ctx, D, o.forma, hp, cor, tema);
        ctx.restore();

        // Textos desaparecem quando o objeto fica pequeno demais na tela.
        const visivel = D.limitar((Math.max(hp, hp * o.a) - m * 0.05) / (m * 0.06), 0, 1);
        const aTexto = D.fase(t, cresce(k) + CRESCER * 0.6, 0.4) * visivel;
        if (aTexto <= 0) return;
        const f = m * 0.036;
        // A cota fica só no objeto mais recente (a régua mostra os outros); some quando o próximo cresce.
        const aCota = k === n - 1 ? 1 : 1 - D.fase(t, cresce(k + 1), 0.4);
        // O nome some quando não cabe entre os vizinhos que já estão na tela.
        let vaga = Infinity;
        [k - 1, k + 1].forEach(j => { if (j >= 0 && j < n && t >= cresce(j)) vaga = Math.min(vaga, Math.abs(X(objs[j].x) - cx)); });
        ctx.font = D.fonte(f, tema.fontes.titulo, 600);
        const aNome = vaga === Infinity ? 1 : D.limitar((vaga - ctx.measureText(o.nome.toUpperCase()).width - m * 0.03) / (m * 0.03), 0, 1);
        ctx.save();
        ctx.globalAlpha = aTexto * aCota;
        if (p.cotas && aCota > 0) cota(ctx, D, tema, p, o, cx, hp, chao, f, m, D.fase(t, cresce(k) + CRESCER * 0.5, 0.6), cor);
        ctx.globalAlpha = aTexto * aNome;
        if (p.nomes && o.nome && aNome > 0) {
          ctx.fillStyle = p.corTexto;
          ctx.font = D.fonte(f, tema.fontes.titulo, 600);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(o.nome.toUpperCase(), cx, chao + m * 0.025, Math.max(m * 0.2, hp * o.a * 1.2));
        }
        ctx.restore();
      });

      // ---- Título ----
      if (p.titulo) {
        const a = D.suave.saida(D.fase(t, 0, 0.6));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.corTexto;
        ctx.font = D.fonte(m * 0.075, tema.fontes.titulo, 600);
        ctx.textAlign = 'center';
        ctx.fillText(p.titulo, w / 2, h * 0.1 + (1 - a) * 20, w * 0.9);
        ctx.restore();
      }

      if (!tela.transparente) {
        D.vinheta(ctx, tela, p.luz, '#000000');
        D.grao(ctx, tela, p.grao, t);
      }
    },
  });

  // ---------- Números ----------

  function formatar(v) {
    return v.toLocaleString('pt-BR', { maximumFractionDigits: v < 10 ? 2 : v < 100 ? 1 : 0 });
  }

  // Passo "redondo" (1, 2 ou 5 × 10^k) para que as marcas da régua fiquem a ~alvo px de distância.
  function passoRedondo(S, alvo) {
    const bruto = alvo / S;
    const pot = Math.pow(10, Math.floor(Math.log10(bruto)));
    for (const k of [1, 2, 5, 10]) if (k * pot >= bruto) return k * pot;
    return 10 * pot;
  }

  // ---------- Régua lateral ----------

  function regua(ctx, D, tema, p, S, chao, w, h, m, a) {
    const x = w * 0.06, topo = h * 0.16;
    const passo = passoRedondo(S, m * 0.12);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = D.rgba(p.corTexto, 0.75);
    ctx.fillStyle = D.rgba(p.corTexto, 0.85);
    ctx.lineWidth = Math.max(1.5, m * 0.003);
    ctx.beginPath(); ctx.moveTo(x, chao); ctx.lineTo(x, topo); ctx.stroke();
    ctx.font = D.fonte(m * 0.026, tema.fontes.mono, 400);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    // Marcas menores (quintos do passo) e maiores com o valor.
    const menor = passo / 5;
    for (let i = 1; chao - i * menor * S >= topo; i++) {
      const y = chao - i * menor * S;
      const grande = i % 5 === 0;
      ctx.globalAlpha = a * (grande ? 1 : 0.5);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + m * (grande ? 0.025 : 0.012), y); ctx.stroke();
      if (grande) ctx.fillText(formatar(i * menor) + ' ' + p.unidade, x + m * 0.032, y);
    }
    ctx.restore();
  }

  // ---------- Cota de um objeto ----------

  function cota(ctx, D, tema, p, o, cx, hp, chao, f, m, k, cor) {
    const texto = formatar(o.med) + ' ' + p.unidade;
    const traco = Math.max(1.5, m * 0.0028);
    const ponta = m * 0.012;
    ctx.save();
    ctx.strokeStyle = p.corTexto;
    ctx.fillStyle = p.corTexto;
    ctx.lineWidth = traco;
    ctx.font = D.fonte(f, tema.fontes.mono, 700);
    const e = D.suave.entradaSaida(k);
    if (o.sentido === 'comprimento') {
      // Horizontal, acima do objeto.
      const wp = hp * o.a, y = chao - hp - m * 0.03;
      const x1 = cx - wp / 2, x2 = cx - wp / 2 + wp * e;
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x1, y - ponta); ctx.lineTo(x1, y + ponta); ctx.stroke();
      if (e >= 1) { ctx.beginPath(); ctx.moveTo(x2, y - ponta); ctx.lineTo(x2, y + ponta); ctx.stroke(); }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.globalAlpha *= D.fase(k, 0.6, 0.4);
      ctx.fillText(texto, cx, y - ponta * 1.2);
    } else {
      // Vertical, à direita do objeto.
      const x = cx + hp * o.a / 2 + m * 0.03;
      const y2 = chao - hp * e;
      ctx.beginPath(); ctx.moveTo(x, chao); ctx.lineTo(x, y2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - ponta, chao); ctx.lineTo(x + ponta, chao); ctx.stroke();
      if (e >= 1) { ctx.beginPath(); ctx.moveTo(x - ponta, y2); ctx.lineTo(x + ponta, y2); ctx.stroke(); }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha *= D.fase(k, 0.6, 0.4);
      ctx.fillText(texto, x + ponta * 1.4, chao - hp / 2);
    }
    ctx.restore();
  }

  // ---------- Silhuetas ----------

  // Desenha a silhueta com altura hp px, base no ponto (0, 0).
  function silhueta(ctx, D, forma, hp, cor, tema) {
    ctx.save();
    ctx.scale(hp, hp);
    ctx.fillStyle = cor;
    const escuro = D.misturar(cor, tema.cores.fundo, 0.55);
    const ret = (x, y, w, h) => ctx.fillRect(x, y, w, h);
    const circ = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, D.TAU); ctx.fill(); };
    const ret2 = (x, y, w, h, r) => { D.retArredondado(ctx, x, y, w, h, r); ctx.fill(); };
    switch (forma) {
      case 'pessoa':
        circ(0, -0.92, 0.07);
        ret2(-0.11, -0.83, 0.22, 0.4, 0.05);            // tronco
        ret2(-0.15, -0.81, 0.05, 0.36, 0.025);          // braços
        ret2(0.10, -0.81, 0.05, 0.36, 0.025);
        ret2(-0.1, -0.47, 0.09, 0.47, 0.03);            // pernas
        ret2(0.01, -0.47, 0.09, 0.47, 0.03);
        break;
      case 'entidade':
        ctx.beginPath(); ctx.ellipse(0, -0.93, 0.045, 0.07, 0, 0, D.TAU); ctx.fill();
        ret2(-0.06, -0.86, 0.12, 0.36, 0.03);
        ret2(-0.11, -0.84, 0.035, 0.6, 0.017);          // braços longos
        ret2(0.075, -0.84, 0.035, 0.6, 0.017);
        ret2(-0.055, -0.52, 0.04, 0.52, 0.02);
        ret2(0.015, -0.52, 0.04, 0.52, 0.02);
        break;
      case 'arvore':
        ret(-0.05, -0.45, 0.1, 0.45);
        circ(0, -0.66, 0.26); circ(-0.17, -0.52, 0.17); circ(0.17, -0.52, 0.17); circ(0, -0.82, 0.17);
        break;
      case 'casa': {
        ret(-0.5, -0.6, 1, 0.6);
        ctx.beginPath(); ctx.moveTo(-0.575, -0.58); ctx.lineTo(0, -1); ctx.lineTo(0.575, -0.58); ctx.closePath(); ctx.fill();
        ctx.fillStyle = escuro;
        ret(-0.08, -0.32, 0.16, 0.32);
        ret(-0.38, -0.45, 0.16, 0.14); ret(0.22, -0.45, 0.16, 0.14);
        break;
      }
      case 'predio': {
        ret(-0.21, -1, 0.42, 1);
        ctx.fillStyle = escuro;
        for (let r = 0; r < 12; r++) for (let c = 0; c < 4; c++) ret(-0.17 + c * 0.09, -0.95 + r * 0.077, 0.055, 0.045);
        break;
      }
      case 'torre': {
        ctx.beginPath();
        ctx.moveTo(-0.11, 0); ctx.lineTo(-0.025, -0.85); ctx.lineTo(0.025, -0.85); ctx.lineTo(0.11, 0); ctx.closePath(); ctx.fill();
        ret(-0.045, -0.82, 0.09, 0.07);
        ret(-0.006, -1, 0.012, 0.18);
        break;
      }
      case 'onibus': {
        ret2(-1.85, -0.92, 3.7, 0.78, 0.12);
        ctx.fillStyle = escuro;
        ret(-1.7, -0.8, 3.3, 0.28);
        circ(-1.15, -0.14, 0.15); circ(1.15, -0.14, 0.15);
        break;
      }
      case 'arca': {
        ctx.beginPath();
        ctx.moveTo(-3, -0.55); ctx.lineTo(3, -0.55);
        ctx.quadraticCurveTo(2.9, -0.05, 2.6, 0); ctx.lineTo(-2.6, 0);
        ctx.quadraticCurveTo(-2.9, -0.05, -3, -0.55);
        ctx.closePath(); ctx.fill();
        ret(-2.2, -0.85, 4.4, 0.32);
        ctx.beginPath(); ctx.moveTo(-2.3, -0.85); ctx.lineTo(0, -1); ctx.lineTo(2.3, -0.85); ctx.closePath(); ctx.fill();
        ctx.fillStyle = escuro;
        for (let i = 0; i < 9; i++) ret(-1.9 + i * 0.45, -0.76, 0.18, 0.1);
        ctx.fillRect(-3, -0.3, 6, 0.02);
        break;
      }
      default:
        ret(-0.5, -1, 1, 1);
    }
    ctx.restore();
  }
})();
