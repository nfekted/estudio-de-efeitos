// Passagem de tempo: folhas de calendário caindo, relógio girando ou ampulheta virando,
// com uma contagem de "de" até "até" e um texto final ("40 DIAS DEPOIS").
(function () {
  'use strict';

  const MAX_FOLHAS = 24;     // folhas de calendário que caem, no máximo (as do meio pulam valores)
  const QUEDA = 0.6;         // segundos que uma folha leva caindo

  Estudio.registrar({
    id: 'tempo',
    nome: 'Passagem de tempo',
    descricao: 'Calendário, relógio ou ampulheta contando até o valor final, com texto "… depois".',
    duracao: 6,

    controles: [
      { secao: 'Contagem' },
      { id: 'estilo', tipo: 'opcoes', rotulo: 'Estilo', padrao: 'calendario',
        opcoes: { calendario: 'Calendário (folhas caindo)', relogio: 'Relógio girando', ampulheta: 'Ampulheta virando' } },
      { id: 'rotuloContagem', tipo: 'texto', rotulo: 'Rótulo', padrao: 'DIA',
        ajuda: 'Vai no alto da folha do calendário, ou antes do número no relógio e na ampulheta. Ex.: DIA, ANO, SEMANA.' },
      { id: 'de', tipo: 'inteiro', rotulo: 'De', padrao: 1, min: -99999, max: 99999 },
      { id: 'ate', tipo: 'inteiro', rotulo: 'Até', padrao: 40, min: -99999, max: 99999,
        ajuda: 'Pode contar para trás (ex.: de 2000 até 1950). Em contagens longas, as folhas do meio pulam valores.' },
      { id: 'sufixo', tipo: 'texto', rotulo: 'Depois do número (opcional)', padrao: '', ajuda: 'Ex.: a.C.' },
      { id: 'mostrarContagem', tipo: 'booleano', rotulo: 'Mostrar a contagem', padrao: true, visivelSe: p => p.estilo !== 'calendario' },
      { id: 'voltas', tipo: 'inteiro', rotulo: 'Voltas', padrao: 6, min: 1, max: 40, visivelSe: p => p.estilo !== 'calendario',
        ajuda: 'Relógio: voltas do ponteiro dos minutos. Ampulheta: quantas vezes a areia escorre.' },

      { secao: 'Texto final' },
      { id: 'textoFinal', tipo: 'texto', rotulo: 'Texto', padrao: '40 DIAS DEPOIS', ajuda: 'Em branco: sem texto final.' },
      { id: 'tamanhoFinal', tipo: 'numero', rotulo: 'Tamanho', padrao: 1, min: 0.5, max: 1.8, passo: 0.05, unidade: '×' },

      { secao: 'Animação' },
      { id: 'inicio', tipo: 'numero', rotulo: 'Começa em', padrao: 0.4, min: 0, max: 10, passo: 0.1, unidade: 's' },
      { id: 'ritmo', tipo: 'opcoes', rotulo: 'Ritmo', padrao: 'acelera',
        opcoes: { acelera: 'Acelera e freia no fim', freia: 'Começa rápido e freia', constante: 'Constante' } },
      { id: 'parteContagem', tipo: 'numero', rotulo: 'Parte do vídeo para a contagem', padrao: 0.65, min: 0.3, max: 0.95, passo: 0.05,
        ajuda: 'O resto fica para o texto final.' },

      { secao: 'Aparência' },
      { id: 'tamanho', tipo: 'numero', rotulo: 'Tamanho do objeto', padrao: 1, min: 0.5, max: 1.5, passo: 0.05, unidade: '×' },
      { id: 'corDestaque', tipo: 'cor', rotulo: 'Destaque', padrao: 'tema:destaque' },
      { id: 'corTexto', tipo: 'cor', rotulo: 'Texto', padrao: 'tema:texto' },
      { id: 'corFolha', tipo: 'cor', rotulo: 'Folha do calendário', padrao: '#f1ece0', visivelSe: p => p.estilo === 'calendario' },
      { id: 'corFaixa', tipo: 'cor', rotulo: 'Faixa da folha', padrao: 'tema:alerta', visivelSe: p => p.estilo === 'calendario' },
      { id: 'luz', tipo: 'numero', rotulo: 'Bordas escuras', padrao: 0.4, min: 0, max: 1, passo: 0.05 },
      { id: 'grao', tipo: 'numero', rotulo: 'Grão', padrao: 0.2, min: 0, max: 1, passo: 0.05 },
    ],

    desenhar({ ctx, t, p, tela, tema, D }) {
      const w = tela.largura, h = tela.altura, m = Math.min(w, h);
      D.fundo(ctx, tela, tema.cores.fundo);

      // ---- Cronograma ----
      const t0 = p.inicio;
      const temFinal = !!String(p.textoFinal || '').trim();
      const tFim = t0 + Math.max(0.5, (tela.duracao - t0) * (temFinal ? p.parteContagem : 0.9));
      const curva = { acelera: D.suave.entradaSaida, freia: D.suave.saida, constante: D.suave.linear }[p.ritmo] || D.suave.entradaSaida;
      const u = tt => curva(D.fase(tt, t0, tFim - t0));
      const valor = k => Math.round(D.lerp(p.de, p.ate, k));
      const aEntrada = D.suave.saida(D.fase(t, 0, 0.5));

      // O objeto sobe um pouco quando o texto final entra, para abrir espaço.
      const kFinal = temFinal ? D.suave.entradaSaida(D.fase(t, tFim + 0.15, 0.6)) : 0;
      const cx = w / 2, cy = h * D.lerp(0.45, 0.4, kFinal);
      const s = m * p.tamanho;

      ctx.save();
      ctx.globalAlpha = aEntrada;
      if (p.estilo === 'relogio') {
        relogio(ctx, D, tema, p, cx, cy, s * 0.3, u(t));
        if (p.mostrarContagem) contagem(ctx, D, tema, p, cx, cy + s * 0.3 + m * 0.11, valor(u(t)), m, tFim, t);
      } else if (p.estilo === 'ampulheta') {
        ampulheta(ctx, D, tema, p, cx, cy, s * 0.7, u(t));
        if (p.mostrarContagem) contagem(ctx, D, tema, p, cx, cy + s * 0.35 + m * 0.11, valor(u(t)), m, tFim, t);
      } else {
        calendario(ctx, D, tema, p, cx, cy, s, t, u, valor, tFim);
      }
      ctx.restore();

      // ---- Texto final ----
      if (temFinal) {
        const a = D.suave.saida(D.fase(t, tFim + 0.25, 0.6));
        if (a > 0) {
          const f = m * 0.09 * p.tamanhoFinal;
          const y = h * 0.76;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = p.corTexto;
          ctx.font = D.fonte(f, tema.fontes.titulo, 600);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(p.textoFinal, cx, y + (1 - a) * m * 0.03, w * 0.9);
          ctx.fillStyle = p.corDestaque;
          const lb = m * 0.16 * D.suave.entradaSaida(D.fase(t, tFim + 0.45, 0.5));
          ctx.fillRect(cx - lb / 2, y + f * 0.3, lb, Math.max(2, m * 0.007));
          ctx.restore();
        }
      }

      if (!tela.transparente) {
        D.vinheta(ctx, tela, p.luz, '#000000');
        D.grao(ctx, tela, p.grao, t);
      }
    },
  });

  // ---------- Calendário de parede ----------

  function calendario(ctx, D, tema, p, cx, cy, s, t, u, valor, tFim) {
    const total = Math.abs(p.ate - p.de);
    const F = Math.max(1, Math.min(MAX_FOLHAS, total));       // quantas folhas caem
    const pw = s * 0.56, ph = s * 0.6;
    const x0 = cx - pw / 2, y0 = cy - ph / 2;
    const pos = u(t) * F;
    const topo = Math.min(F, Math.floor(pos + 1e-6));          // folha parada em cima da pilha

    // Momento em que a folha j é arrancada (quando a contagem chega a j + 1).
    const arrancada = j => {
      let a = 0, b = tFim + 1;
      for (let k = 0; k < 22; k++) { const mid = (a + b) / 2; if (u(mid) * F >= j + 1) b = mid; else a = mid; }
      return b;
    };

    // Sombra da pilha e folhas de baixo (bordas aparecendo).
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = s * 0.03;
    ctx.shadowOffsetY = s * 0.012;
    ctx.fillStyle = D.misturar(p.corFolha, '#000000', 0.12);
    ctx.fillRect(x0 + s * 0.006, y0 + s * 0.008, pw, ph);
    ctx.restore();
    ctx.fillStyle = D.misturar(p.corFolha, '#000000', 0.06);
    ctx.fillRect(x0 + s * 0.003, y0 + s * 0.004, pw, ph);

    folha(ctx, D, tema, p, x0, y0, pw, ph, valor(topo / F), s);

    // Folhas caindo, por cima da pilha.
    for (let j = Math.max(0, topo - 5); j < topo; j++) {
      const tj = arrancada(j);
      const k = (t - tj) / QUEDA;
      if (k < 0 || k >= 1) continue;
      const lado = j % 2 ? 1 : -1;
      ctx.save();
      ctx.globalAlpha *= 1 - D.suave.saida(k);
      // Gira em torno de um canto de cima, como se fosse arrancada, e cai.
      const px = lado > 0 ? x0 : x0 + pw;
      ctx.translate(px + lado * k * s * 0.15, y0 + k * k * s * 0.6);
      ctx.rotate(lado * D.suave.saida(Math.min(1, k * 1.6)) * 0.55);
      ctx.translate(-px, -y0);
      folha(ctx, D, tema, p, x0, y0, pw, ph, valor(j / F), s);
      ctx.restore();
    }

    // Presilha com argolas no alto.
    const bh = s * 0.055;
    ctx.fillStyle = '#2a2a2c';
    ctx.fillRect(x0 - s * 0.01, y0 - bh * 0.7, pw + s * 0.02, bh);
    for (let i = 0; i < 6; i++) {
      const ax = x0 + pw * (0.12 + i * 0.152);
      ctx.strokeStyle = '#b8b8bc';
      ctx.lineWidth = s * 0.008;
      ctx.beginPath();
      ctx.ellipse(ax, y0 - bh * 0.05, s * 0.012, bh * 0.55, 0, Math.PI * 1.05, Math.PI * 1.95 + Math.PI);
      ctx.stroke();
    }
  }

  // Uma folha: faixa colorida com o rótulo, número grande e sufixo.
  function folha(ctx, D, tema, p, x, y, w, h, v, s) {
    ctx.fillStyle = p.corFolha;
    ctx.fillRect(x, y, w, h);
    const fh = h * 0.2;
    ctx.fillStyle = p.corFaixa;
    ctx.fillRect(x, y, w, fh);
    // Furinhos do picote.
    ctx.fillStyle = D.misturar(p.corFaixa, '#000000', 0.3);
    for (let i = 0; i < 14; i++) ctx.fillRect(x + w * (0.04 + i * 0.068), y + fh * 0.12, s * 0.004, s * 0.004);
    const tinta = '#22201c';
    ctx.textAlign = 'center';
    if (p.rotuloContagem) {
      ctx.fillStyle = D.contraste(p.corFaixa, '#1a1a1a', '#ffffff');
      ctx.font = D.fonte(fh * 0.5, tema.fontes.titulo, 600);
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.rotuloContagem).toUpperCase(), x + w / 2, y + fh * 0.58, w * 0.9);
    }
    const txt = String(v);
    let f = h * 0.5;
    ctx.font = D.fonte(f, tema.fontes.titulo, 700);
    const larg = ctx.measureText(txt).width;
    if (larg > w * 0.86) { f *= w * 0.86 / larg; ctx.font = D.fonte(f, tema.fontes.titulo, 700); }
    ctx.fillStyle = tinta;
    ctx.textBaseline = 'middle';
    const temSufixo = !!String(p.sufixo || '').trim();
    ctx.fillText(txt, x + w / 2, y + fh + (h - fh) * (temSufixo ? 0.44 : 0.5), w * 0.9);
    if (temSufixo) {
      ctx.fillStyle = D.rgba(tinta, 0.7);
      ctx.font = D.fonte(h * 0.08, tema.fontes.mono, 400);
      ctx.fillText(p.sufixo, x + w / 2, y + h * 0.88, w * 0.9);
    }
  }

  // ---------- Relógio ----------

  function relogio(ctx, D, tema, p, cx, cy, r, k) {
    const face = D.misturar(tema.cores.fundo, tema.cores.texto, 0.07);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = r * 0.12;
    ctx.fillStyle = face;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, D.TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = p.corTexto;
    ctx.lineWidth = r * 0.045;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, D.TAU); ctx.stroke();
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * D.TAU, grande = i % 5 === 0;
      const r1 = r * (grande ? 0.8 : 0.88), r2 = r * 0.93;
      ctx.strokeStyle = D.rgba(p.corTexto, grande ? 0.9 : 0.4);
      ctx.lineWidth = r * (grande ? 0.035 : 0.012);
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(a) * r1, cy - Math.cos(a) * r1);
      ctx.lineTo(cx + Math.sin(a) * r2, cy - Math.cos(a) * r2);
      ctx.stroke();
    }
    const aMin = k * p.voltas * D.TAU;
    const aHora = aMin / 12 + D.TAU * (10 / 12);
    const ponteiro = (a, comp, larg, cor) => {
      ctx.strokeStyle = cor;
      ctx.lineWidth = larg;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - Math.sin(a) * comp * 0.15, cy + Math.cos(a) * comp * 0.15);
      ctx.lineTo(cx + Math.sin(a) * comp, cy - Math.cos(a) * comp);
      ctx.stroke();
    };
    ponteiro(aHora, r * 0.5, r * 0.07, p.corTexto);
    ponteiro(aMin, r * 0.78, r * 0.045, p.corDestaque);
    ctx.fillStyle = p.corDestaque;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.06, 0, D.TAU); ctx.fill();
  }

  // ---------- Ampulheta ----------

  function ampulheta(ctx, D, tema, p, cx, cy, H, k) {
    const W = H * 0.56, meio = H * 0.42, gargalo = W * 0.05;
    const ciclo = k * p.voltas;
    const c = Math.min(p.voltas - 1, Math.floor(ciclo));
    const f = ciclo - c;
    // Em cada ciclo, 85% escorrendo e 15% virando (o último ciclo não vira).
    const ultimo = c === p.voltas - 1;
    const escoar = ultimo ? D.limitar(f, 0, 1) : D.limitar(f / 0.85, 0, 1);
    const virar = ultimo ? 0 : D.suave.entradaSaida(D.limitar((f - 0.85) / 0.15, 0, 1));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(virar * Math.PI);

    // Contorno do vidro: dois bulbos que se encontram no gargalo.
    const vidro = () => {
      ctx.beginPath();
      ctx.moveTo(-W / 2, -meio);
      ctx.bezierCurveTo(-W / 2, -meio * 0.35, -gargalo, -meio * 0.15, -gargalo, 0);
      ctx.bezierCurveTo(-gargalo, meio * 0.15, -W / 2, meio * 0.35, -W / 2, meio);
      ctx.lineTo(W / 2, meio);
      ctx.bezierCurveTo(W / 2, meio * 0.35, gargalo, meio * 0.15, gargalo, 0);
      ctx.bezierCurveTo(gargalo, -meio * 0.15, W / 2, -meio * 0.35, W / 2, -meio);
      ctx.closePath();
    };
    ctx.fillStyle = D.rgba(tema.cores.texto, 0.06);
    vidro(); ctx.fill();

    // Areia: em cima, do gargalo até o nível; embaixo, um monte que cresce.
    const areia = p.corDestaque;
    ctx.save();
    vidro(); ctx.clip();
    ctx.fillStyle = areia;
    const resta = 1 - escoar;
    if (resta > 0.001) {
      const nivel = -meio * 0.82 * Math.sqrt(resta);
      ctx.fillRect(-W / 2, nivel, W, -nivel);
    }
    if (escoar > 0.001) {
      const alt = meio * 0.82 * Math.sqrt(escoar);
      const base = meio;
      ctx.beginPath();
      ctx.moveTo(-W / 2, base);
      ctx.lineTo(-W / 2, base - alt * 0.75);
      ctx.quadraticCurveTo(0, base - alt * 1.25, W / 2, base - alt * 0.75);
      ctx.lineTo(W / 2, base);
      ctx.closePath();
      ctx.fill();
      // Filete caindo enquanto há areia em cima.
      if (resta > 0.001 && virar === 0) {
        ctx.fillRect(-gargalo * 0.35, 0, gargalo * 0.7, base - alt);
      }
    }
    ctx.restore();

    ctx.strokeStyle = D.rgba(tema.cores.texto, 0.7);
    ctx.lineWidth = H * 0.008;
    vidro(); ctx.stroke();
    // Brilho do vidro.
    ctx.strokeStyle = D.rgba('#ffffff', 0.18);
    ctx.lineWidth = H * 0.012;
    ctx.beginPath(); ctx.moveTo(-W * 0.36, -meio * 0.9); ctx.quadraticCurveTo(-W * 0.36, -meio * 0.45, -W * 0.2, -meio * 0.3); ctx.stroke();

    // Base, tampa e colunas.
    const madeira = D.misturar(p.corDestaque, '#3a2614', 0.55);
    ctx.fillStyle = madeira;
    const tw = W * 1.25, th = H * 0.05;
    ctx.fillRect(-tw / 2, -meio - th, tw, th);
    ctx.fillRect(-tw / 2, meio, tw, th);
    ctx.fillRect(-tw / 2 + th * 0.3, -meio, th * 0.45, meio * 2);
    ctx.fillRect(tw / 2 - th * 0.75, -meio, th * 0.45, meio * 2);
    ctx.restore();
  }

  // Contagem embaixo do relógio e da ampulheta: "DIA 17 a.C.".
  function contagem(ctx, D, tema, p, x, y, v, m, tFim, t) {
    const partes = [p.rotuloContagem, String(v), p.sufixo].filter(s => String(s || '').trim());
    ctx.save();
    ctx.fillStyle = p.corTexto;
    ctx.font = D.fonte(m * 0.07, tema.fontes.mono, 700);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Pulso quando a contagem chega ao fim.
    const pulso = Math.sin(Math.PI * D.fase(t, tFim, 0.4));
    ctx.translate(x, y);
    ctx.scale(1 + pulso * 0.08, 1 + pulso * 0.08);
    ctx.fillText(partes.join(' '), 0, 0, m * 0.9);
    ctx.restore();
  }
})();
