// Árvore genealógica: um casal no topo e os descendentes descendo geração a geração.
// Cada pessoa tem no máximo um cônjuge; o formato da árvore sai do campo "Filho de".
(function () {
  'use strict';

  // Medidas em unidades de raio do círculo (r = 1).
  const SEP_CASAL = 3.7;      // distância entre os centros dos dois círculos de um casal
  const VAGA = 3.5;           // largura reservada a uma pessoa (círculo + nome)
  const VAO = 0.5;            // espaço entre irmãos
  const LINHA_MIN = 5.6;      // altura mínima de uma geração (círculo, nome e ligação)
  const LINHA_MAX = 11;

  Estudio.registrar({
    id: 'arvore',
    nome: 'Árvore genealógica',
    descricao: 'Um casal no topo; as linhas descem até os filhos, netos e bisnetos.',
    duracao: 12,

    controles: [
      { secao: 'Família' },
      { id: 'titulo', tipo: 'texto', rotulo: 'Título', padrao: 'A FAMÍLIA' },
      {
        id: 'pessoas', tipo: 'lista', rotulo: 'Pessoas (a primeira é o casal do topo)', max: 30,
        itens: [
          { id: 'nome', tipo: 'texto', rotulo: 'Nome', padrao: 'Nova pessoa' },
          { id: 'conjuge', tipo: 'texto', rotulo: 'Cônjuge (opcional)', padrao: '' },
          { id: 'filhoDe', tipo: 'texto', rotulo: 'Filho de', padrao: '' },
          { id: 'nota', tipo: 'texto', rotulo: 'Legenda sob o nome (opcional; | quebra a linha)', padrao: '' },
          { id: 'notaEm', tipo: 'numero', rotulo: 'Legenda aparece em (0 = junto do nome)', padrao: 0, min: -10, max: 600, passo: 0.1, unidade: 's' },
          { id: 'destaque', tipo: 'booleano', rotulo: 'Brilho em volta', padrao: false },
          { id: 'em', tipo: 'numero', rotulo: 'Aparece em (0 = automático; negativo = já na tela)', padrao: 0, min: -10, max: 600, passo: 0.1, unidade: 's' },
          { id: 'emConjuge', tipo: 'numero', rotulo: 'Cônjuge aparece em (0 = logo depois)', padrao: 0, min: 0, max: 600, passo: 0.1, unidade: 's' },
        ],
        padrao: [
          { nome: 'Patriarca', conjuge: 'Matriarca', filhoDe: '' },
          { nome: 'Primogênito', conjuge: 'Esposa', filhoDe: 'Patriarca' },
          { nome: 'Filha do meio', conjuge: '', filhoDe: 'Patriarca' },
          { nome: 'Caçula', conjuge: 'Marido', filhoDe: 'Patriarca' },
          { nome: 'Neto', conjuge: '', filhoDe: 'Primogênito' },
          { nome: 'Neta', conjuge: 'Cônjuge', filhoDe: 'Primogênito' },
          { nome: 'Neto mais novo', conjuge: '', filhoDe: 'Caçula' },
          { nome: 'Bisneto', conjuge: '', filhoDe: 'Neta' },
        ],
        ajuda: '"Filho de": o nome do pai ou da mãe (ou o número da linha). Em branco ou não encontrado: filho do casal do topo. Os irmãos ficam lado a lado na ordem da lista. Preenchendo "Aparece em", cada pessoa entra no segundo marcado.',
      },

      { secao: 'Animação' },
      { id: 'ordem', tipo: 'opcoes', rotulo: 'Ordem', padrao: 'geracao',
        opcoes: { geracao: 'Por geração (uma linha por vez)', lista: 'Na ordem da lista (um por vez)' },
        ajuda: 'Na ordem da lista, quem vem antes do próprio pai espera ele aparecer.' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.6, min: 0, max: 10, passo: 0.1, unidade: 's',
        ajuda: 'O ritmo é ajustado para o último aparecer perto do fim do vídeo.' },
      { id: 'destacar', tipo: 'booleano', rotulo: 'Pulso quando a pessoa aparece', padrao: true },
      { id: 'iniciais', tipo: 'booleano', rotulo: 'Iniciais dentro do círculo', padrao: true },

      { secao: 'Câmera' },
      { id: 'subir', tipo: 'numero', rotulo: 'Subir a imagem (fração da altura)', padrao: 0, min: 0, max: 0.2, passo: 0.01 },
      { id: 'base', tipo: 'numero', rotulo: 'Limite de baixo (fração da altura)', padrao: 0.93, min: 0.5, max: 0.95, passo: 0.01 },
      { id: 'camera', tipo: 'opcoes', rotulo: 'Câmera', padrao: 'segue', opcoes: { segue: 'Acompanha a árvore', fixa: 'Fixa (árvore inteira)' } },
      { id: 'zoom', tipo: 'numero', rotulo: 'Aproximação', padrao: 1.8, min: 1.1, max: 4, passo: 0.05, unidade: '×', visivelSe: p => p.camera === 'segue',
        ajuda: 'Máxima: diminui sozinha quando a geração não cabe na tela.' },
      { id: 'afastar', tipo: 'booleano', rotulo: 'Afastar no fim para mostrar tudo', padrao: true, visivelSe: p => p.camera === 'segue' },

      { secao: 'Cores' },
      { id: 'corPessoa', tipo: 'cor', rotulo: 'Pessoa da família', padrao: 'tema:destaque' },
      { id: 'corConjuge', tipo: 'cor', rotulo: 'Cônjuge', padrao: 'tema:secundaria' },
      { id: 'corLinha', tipo: 'cor', rotulo: 'Linhas', padrao: 'tema:textoSuave' },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Nomes', padrao: 'tema:texto' },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
      { id: 'luz', tipo: 'numero', rotulo: 'Bordas escuras', padrao: 0.35, min: 0, max: 1, passo: 0.05 },
    ],

    preparar({ p, tela }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      const lista = (p.pessoas || [])
        .map((x, i) => ({ nome: String(x.nome || '').trim(), conjuge: String(x.conjuge || '').trim(), filhoDe: String(x.filhoDe || '').trim(), nota: String(x.nota || '').trim(), notaEm: +x.notaEm || 0, destaque: !!x.destaque, em: +x.em || 0, emConjuge: +x.emConjuge || 0, linha: i + 1 }))
        .filter(x => x.nome);
      const n = lista.length;
      if (!n) return { n: 0 };

      // ---- Quem é filho de quem ----
      const chave = s => s.toLocaleLowerCase('pt-BR');
      const acharPai = (ref, eu) => {
        if (!ref) return 0;
        if (/^\d+$/.test(ref)) {
          const k = lista.findIndex(x => x.linha === +ref);
          return k >= 0 && k !== eu ? k : 0;
        }
        const r = chave(ref);
        let k = lista.findIndex((x, j) => j !== eu && chave(x.nome) === r);
        if (k < 0) k = lista.findIndex((x, j) => j !== eu && x.conjuge && chave(x.conjuge) === r);
        return k >= 0 ? k : 0;
      };
      const pai = lista.map((x, i) => (i === 0 ? -1 : acharPai(x.filhoDe, i)));
      // Ciclo (A filho de B e B filho de A): quem não chega ao topo vira filho do casal do topo.
      for (let i = 1; i < n; i++) {
        let k = pai[i], passos = 0;
        while (k > 0 && passos <= n) { k = pai[k]; passos++; }
        if (k !== 0) pai[i] = 0;
      }
      const filhos = lista.map(() => []);
      for (let i = 1; i < n; i++) filhos[pai[i]].push(i);
      const ger = new Array(n).fill(0);
      const marcarGeracao = (i, g) => { ger[i] = g; filhos[i].forEach(f => marcarGeracao(f, g + 1)); };
      marcarGeracao(0, 0);
      const G = Math.max(...ger) + 1;

      // ---- Largura de cada ramo e posição horizontal (em unidades de raio) ----
      const vaga = i => (lista[i].conjuge ? SEP_CASAL + VAGA : VAGA);
      const larg = new Array(n).fill(0);
      const medir = i => {
        const soma = filhos[i].reduce((s, f) => s + medir(f), 0) + VAO * Math.max(0, filhos[i].length - 1);
        larg[i] = Math.max(vaga(i), soma);
        return larg[i];
      };
      medir(0);
      const ux = new Array(n).fill(0);   // centro do "casal" (ou da pessoa sozinha)
      const posicionar = (i, esq) => {
        ux[i] = esq + larg[i] / 2;
        const soma = filhos[i].reduce((s, f) => s + larg[f], 0) + VAO * Math.max(0, filhos[i].length - 1);
        let x = esq + (larg[i] - soma) / 2;
        filhos[i].forEach(f => { posicionar(f, x); x += larg[f] + VAO; });
      };
      posicionar(0, 0);

      // ---- Escala para caber na tela ----
      const topo = p.titulo ? h * 0.17 : h * 0.07;
      const altUtil = h * (p.base || 0.93) - topo;
      const largUtil = w * 0.92;
      let s = Math.min(largUtil / larg[0], m * 0.075);
      let passo = Math.min(altUtil / G, s * LINHA_MAX);
      if (passo < s * LINHA_MIN) s = passo / LINHA_MIN;
      const r = s;
      const alturaArvore = (G - 1) * passo + r * 2 + r * 1.6;
      const y0 = topo + Math.max(0, (altUtil - alturaArvore) / 2) + r;
      const x0 = (w - larg[0] * s) / 2;

      const fNome = r * 0.6;
      const pessoas = lista.map((x, i) => {
        const cx = x0 + ux[i] * s, cy = y0 + ger[i] * passo;
        const casal = !!x.conjuge;
        return {
          nome: x.nome, conjuge: x.conjuge, nota: x.nota, notaEm: x.notaEm, destaque: x.destaque, em: x.em, emConjuge: x.emConjuge, ger: ger[i], pai: pai[i], filhos: filhos[i],
          cx, cy,
          px: casal ? cx - SEP_CASAL * s / 2 : cx,       // a pessoa da família
          sx: casal ? cx + SEP_CASAL * s / 2 : null,     // o cônjuge
          // De onde descem as linhas dos filhos: meio do traço do casal, ou abaixo do nome de quem está só.
          ancora: casal ? [cx, cy] : [cx, cy + r + fNome * (x.nota.includes('|') ? 4 : 2.9)],
        };
      });

      // Caminho de cada filho: desce do pai, corre na horizontal e desce até o círculo.
      const caminhos = pessoas.map((q, i) => {
        if (i === 0) return null;
        const pp = pessoas[q.pai];
        const yBarra = D_lerp(pp.cy + r + fNome * 2.9, q.cy - r, 0.5);
        return [pp.ancora, [pp.ancora[0], yBarra], [q.px, yBarra], [q.px, q.cy - r]];
      });

      // ---- Etapas da animação ----
      let etapas;
      // Com "Aparece em" preenchido, cada pessoa é uma etapa, na ordem dos tempos.
      const porTempo = pessoas.some(q => q.em > 0);
      if (porTempo) {
        pessoas.forEach((q, i) => { if (!q.em) q.em = i ? pessoas[q.pai].em + 0.5 : p.inicio; });
        etapas = pessoas.map((q, i) => [i]).sort((a, b) => pessoas[a[0]].em - pessoas[b[0]].em);
      } else if (p.ordem === 'lista') {
        etapas = [[0]];
        const feito = new Array(n).fill(false);
        feito[0] = true;
        let resta = n - 1;
        while (resta > 0) {
          let avancou = false;
          for (let i = 1; i < n; i++) {
            if (!feito[i] && feito[pai[i]]) { etapas.push([i]); feito[i] = true; resta--; avancou = true; break; }
          }
          if (!avancou) break;
        }
      } else {
        etapas = [];
        for (let g = 0; g < G; g++) etapas.push(pessoas.map((q, i) => (q.ger === g ? i : -1)).filter(i => i >= 0));
      }
      const etapaDe = new Array(n).fill(0);
      etapas.forEach((e, k) => e.forEach(i => { etapaDe[i] = k; }));

      // Enquadramento de cada etapa: as pessoas dela e de onde saem as linhas.
      const quadros = etapas.map(e => {
        let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
        const inclui = (x, y) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); };
        const pessoa = i => {
          const q = pessoas[i];
          inclui(q.px - VAGA * s / 2, q.cy - r * 1.5);
          inclui((q.sx != null ? q.sx : q.px) + VAGA * s / 2, q.cy + r + fNome * 3);
        };
        e.forEach(i => {
          pessoa(i);
          if (i === 0) return;
          if (porTempo) { pessoa(pai[i]); filhos[pai[i]].forEach(pessoa); }   // enquadra a família inteira: a câmera não pula entre irmãos
          else inclui(pessoas[pessoas[i].pai].ancora[0], pessoas[pessoas[i].pai].ancora[1]);
        });
        return { x: (a + b) / 2, y: (c + d) / 2, w: b - a, h: d - c };
      });

      return { n, r, fNome, pessoas, caminhos, etapas, etapaDe, quadros, porTempo };
    },

    desenhar({ ctx, t, p, cena, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      D.fundo(ctx, tela, tema.cores.fundo);

      if (!cena || !cena.n) {
        ctx.fillStyle = p.corTexto;
        ctx.font = D.fonte(m * 0.04, tema.fontes.texto);
        ctx.textAlign = 'center';
        ctx.fillText('Adicione pessoas no painel.', w / 2, h / 2);
        return;
      }
      const { r, fNome, pessoas, caminhos, etapas, etapaDe, quadros, porTempo } = cena;
      const K = etapas.length - 1;

      // ---- Cronograma ----
      const t0 = p.inicio;
      const segue = p.camera === 'segue';
      const folgaFim = segue && p.afastar ? 1.8 : 0.6;
      const inicioPassos = t0 + 0.7;
      const seg = K > 0 ? Math.max(0.3, (tela.duracao * 0.94 - folgaFim - inicioPassos) / K) : 0;
      const desenho = Math.min(seg * 0.55, 1.2);
      const emDe = k => pessoas[etapas[k][0]].em;
      // Por tempo, a linha começa a descer um pouco antes e a pessoa chega no segundo marcado.
      const dur = k => (porTempo ? Math.min(0.5, k > 0 ? Math.max(0.15, emDe(k) - emDe(k - 1)) : 0.5) : desenho);
      const comeco = k => (porTempo ? emDe(k) - dur(k) : k === 0 ? t0 : inicioPassos + (k - 1) * seg);
      const chegada = k => (porTempo ? emDe(k) : k === 0 ? t0 : comeco(k) + desenho);
      const atrasoConjuge = Math.min(0.35, Math.max(0.15, seg * 0.2));
      const fimTudo = porTempo ? Math.max(...pessoas.map(q => Math.max(q.em, q.emConjuge))) + 0.5 : chegada(K) + atrasoConjuge + 0.3;

      // ---- Câmera ----
      let Z = 1, fx = w / 2, fy = h / 2;
      if (segue) {
        const alvo = k => {
          const q = quadros[k];
          const z = D.limitar(Math.min(p.zoom, w * 0.9 / Math.max(1, q.w), h * 0.75 / Math.max(1, q.h)), 1, p.zoom);
          return [q.x, q.y, z];
        };
        [fx, fy, Z] = alvo(0);
        for (let k = 1; k <= K; k++) {
          const e = D.suave.entradaSaida(D.fase(t, comeco(k) - 0.15, porTempo ? dur(k) + 0.3 : Math.max(0.3, desenho)));
          if (e <= 0) break;
          const [ax, ay, az] = alvo(k);
          fx = D.lerp(fx, ax, e); fy = D.lerp(fy, ay, e); Z = D.lerp(Z, az, e);
        }
        if (p.afastar) {
          const k = D.suave.entradaSaida(D.fase(t, fimTudo + 0.2, 1.3));
          Z = D.lerp(Z, 1, k); fx = D.lerp(fx, w / 2, k); fy = D.lerp(fy, h / 2, k);
        }
        const mx = w / (2 * Z), my = h / (2 * Z);
        fx = D.limitar(fx, mx, w - mx); fy = D.limitar(fy, my, h - my);
      }
      // Com título e câmera próxima, o centro da imagem desce um pouco para o título não cobrir ninguém.
      const desce = p.titulo ? h * 0.05 * D.limitar(Z - 1, 0, 1) : 0;
      ctx.save();
      ctx.translate(w / 2, h / 2 + desce - h * (p.subir || 0));
      ctx.scale(Z, Z);
      ctx.translate(-fx, -fy);

      // ---- Linhas de descendência ----
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = p.corLinha;
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      caminhos.forEach((pts, i) => {
        if (!pts) return;
        const k = etapaDe[i];
        D.tracoParcial(ctx, pts, D.suave.entradaSaida(D.fase(t, comeco(k), dur(k))));
      });
      ctx.restore();

      // ---- Pessoas ----
      pessoas.forEach((q, i) => {
        const tc = chegada(etapaDe[i]);
        const a = D.fase(t, tc - 0.05, 0.4);
        if (a <= 0) return;
        const tcj = q.emConjuge || tc + atrasoConjuge;
        // Traço do casal: sai da pessoa e chega ao cônjuge.
        if (q.sx != null) {
          const kt = D.suave.saida(D.fase(t, tcj - atrasoConjuge + 0.05, atrasoConjuge + 0.1));
          if (kt > 0) {
            ctx.save();
            ctx.strokeStyle = p.corLinha;
            ctx.lineWidth = Math.max(1.5, r * 0.09);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(q.px + r, q.cy);
            ctx.lineTo(D.lerp(q.px + r, q.sx - r, kt), q.cy);
            ctx.stroke();
            ctx.restore();
          }
        }
        if (q.destaque) { ctx.save(); ctx.shadowColor = '#fff2c4'; ctx.shadowBlur = r * 2.4 * Z; }
        circulo(ctx, D, tema, p, q.px, q.cy, r, q.nome, q.destaque ? '#fff2c4' : p.corPessoa, a, p.destacar ? D.fase(t, tc, 0.7) : 1);
        if (q.destaque) ctx.restore();
        nome(ctx, D, tema, p, q.px, q.cy + r * 1.25, q.nome, fNome, r, D.fase(t, tc + 0.1, 0.4), q.nota, D.fase(t, q.notaEm || tc + 0.1, 0.4));
        if (q.sx != null) {
          const b = D.fase(t, tcj - 0.05, 0.4);
          if (b > 0) {
            circulo(ctx, D, tema, p, q.sx, q.cy, r, q.conjuge, p.corConjuge, b, p.destacar ? D.fase(t, tcj, 0.7) : 1);
            nome(ctx, D, tema, p, q.sx, q.cy + r * 1.25, q.conjuge, fNome, r, D.fase(t, tcj + 0.1, 0.4));
          }
        }
      });
      ctx.restore();

      // ---- Título (fora da câmera, sempre no alto) ----
      if (p.titulo) {
        const aT = D.suave.saida(D.fase(t, 0, 0.6));
        if (!tela.transparente) {
          const g = ctx.createLinearGradient(0, 0, 0, h * 0.17);
          g.addColorStop(0, D.rgba(tema.cores.fundo, 0.95));
          g.addColorStop(0.75, D.rgba(tema.cores.fundo, 0.8));
          g.addColorStop(1, D.rgba(tema.cores.fundo, 0));
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h * 0.17);
        }
        ctx.save();
        ctx.globalAlpha = aT;
        ctx.fillStyle = p.corTexto;
        ctx.font = D.fonte(m * 0.075, tema.fontes.titulo, 600);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(p.titulo, w / 2, h * 0.1 + (1 - aT) * 20, w * 0.9);
        ctx.fillStyle = p.corPessoa;
        ctx.fillRect(w / 2 - m * 0.06 * aT, h * 0.1 + m * 0.025, m * 0.12 * aT, m * 0.008);
        ctx.restore();
      }

      if (!tela.transparente) {
        D.vinheta(ctx, tela, p.luz, '#000000');
        D.grao(ctx, tela, p.grao, t);
      }
    },
  });

  function D_lerp(a, b, k) { return a + (b - a) * k; }

  // Iniciais: primeira letra das duas primeiras palavras.
  function iniciais(texto) {
    return String(texto).split(/[\s\/]+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  }

  // Círculo que surge com leve salto; "pulso" (0..1) faz um anel se abrir e sumir.
  function circulo(ctx, D, tema, p, x, y, r, texto, cor, a, pulso) {
    const s = D.suave.saidaVolta(Math.min(1, a));
    ctx.save();
    ctx.globalAlpha = Math.min(1, a * 1.5);
    if (pulso < 1) {
      ctx.strokeStyle = D.rgba(cor, (1 - pulso) * 0.7);
      ctx.lineWidth = r * 0.08;
      ctx.beginPath(); ctx.arc(x, y, r * (1 + pulso * 0.7), 0, D.TAU); ctx.stroke();
    }
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = D.misturar(cor, tema.cores.fundo, 0.78);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, D.TAU); ctx.fill();
    ctx.strokeStyle = cor;
    ctx.lineWidth = r * 0.1;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, D.TAU); ctx.stroke();
    if (p.iniciais) {
      ctx.fillStyle = cor;
      ctx.font = D.fonte(r * 0.78, tema.fontes.titulo, 600);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(iniciais(texto), 0, r * 0.04, r * 1.5);
    }
    ctx.restore();
  }

  // Nome embaixo do círculo, em até duas linhas que cabem na vaga da pessoa.
  function nome(ctx, D, tema, p, x, y, texto, f, r, a, nota, aNota) {
    if (a <= 0) return;
    const largMax = r * (VAGA - 0.25);
    ctx.save();
    ctx.globalAlpha = D.suave.saida(a);
    ctx.fillStyle = p.corTexto;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let tam = f, linhas;
    for (let i = 0; i < 6; i++) {
      ctx.font = D.fonte(tam, tema.fontes.texto, 600);
      linhas = D.quebrarLinhas(ctx, texto, largMax);
      if (linhas.length <= 2 && linhas.every(l => ctx.measureText(l).width <= largMax)) break;
      tam *= 0.88;
    }
    linhas.slice(0, 2).forEach((l, i) => ctx.fillText(l, x, y + (1 - a) * r * 0.2 + i * tam * 1.15, largMax));
    if (nota && aNota > 0) {
      ctx.globalAlpha = D.suave.saida(aNota);
      ctx.fillStyle = p.corPessoa;
      ctx.font = D.fonte(f * 0.82, tema.fontes.texto);
      const y1 = y + Math.min(2, linhas.length) * tam * 1.15 + f * 0.15;
      nota.split('|').forEach((l, i) => ctx.fillText(l, x, y1 + i * f * 0.98, largMax));
    }
    ctx.restore();
  }
})();
