// Liga a interface ao núcleo. Carregado por último, depois de todos os efeitos.
(function (E) {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const el = E.el;
  const D = E.desenho;
  const LADO_LOGICO = 1080;      // o lado menor da tela vale sempre 1080 unidades no desenho
  const PREVIA_MAX = 1344;       // maior lado do canvas de prévia, em pixels

  const RESOLUCOES = [
    ['9:16 vertical', [[768, 1344, '768 × 1344 (4:7)'], [1080, 1920, '1080 × 1920 (Full HD)'], [720, 1280, '720 × 1280 (HD)']]],
    ['4:5 retrato', [[1080, 1350, '1080 × 1350']]],
    ['1:1 quadrado', [[1080, 1080, '1080 × 1080'], [1024, 1024, '1024 × 1024']]],
    ['16:9 horizontal', [[1920, 1080, '1920 × 1080 (Full HD)'], [1280, 720, '1280 × 720 (HD)'], [3840, 2160, '3840 × 2160 (4K)']]],
  ];

  const S = {
    efeito: null,
    semente: '',
    valores: {},       // por id de efeito
    duracoes: {},      // por id de efeito
    fps: 30,
    largura: 768,
    altura: 1344,
    tema: null,        // cópia de trabalho do tema
    temaId: 'escuro',
    temaModificado: false,
    guia: false,
    transparente: false,
    segurar: 0,
    formato: null,
    exportando: false,
  };
  E.temaAtual = () => S.tema;

  let painel = null;
  let fontesVersao = 0;
  let ultimoErro = '';

  // ---------- Estado derivado ----------
  function telaLogica() {
    const m = Math.min(S.largura, S.altura);
    return { largura: LADO_LOGICO * S.largura / m, altura: LADO_LOGICO * S.altura / m };
  }
  function duracao() { return S.duracoes[S.efeito.id] || S.efeito.duracao; }
  function valoresAtuais() { return S.valores[S.efeito.id]; }

  // Copia os valores trocando "tema:xxx" pela cor do tema (também dentro das listas).
  function parametros() {
    const v = valoresAtuais();
    const p = {};
    S.efeito.controles.forEach(c => {
      if (c.secao) return;
      let x = v[c.id];
      if (c.tipo === 'cor') x = E.temas.resolverCor(x, S.tema);
      else if (c.tipo === 'lista') {
        x = (x || []).map(item => {
          const n = Object.assign({}, item);
          (c.itens || []).forEach(sub => { if (sub.tipo === 'cor') n[sub.id] = E.temas.resolverCor(n[sub.id], S.tema); });
          return n;
        });
      }
      p[c.id] = x;
    });
    return p;
  }

  // ---------- Cena (preparar) em cache ----------
  let cacheChave = null, cacheCena = null;
  function obterCena(p, tela) {
    if (!S.efeito.preparar) return null;
    const chave = [S.efeito.id, S.semente, tela.largura.toFixed(2), tela.altura.toFixed(2), tela.duracao, fontesVersao,
      JSON.stringify(valoresAtuais(), (k, v) => (v instanceof HTMLImageElement ? v.src : v)), JSON.stringify(S.tema)].join('|');
    if (chave !== cacheChave) {
      cacheChave = chave;
      cacheCena = S.efeito.preparar({ p, rnd: E.aleatorio.criar(S.semente).filho('preparar'), tela, tema: S.tema, D });
    }
    return cacheCena;
  }

  // ---------- Renderização (prévia e exportação usam a mesma função) ----------
  function renderizar(ctx, pxL, pxA, t, opcoes) {
    const L = telaLogica();
    const escala = pxL / L.largura;
    const dur = duracao();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pxL, pxA);
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    const tela = {
      largura: L.largura, altura: L.altura, escala, duracao: dur, fps: S.fps,
      progresso: dur > 0 ? Math.min(1, t / dur) : 1,
      transparente: !!(opcoes && opcoes.transparente),
      vertical: L.altura > L.largura * 1.05, horizontal: L.largura > L.altura * 1.05,
    };
    ctx.save();
    try {
      const p = parametros();
      const cena = obterCena(p, { largura: tela.largura, altura: tela.altura, vertical: tela.vertical, horizontal: tela.horizontal, duracao: dur });
      S.efeito.desenhar({ ctx, t, p, cena, tela, tema: S.tema, rnd: E.aleatorio.criar(S.semente).filho('quadro'), D });
      ultimoErro = '';
    } catch (e) {
      ctx.restore(); ctx.save();
      ctx.setTransform(escala, 0, 0, escala, 0, 0);
      ctx.fillStyle = '#300'; ctx.fillRect(0, 0, tela.largura, tela.altura);
      ctx.fillStyle = '#f88'; ctx.font = D.fonte(30, 'IBM Plex Mono');
      D.textoQuebrado(ctx, 'Erro no efeito "' + S.efeito.id + '":\n' + e.message, 50, 120, tela.largura - 100, 40);
      if (ultimoErro !== e.message) { ultimoErro = e.message; console.error(e); }
    }
    ctx.restore();
  }

  // ---------- Prévia ----------
  const canvas = $('#previa');
  const ctxPrevia = canvas.getContext('2d');

  function ajustarCanvas() {
    const k = Math.min(1, PREVIA_MAX / Math.max(S.largura, S.altura));
    canvas.width = Math.round(S.largura * k);
    canvas.height = Math.round(S.altura * k);
    encaixarPrevia();
    relogio.pedirDesenho();
  }
  function encaixarPrevia() {
    const area = $('#previa-area');
    const w = area.clientWidth - 24, h = area.clientHeight - 24;
    const k = Math.min(w / S.largura, h / S.altura);
    canvas.style.width = Math.max(50, Math.floor(S.largura * k)) + 'px';
    canvas.style.height = Math.max(50, Math.floor(S.altura * k)) + 'px';
  }

  function desenharGuia(ctx, w, h) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(255, 60, 60, 0.18)';
    ctx.strokeStyle = 'rgba(255, 90, 90, 0.9)';
    ctx.lineWidth = Math.max(1, w / 500);
    ctx.setLineDash([w / 80, w / 120]);
    let seguro;
    if (h > w * 1.2) {
      // Vertical: topo (nome, legenda curta), base (legenda, botões) e lateral direita (ícones).
      const topo = h * 0.11, base = h * 0.22, dir = w * 0.15;
      ctx.fillRect(0, 0, w, topo);
      ctx.fillRect(0, h - base, w, base);
      ctx.fillRect(w - dir, topo, dir, h - topo - base);
      seguro = [w * 0.04, topo, w - dir - w * 0.04, h - topo - base];
    } else {
      const m = Math.min(w, h) * 0.05;
      seguro = [m, m, w - 2 * m, h - 2 * m];
    }
    ctx.strokeRect(seguro[0], seguro[1], seguro[2], seguro[3]);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 120, 120, 0.95)';
    ctx.font = '600 ' + Math.round(w / 40) + 'px system-ui, sans-serif';
    ctx.fillText('área segura', seguro[0] + 8, seguro[1] + Math.round(w / 40) + 6);
    ctx.restore();
  }

  function aoQuadro(t) {
    renderizar(ctxPrevia, canvas.width, canvas.height, t, { transparente: S.transparente });
    if (S.guia) desenharGuia(ctxPrevia, canvas.width, canvas.height);
    const dur = duracao();
    if (!arrastandoTempo) $('#tempo').value = Math.round((t / dur) * 1000);
    $('#tempo-texto').textContent = t.toFixed(1).replace('.', ',') + ' / ' + dur.toFixed(1).replace('.', ',') + ' s';
    $('#btn-tocar').textContent = relogio.tocando ? '❚❚' : '▶';
    $('#btn-tocar').title = relogio.tocando ? 'Pausar (espaço)' : 'Reproduzir (espaço)';
  }

  const relogio = E.animacao.criarRelogio(t => { if (S.efeito) aoQuadro(t); });
  let arrastandoTempo = false;

  // ---------- Avisos ----------
  let timerAviso = null;
  function avisar(texto, tipo) {
    const a = $('#aviso');
    a.textContent = texto;
    a.className = 'aviso visivel ' + (tipo || '');
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => { a.className = 'aviso'; }, tipo === 'alerta' ? 7000 : 3500);
  }

  // ---------- Efeitos ----------
  function montarLista() {
    const ul = $('#lista-efeitos');
    ul.innerHTML = '';
    E.efeitos().forEach(def => {
      const li = el('li', {}, [el('button', { type: 'button', 'data-id': def.id, onclick: () => escolherEfeito(def.id) }, [
        el('strong', { text: def.nome }), el('span', { text: def.descricao }),
      ])]);
      ul.appendChild(li);
    });
  }

  function escolherEfeito(id, manterTempo) {
    const def = E.efeito(id) || E.efeitos()[0];
    if (!def) return;
    S.efeito = def;
    if (!S.valores[def.id]) S.valores[def.id] = E.padroes(def);
    document.querySelectorAll('#lista-efeitos button').forEach(b => b.classList.toggle('ativo', b.dataset.id === def.id));
    $('#titulo-efeito').textContent = def.nome;
    $('#desc-efeito').textContent = def.descricao;
    painel = E.controles.montar($('#controles-efeito'), def, S.valores[def.id], () => relogio.pedirDesenho());
    $('#duracao').value = duracao();
    relogio.definirDuracao(duracao());
    atualizarNome();
    atualizarExportInfo();
    if (!manterTempo) { relogio.reiniciar(); relogio.tocar(); }
  }

  // ---------- Semente ----------
  function definirSemente(s) {
    S.semente = String(s || '').trim() || E.aleatorio.novaSemente();
    $('#semente').value = S.semente;
    atualizarNome();
    relogio.pedirDesenho();
  }

  // ---------- Nome do arquivo ----------
  const limparNome = s => String(s).trim().replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-').slice(0, 80);
  function nomeAutomatico() { return limparNome(S.efeito.id + '-' + S.semente); }
  function nomeArquivo() { return limparNome($('#nome-arquivo').value) || nomeAutomatico(); }
  function atualizarNome() { if (S.efeito) $('#nome-arquivo').placeholder = nomeAutomatico(); }

  // ---------- Resolução ----------
  function montarResolucoes() {
    const sel = $('#resolucao');
    RESOLUCOES.forEach(([grupo, itens]) => {
      const og = el('optgroup', { label: grupo });
      itens.forEach(([w, h, r]) => og.appendChild(el('option', { value: w + 'x' + h, text: r })));
      sel.appendChild(og);
    });
    sel.appendChild(el('option', { value: 'livre', text: 'Personalizado…' }));
    sel.addEventListener('change', () => {
      const livre = sel.value === 'livre';
      $('#res-livre').hidden = !livre;
      if (livre) { $('#res-l').value = S.largura; $('#res-a').value = S.altura; return; }
      const [w, h] = sel.value.split('x').map(Number);
      definirResolucao(w, h);
    });
    const aplicarLivre = () => {
      const w = Math.round(Math.min(4096, Math.max(64, +$('#res-l').value || 0)));
      const h = Math.round(Math.min(4096, Math.max(64, +$('#res-a').value || 0)));
      $('#res-l').value = w; $('#res-a').value = h;
      definirResolucao(w, h);
    };
    $('#res-l').addEventListener('change', aplicarLivre);
    $('#res-a').addEventListener('change', aplicarLivre);
  }
  function definirResolucao(w, h) {
    S.largura = w; S.altura = h;
    const sel = $('#resolucao');
    const v = w + 'x' + h;
    if (sel.querySelector('option[value="' + v + '"]')) { sel.value = v; $('#res-livre').hidden = true; }
    else { sel.value = 'livre'; $('#res-livre').hidden = false; $('#res-l').value = w; $('#res-a').value = h; }
    ajustarCanvas();
    atualizarExportInfo();
  }

  // ---------- Temas ----------
  const copia = o => JSON.parse(JSON.stringify(o));

  function montarTemas(selecionado) {
    const sel = $('#tema');
    sel.innerHTML = '';
    const lista = E.temas.listar();
    const embut = el('optgroup', { label: 'Embutidos' }), meus = el('optgroup', { label: 'Salvos neste navegador' });
    lista.forEach(t => (t.embutido ? embut : meus).appendChild(el('option', { value: t.id, text: t.nome })));
    sel.appendChild(embut);
    if (meus.children.length) sel.appendChild(meus);
    if (selecionado === '__link') sel.appendChild(el('option', { value: '__link', text: 'Do link (não salvo)' }));
    sel.value = selecionado;
    atualizarBotoesTema();
  }

  function aplicarTema(tema, id) {
    S.tema = copia(tema);
    S.temaId = id;
    S.temaModificado = false;
    if (id !== '__link') try { localStorage.setItem('estudio-efeitos:tema-atual', id); } catch (e) { /* sem armazenamento */ }
    montarEditorTema();
    temaMudou();
  }

  function temaMudou() {
    document.documentElement.style.setProperty('--previa-fundo', S.tema.cores.fundo);
    if (painel) painel.sincronizarCores();
    $('#tema-estado').textContent = S.temaModificado ? 'Alterado. Salve para manter.' : '';
    atualizarBotoesTema();
    relogio.pedirDesenho();
  }

  function atualizarBotoesTema() {
    const t = E.temas.obter(S.temaId);
    const doUsuario = !!t && !t.embutido;
    $('#tema-salvar').disabled = !doUsuario || !S.temaModificado;
    $('#tema-excluir').disabled = !doUsuario;
  }

  function montarEditorTema() {
    const box = $('#tema-editor');
    box.innerHTML = '';
    for (const k in E.temas.PAPEIS) {
      const inp = el('input', { type: 'color', value: S.tema.cores[k] });
      inp.addEventListener('input', () => { S.tema.cores[k] = inp.value; S.temaModificado = true; temaMudou(); });
      box.appendChild(el('label', { class: 'tema-cor' }, [inp, document.createTextNode(E.temas.PAPEIS[k])]));
    }
    for (const k in E.temas.PAPEIS_FONTE) {
      const sel = el('select');
      Object.keys(D.FONTES).forEach(f => sel.appendChild(el('option', { value: f, text: f })));
      if (!D.FONTES[S.tema.fontes[k]]) sel.appendChild(el('option', { value: S.tema.fontes[k], text: S.tema.fontes[k] }));
      sel.value = S.tema.fontes[k];
      sel.addEventListener('change', () => { S.tema.fontes[k] = sel.value; S.temaModificado = true; temaMudou(); });
      box.appendChild(el('label', { class: 'tema-fonte' }, [document.createTextNode(E.temas.PAPEIS_FONTE[k]), sel]));
    }
  }

  function ligarTemas() {
    $('#tema').addEventListener('change', e => {
      const t = E.temas.obter(e.target.value);
      if (t) aplicarTema(t, t.id);
    });
    $('#tema-novo').addEventListener('click', () => {
      const nome = prompt('Nome do novo tema:', S.tema.nome + ' (cópia)');
      if (!nome) return;
      const salvo = E.temas.salvar(Object.assign(copia(S.tema), { id: '', nome }));
      montarTemas(salvo.id); aplicarTema(salvo, salvo.id);
      avisar('Tema "' + nome + '" salvo neste navegador.');
    });
    $('#tema-salvar').addEventListener('click', () => {
      E.temas.salvar(Object.assign(copia(S.tema), { id: S.temaId }));
      S.temaModificado = false; temaMudou();
      avisar('Tema atualizado.');
    });
    $('#tema-excluir').addEventListener('click', () => {
      if (!confirm('Excluir o tema "' + S.tema.nome + '"?')) return;
      E.temas.excluir(S.temaId);
      montarTemas('escuro'); aplicarTema(E.temas.obter('escuro'), 'escuro');
    });
    $('#tema-exportar').addEventListener('click', () => {
      const blob = new Blob([E.temas.exportar(S.tema)], { type: 'application/json' });
      E.exportacao.baixar(blob, 'tema-' + limparNome(S.tema.nome).toLowerCase() + '.json');
    });
    $('#tema-importar').addEventListener('click', () => $('#tema-arquivo').click());
    $('#tema-arquivo').addEventListener('change', async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const salvos = E.temas.importar(await f.text());
        const ultimo = salvos[salvos.length - 1];
        montarTemas(ultimo.id); aplicarTema(ultimo, ultimo.id);
        avisar(salvos.length === 1 ? 'Tema "' + ultimo.nome + '" importado.' : salvos.length + ' temas importados.');
      } catch (err) {
        avisar('Não foi possível ler o arquivo: ' + err.message, 'alerta');
      }
    });
  }

  // ---------- Exportação ----------
  const formatos = E.exportacao.formatosVideo();

  function montarFormatos() {
    const sel = $('#formato');
    if (!formatos.length) {
      sel.appendChild(el('option', { text: 'Indisponível neste navegador' }));
      sel.disabled = true;
      $('#btn-video').disabled = true;
    }
    formatos.forEach(f => sel.appendChild(el('option', { value: f.id, text: f.rotulo })));
    S.formato = formatos[0] || null;
    sel.addEventListener('change', () => { S.formato = formatos.find(f => f.id === sel.value); atualizarExportInfo(); });
  }

  function atualizarExportInfo() {
    const notas = [];
    if (S.formato) notas.push('O vídeo será gerado em ' + S.formato.rotulo + '. ' + S.formato.nota);
    else notas.push('Este navegador não grava vídeo do canvas. Use a sequência de PNGs.');
    if (S.transparente) {
      if (S.formato && S.formato.id === 'mp4') notas.push('MP4 não tem transparência: o vídeo sai com fundo.');
      else if (S.formato) notas.push('Transparência em WebM é experimental e depende do navegador e do editor. Para garantir, use a sequência de PNGs.');
    }
    const n = E.exportacao.totalQuadros(duracao(), S.segurar, S.fps);
    notas.push('Sequência: ' + n + ' PNGs de ' + S.largura + '×' + S.altura + '.');
    $('#export-info').textContent = notas.join(' ');
  }

  let cancelar = false;
  async function executarExportacao(tipo) {
    if (S.exportando) return;
    S.exportando = true;
    cancelar = false;
    relogio.pausar();
    document.body.classList.add('exportando');
    const barra = $('#progresso');
    barra.value = 0;
    const nome = nomeArquivo();
    const base = {
      renderizar, largura: S.largura, altura: S.altura, fps: S.fps, duracao: duracao(), segurar: S.segurar,
      transparente: S.transparente, aoProgresso: v => { barra.value = v; }, cancelado: () => cancelar,
    };
    try {
      if (tipo === 'png') {
        const blob = await E.exportacao.png(Object.assign(base, { t: relogio.t }));
        E.exportacao.baixar(blob, nome + '.png');
      } else if (tipo === 'video') {
        const transp = S.transparente && S.formato.id === 'webm';
        $('#export-estado').textContent = 'Gravando em tempo real (' + (duracao() + S.segurar).toFixed(1) + ' s). Mantenha esta aba visível.';
        const blob = await E.exportacao.video(Object.assign(base, { formato: S.formato, transparente: transp }));
        if (blob) {
          E.exportacao.baixar(blob, nome + '.' + S.formato.ext);
          if (blob.quadrosAtrasados > 2) avisar('O computador não acompanhou a gravação em ' + blob.quadrosAtrasados + ' quadros. Se o vídeo ficar irregular, tente uma resolução menor ou a sequência de PNGs.', 'alerta');
        }
      } else if (tipo === 'zip') {
        $('#export-estado').textContent = 'Gerando quadros…';
        const blob = await E.exportacao.sequencia(Object.assign(base, { nome }));
        if (blob) E.exportacao.baixar(blob, nome + '.zip');
      }
      if (cancelar) avisar('Exportação cancelada.');
    } catch (e) {
      console.error(e);
      avisar('Falha na exportação: ' + e.message, 'alerta');
    }
    $('#export-estado').textContent = '';
    document.body.classList.remove('exportando');
    S.exportando = false;
    relogio.pedirDesenho();
  }

  // ---------- Compartilhar ----------
  function estadoParaLink() {
    return {
      efeito: S.efeito.id, semente: S.semente, valores: valoresAtuais(), duracao: duracao(),
      largura: S.largura, altura: S.altura, fps: S.fps, tema: S.tema,
    };
  }

  async function compartilhar() {
    const link = E.compartilhar.linkCompleto(estadoParaLink());
    const ok = await E.compartilhar.copiar(link);
    if (!ok) { prompt('Copie o link:', link); return; }
    if (E.compartilhar.arquivoLocal()) avisar('Link copiado. Como a página foi aberta como arquivo, o link só funciona neste computador.', 'alerta');
    else avisar('Link copiado.');
  }

  // ---------- Fontes ----------
  function carregarFontes() {
    if (!document.fonts || !document.fonts.load) return;
    const pedidos = ['400 20px "Special Elite"', '400 20px "IBM Plex Mono"', '700 20px "IBM Plex Mono"', '400 20px "Oswald"', '700 20px "Oswald"']
      .map(f => document.fonts.load(f).catch(() => null));
    Promise.all(pedidos).then(() => { fontesVersao++; relogio.pedirDesenho(); });
  }

  // ---------- Inicialização ----------
  function iniciar() {
    if (!E.efeitos().length) { avisar('Nenhum efeito registrado.', 'alerta'); return; }
    montarLista();
    montarResolucoes();
    montarFormatos();
    ligarTemas();

    // Estado vindo do link, se houver.
    const doLink = E.compartilhar.decodificar(location.hash);
    let temaId = 'escuro';
    try { temaId = localStorage.getItem('estudio-efeitos:tema-atual') || 'escuro'; } catch (e) { /* sem armazenamento */ }
    if (!E.temas.obter(temaId)) temaId = 'escuro';

    if (doLink && E.efeito(doLink.efeito)) {
      const def = E.efeito(doLink.efeito);
      S.valores[def.id] = Object.assign(E.padroes(def), doLink.valores || {});
      if (doLink.duracao > 0) S.duracoes[def.id] = Math.min(120, doLink.duracao);
      if (doLink.fps) S.fps = [24, 30, 60].indexOf(doLink.fps) >= 0 ? doLink.fps : 30;
      if (doLink.largura) { S.largura = Math.min(4096, Math.max(64, doLink.largura)); S.altura = Math.min(4096, Math.max(64, doLink.altura)); }
      definirSemente(doLink.semente);
      if (doLink.tema) { montarTemas('__link'); aplicarTema(doLink.tema, '__link'); }
      else { montarTemas(temaId); aplicarTema(E.temas.obter(temaId), temaId); }
      escolherEfeito(def.id);
    } else {
      if (doLink) avisar('O efeito do link não existe nesta versão.', 'alerta');
      definirSemente('');
      montarTemas(temaId);
      aplicarTema(E.temas.obter(temaId), temaId);
      escolherEfeito(E.efeitos()[0].id);
    }
    $('#fps').value = S.fps;
    definirResolucao(S.largura, S.altura);

    // Controles gerais.
    $('#semente').addEventListener('change', e => definirSemente(e.target.value));
    $('#btn-sortear').addEventListener('click', () => { definirSemente(''); relogio.reiniciar(); relogio.tocar(); });
    $('#btn-padroes').addEventListener('click', () => {
      S.valores[S.efeito.id] = E.padroes(S.efeito);
      delete S.duracoes[S.efeito.id];
      escolherEfeito(S.efeito.id, true);
    });
    $('#duracao').addEventListener('change', e => {
      const d = Math.min(120, Math.max(1, parseFloat(String(e.target.value).replace(',', '.')) || S.efeito.duracao));
      e.target.value = d;
      S.duracoes[S.efeito.id] = d;
      relogio.definirDuracao(d);
      atualizarExportInfo();
    });
    $('#fps').addEventListener('change', e => { S.fps = +e.target.value; atualizarExportInfo(); });
    $('#guia').addEventListener('change', e => { S.guia = e.target.checked; relogio.pedirDesenho(); });
    $('#transparente').addEventListener('change', e => {
      S.transparente = e.target.checked;
      canvas.classList.toggle('xadrez', S.transparente);
      atualizarExportInfo(); relogio.pedirDesenho();
    });
    $('#segurar').addEventListener('change', e => {
      S.segurar = Math.min(30, Math.max(0, parseFloat(String(e.target.value).replace(',', '.')) || 0));
      e.target.value = S.segurar;
      atualizarExportInfo();
    });

    // Transporte.
    $('#btn-tocar').addEventListener('click', () => relogio.alternar());
    $('#btn-reiniciar').addEventListener('click', () => { relogio.reiniciar(); relogio.tocar(); });
    const tempo = $('#tempo');
    tempo.addEventListener('input', () => { arrastandoTempo = true; relogio.pausar(); relogio.buscar(tempo.value / 1000 * duracao()); });
    tempo.addEventListener('change', () => { arrastandoTempo = false; });

    // Exportação e compartilhamento.
    $('#btn-png').addEventListener('click', () => executarExportacao('png'));
    $('#btn-video').addEventListener('click', () => executarExportacao('video'));
    $('#btn-zip').addEventListener('click', () => executarExportacao('zip'));
    $('#btn-cancelar').addEventListener('click', () => { cancelar = true; });
    $('#btn-link').addEventListener('click', compartilhar);
    const avisoLocal = $('#aviso-local');
    if (avisoLocal) avisoLocal.hidden = !E.compartilhar.arquivoLocal();

    // Atalhos (ignorados enquanto se digita).
    document.addEventListener('keydown', e => {
      const alvo = e.target.tagName;
      if (alvo === 'INPUT' || alvo === 'TEXTAREA' || alvo === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey || S.exportando) return;
      if (e.code === 'Space') { e.preventDefault(); relogio.alternar(); }
      else if (e.key === 'r' || e.key === 'R') { relogio.reiniciar(); relogio.tocar(); }
      else if (e.key === 's' || e.key === 'S') { definirSemente(''); relogio.reiniciar(); relogio.tocar(); }
    });

    if (window.ResizeObserver) new ResizeObserver(encaixarPrevia).observe($('#previa-area'));
    else window.addEventListener('resize', encaixarPrevia);
    atualizarExportInfo();
    carregarFontes();
  }

  iniciar();
})(window.Estudio);
