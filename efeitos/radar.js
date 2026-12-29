// Radar de sinais: varredura giratória com pontos que aparecem e somem.
Estudio.registrar({
  id: 'radar',
  nome: 'Radar de sinais',
  descricao: 'Varredura giratória com pontos que aparecem e somem.',
  duracao: 10,

  controles: [
    { secao: 'Pontos' },
    { id: 'pontos', tipo: 'inteiro', rotulo: 'Quantidade de pontos', padrao: 12, min: 1, max: 60 },
    { id: 'intermitentes', tipo: 'booleano', rotulo: 'Pontos surgem e desaparecem com o tempo', padrao: true },
    { id: 'moveis', tipo: 'booleano', rotulo: 'Pontos em movimento', padrao: false },
    { id: 'velPontos', tipo: 'numero', rotulo: 'Velocidade dos pontos', padrao: 1, min: 0.1, max: 5, passo: 0.1, visivelSe: p => p.moveis },
    { id: 'corPontos', tipo: 'cor', rotulo: 'Cor dos pontos', padrao: 'tema:destaque' },
    { id: 'alvo', tipo: 'booleano', rotulo: 'Destacar um alvo', padrao: true },
    { id: 'alvoRotulo', tipo: 'texto', rotulo: 'Rótulo do alvo', padrao: 'ALVO 01', visivelSe: p => p.alvo },
    { id: 'corAlvo', tipo: 'cor', rotulo: 'Cor do alvo', padrao: 'tema:alerta', visivelSe: p => p.alvo },

    { secao: 'Radar' },
    { id: 'corRadar', tipo: 'cor', rotulo: 'Cor do radar', padrao: 'tema:destaque' },
    { id: 'forma', tipo: 'opcoes', rotulo: 'Formato', padrao: 'circulo', opcoes: { circulo: 'Círculo completo', setor: 'Setor (meia-lua)' } },
    { id: 'velocidade', tipo: 'numero', rotulo: 'Velocidade da varredura', padrao: 0.3, min: 0.05, max: 2, passo: 0.05, unidade: 'voltas/s' },
    { id: 'sentido', tipo: 'opcoes', rotulo: 'Sentido', padrao: 'horario', opcoes: { horario: 'Horário', anti: 'Anti-horário' } },
    { id: 'persistencia', tipo: 'numero', rotulo: 'Persistência do ponto', padrao: 2.2, min: 0.2, max: 6, passo: 0.1, unidade: 's',
      ajuda: 'Quanto tempo o ponto leva para apagar depois que a varredura passa.' },
    { id: 'aneis', tipo: 'inteiro', rotulo: 'Anéis', padrao: 4, min: 2, max: 8 },
    { id: 'graus', tipo: 'booleano', rotulo: 'Marcações em graus', padrao: true },

    { secao: 'Textos e acabamento' },
    { id: 'rotulo', tipo: 'texto', rotulo: 'Rótulo', padrao: 'VARREDURA · SETOR 7' },
    { id: 'coordenadas', tipo: 'booleano', rotulo: 'Leitura de coordenadas', padrao: true },
    { id: 'alcance', tipo: 'inteiro', rotulo: 'Alcance exibido', padrao: 40, min: 1, max: 999, unidade: 'km', visivelSe: p => p.coordenadas },
    { id: 'brilho', tipo: 'numero', rotulo: 'Brilho', padrao: 0.6, min: 0, max: 1, passo: 0.05 },
    { id: 'estatica', tipo: 'numero', rotulo: 'Estática', padrao: 0.3, min: 0, max: 1, passo: 0.05 },
    { id: 'linhasTela', tipo: 'booleano', rotulo: 'Linhas de monitor antigo', padrao: true },
  ],

  preparar({ p, rnd, tela }) {
    const w = tela.largura, h = tela.altura;
    let cx = w / 2, cy, R;
    if (p.forma === 'setor') {
      cy = tela.horizontal ? h * 0.8 : h * 0.64;
      R = Math.min(w * 0.46, cy - h * 0.19);
    } else {
      cy = tela.vertical ? h * 0.47 : h * 0.5;
      R = tela.vertical ? w * 0.43 : Math.min(w * 0.4, h * 0.42);
    }

    // Sorteia sempre 60 pontos: mudar a quantidade só mostra mais ou menos deles, sem embaralhar os outros.
    const r = rnd.filho('pontos');
    const pontos = [];
    for (let i = 0; i < 60; i++) {
      pontos.push({
        u: r(), d: r.entre(0.12, 0.93),
        inicio: r.entre(-0.4, 0.65), dur: r.entre(0.3, 0.85),
        fx: r.entre(0.2, 0.6), fy: r.entre(0.2, 0.6), fase1: r.entre(0, 6.28), fase2: r.entre(0, 6.28),
        tamanho: r.entre(0.7, 1.3),
      });
    }
    // O alvo fica numa distância média e nunca some.
    pontos[0].d = r.entre(0.5, 0.78);
    return { cx, cy, R, pontos, u0: rnd.filho('inicio')() };
  },

  desenhar({ ctx, t, p, cena, tela, tema, D }) {
    const { cx, cy, R } = cena;
    const w = tela.largura, h = tela.altura;
    const setor = p.forma === 'setor';
    const dir = p.sentido === 'anti' ? -1 : 1;
    const taxa = setor ? p.velocidade * 2 : p.velocidade; // setor cobre meia volta
    const cor = p.corRadar;

    // Ângulo de tela a partir do parâmetro u (0..1).
    const angulo = u => setor
      ? (dir > 0 ? Math.PI + Math.PI * u : 2 * Math.PI - Math.PI * u)
      : -Math.PI / 2 + dir * D.TAU * u;

    const uVarredura = D.frac(cena.u0 + taxa * t);
    const aVarredura = angulo(uVarredura);

    // ---- Fundo ----
    D.fundo(ctx, tela, D.misturar('#000000', cor, 0.05));
    const forma = () => {
      ctx.beginPath();
      if (setor) { ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, Math.PI, 2 * Math.PI); ctx.closePath(); }
      else ctx.arc(cx, cy, R, 0, D.TAU);
    };
    if (!tela.transparente) {
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      gr.addColorStop(0, D.misturar('#000000', cor, 0.16));
      gr.addColorStop(1, D.misturar('#000000', cor, 0.07));
      ctx.fillStyle = gr;
      forma(); ctx.fill();
    }

    const brilho = p.brilho;
    ctx.save();
    ctx.shadowColor = cor;
    ctx.shadowBlur = 14 * brilho;

    // ---- Anéis, eixos e graus ----
    ctx.strokeStyle = D.rgba(cor, 0.35);
    ctx.lineWidth = 2;
    for (let i = 1; i <= p.aneis; i++) {
      ctx.beginPath();
      if (setor) ctx.arc(cx, cy, R * i / p.aneis, Math.PI, 2 * Math.PI);
      else ctx.arc(cx, cy, R * i / p.aneis, 0, D.TAU);
      ctx.stroke();
    }
    ctx.strokeStyle = D.rgba(cor, 0.22);
    ctx.beginPath();
    const raios = setor ? [Math.PI, 1.25 * Math.PI, 1.5 * Math.PI, 1.75 * Math.PI, 2 * Math.PI] : [0, Math.PI / 4, Math.PI / 2, 0.75 * Math.PI, Math.PI, 1.25 * Math.PI, 1.5 * Math.PI, 1.75 * Math.PI];
    raios.forEach(a => { ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); });
    ctx.stroke();

    if (p.graus) {
      ctx.strokeStyle = D.rgba(cor, 0.6);
      ctx.fillStyle = D.rgba(cor, 0.75);
      ctx.font = D.fonte(R * 0.05, tema.fontes.mono);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let g = 0; g < 360; g += 5) {
        const a = (g - 90) * Math.PI / 180;
        if (setor && (a > 0.001 && a < Math.PI - 0.001)) continue;
        const longo = g % 30 === 0 ? 0.06 : g % 10 === 0 ? 0.035 : 0.018;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        ctx.lineTo(cx + Math.cos(a) * R * (1 - longo), cy + Math.sin(a) * R * (1 - longo));
        ctx.stroke();
        if (g % 30 === 0) ctx.fillText(String(g).padStart(3, '0'), cx + Math.cos(a) * R * 1.08, cy + Math.sin(a) * R * 1.08);
      }
    }
    ctx.restore();

    // ---- Estática dentro do radar ----
    ctx.save();
    forma(); ctx.clip();
    if (p.estatica > 0) {
      const tile = D.texturaRuido(128, 5);
      const q = Math.floor(t * tela.fps);
      ctx.globalAlpha = p.estatica * 0.22;
      ctx.translate(-D.hash(q, 1, 9) * 128, -D.hash(q, 2, 9) * 128);
      ctx.fillStyle = ctx.createPattern(tile, 'repeat');
      ctx.fillRect(cx - R, cy - R, R * 2 + 256, R * 2 + 256);
      ctx.setTransform(tela.escala, 0, 0, tela.escala, 0, 0);
      ctx.globalAlpha = 1;
    }

    // ---- Rastro da varredura ----
    const rastro = 0.9, passos = 40;
    for (let k = 0; k < passos; k++) {
      const a1 = aVarredura - dir * rastro * k / passos;
      const a2 = aVarredura - dir * rastro * (k + 1) / passos;
      ctx.fillStyle = D.rgba(cor, Math.pow(1 - k / passos, 2.2) * (0.18 + 0.22 * brilho));
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, Math.min(a1, a2), Math.max(a1, a2) + 0.002);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // ---- Pontos ----
    let contatos = 0;
    let infoAlvo = null;
    const n = Math.min(p.pontos, cena.pontos.length);
    const dur = tela.duracao;
    const posicao = (pt, tempo) => {
      let u = pt.u, d = pt.d;
      if (p.moveis) {
        u = D.frac(u + 0.04 * Math.sin(pt.fx * p.velPontos * tempo + pt.fase1));
        d = D.limitar(d + 0.12 * Math.sin(pt.fy * p.velPontos * tempo + pt.fase2), 0.08, 0.96);
      }
      return { u, d };
    };
    for (let i = 0; i < n; i++) {
      const pt = cena.pontos[i];
      const ehAlvo = p.alvo && i === 0;
      let pos = posicao(pt, t);
      const delta = D.frac(uVarredura - pos.u) / taxa; // segundos desde que a varredura passou
      const tPasso = t - delta;
      if (tPasso < 0) continue;                         // ainda não foi detectado
      if (p.intermitentes && !ehAlvo) {
        const ini = pt.inicio * dur, fim = (pt.inicio + pt.dur) * dur;
        if (tPasso < ini || tPasso > fim) continue;
      }
      pos = posicao(pt, tPasso);                        // aparece onde estava quando foi detectado
      const intens = Math.exp(-delta / p.persistencia) * D.fase(delta, 0, 0.04 + 0.0001);
      const a = angulo(pos.u);
      const x = cx + Math.cos(a) * pos.d * R, y = cy + Math.sin(a) * pos.d * R;
      if (intens > 0.15) contatos++;
      if (intens < 0.01) continue;

      const corP = ehAlvo ? p.corAlvo : p.corPontos;
      const raio = R * 0.018 * pt.tamanho * (ehAlvo ? 1.4 : 1);
      const gr = ctx.createRadialGradient(x, y, 0, x, y, raio * (4 + 4 * brilho));
      gr.addColorStop(0, D.rgba(corP, 0.55 * intens));
      gr.addColorStop(1, D.rgba(corP, 0));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(x, y, raio * (4 + 4 * brilho), 0, D.TAU); ctx.fill();
      ctx.fillStyle = D.rgba(D.misturar(corP, '#ffffff', 0.35), intens);
      ctx.beginPath(); ctx.arc(x, y, raio, 0, D.TAU); ctx.fill();

      if (ehAlvo) infoAlvo = { x, y, intens, raio, d: pos.d };
    }

    // ---- Linha da varredura ----
    ctx.save();
    ctx.shadowColor = cor; ctx.shadowBlur = 20 * brilho;
    ctx.strokeStyle = D.misturar(cor, '#ffffff', 0.25);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(aVarredura) * R, cy + Math.sin(aVarredura) * R);
    ctx.stroke();
    ctx.fillStyle = cor;
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, D.TAU); ctx.fill();
    ctx.restore();

    // ---- Alvo travado ----
    if (infoAlvo) {
      const { x, y, raio } = infoAlvo;
      const visto = Math.max(infoAlvo.intens, 0.35);   // depois de detectado, a marcação fica
      const primeira = D.frac(cena.pontos[0].u - cena.u0) / taxa; // quando a varredura encontra o alvo
      const trava = D.suave.saida(D.fase(t, primeira, 0.6));
      const lado = raio * D.lerp(9, 4.5, trava);
      const corA = p.corAlvo;
      ctx.save();
      ctx.strokeStyle = D.rgba(corA, visto);
      ctx.lineWidth = 3;
      const c = lado * 0.35;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(x + sx * lado, y + sy * (lado - c));
        ctx.lineTo(x + sx * lado, y + sy * lado);
        ctx.lineTo(x + sx * (lado - c), y + sy * lado);
        ctx.stroke();
      });
      ctx.fillStyle = D.rgba(corA, visto);
      ctx.font = D.fonte(R * 0.055, tema.fontes.mono, 700);
      const esquerda = x > cx + R * 0.35;
      ctx.textAlign = esquerda ? 'right' : 'left';
      ctx.textBaseline = 'bottom';
      const tx = x + (esquerda ? -lado - 10 : lado + 10);
      ctx.fillText(p.alvoRotulo, tx, y - 4);
      ctx.font = D.fonte(R * 0.04, tema.fontes.mono);
      ctx.textBaseline = 'top';
      ctx.fillText((infoAlvo.d * p.alcance).toFixed(1).replace('.', ',') + ' km', tx, y + 4);
      ctx.restore();
    }

    // ---- Textos ----
    const mono = tema.fontes.mono;
    ctx.fillStyle = cor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    // Na vertical os textos ficam acima e abaixo do radar; nas outras telas, nos cantos.
    const m = Math.min(w, h);
    const nosCantos = !tela.vertical;
    const fsTitulo = m * 0.045;
    if (p.rotulo) {
      ctx.font = D.fonte(fsTitulo, tema.fontes.titulo, 600);
      if (nosCantos) { ctx.textAlign = 'left'; ctx.fillText(p.rotulo.toUpperCase(), m * 0.05, m * 0.05 + fsTitulo); }
      else ctx.fillText(p.rotulo.toUpperCase(), cx, Math.max(fsTitulo * 1.2, cy - R * 1.2));
    }
    if (p.coordenadas) {
      const az = (((aVarredura + Math.PI / 2) * 180 / Math.PI) % 360 + 360) % 360;
      const linha = 'AZ ' + az.toFixed(1).padStart(5, '0') + '°   ALC ' + p.alcance + ' km   CONTATOS ' + String(contatos).padStart(2, '0');
      const fs = m * 0.03;
      ctx.font = D.fonte(fs, mono);
      let x = cx, base;
      if (nosCantos && !setor) { ctx.textAlign = 'left'; x = m * 0.05; base = h - m * 0.05 - fs * 1.5; }
      else { ctx.textAlign = 'center'; base = Math.min(setor ? cy + fs * 2 : cy + R * 1.2 + fs, h - fs * 2.4); }
      ctx.fillStyle = D.rgba(cor, 0.85);
      if (nosCantos && !setor) {
        ctx.fillText('AZ ' + az.toFixed(1).padStart(5, '0') + '°', x, base - fs * 3);
        ctx.fillText('ALC ' + p.alcance + ' km', x, base - fs * 1.5);
        ctx.fillText('CONTATOS ' + String(contatos).padStart(2, '0'), x, base);
      } else ctx.fillText(linha, x, base);
      ctx.fillStyle = D.rgba(cor, 0.55);
      ctx.fillText('T+' + t.toFixed(1).replace('.', ',').padStart(4, '0') + ' s', x, base + fs * 1.5);
    }

    // ---- Acabamento ----
    if (p.linhasTela) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 2);
    }
    if (!tela.transparente) D.vinheta(ctx, tela, 0.55, '#000000');
  },
});
