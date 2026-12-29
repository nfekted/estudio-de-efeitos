// Compartilhamento: o estado vai depois do # da URL, que funciona igual em file:// e em site publicado.
(function (E) {
  'use strict';

  function paraBase64Url(texto) {
    const bytes = new TextEncoder().encode(texto);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function deBase64Url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  // Só guarda os parâmetros diferentes do padrão. Imagens enviadas não entram no link.
  function diferencas(def, valores) {
    const padroes = E.padroes(def);
    const r = {};
    def.controles.forEach(c => {
      if (c.secao || c.tipo === 'imagem') return;
      let v = valores[c.id];
      // Dentro de listas, os campos de imagem também ficam de fora.
      if (c.tipo === 'lista' && Array.isArray(v)) {
        const imagens = (c.itens || []).filter(s => s.tipo === 'imagem').map(s => s.id);
        if (imagens.length) v = v.map(item => { const n = Object.assign({}, item); imagens.forEach(id => { n[id] = null; }); return n; });
      }
      if (JSON.stringify(v) !== JSON.stringify(padroes[c.id])) r[c.id] = v;
    });
    return r;
  }

  /** estado: { efeito, semente, valores, duracao, largura, altura, fps, tema } */
  function codificar(estado) {
    const def = E.efeito(estado.efeito);
    const partes = [
      'e=' + encodeURIComponent(estado.efeito),
      's=' + encodeURIComponent(estado.semente),
      'd=' + estado.duracao,
      'r=' + estado.largura + 'x' + estado.altura,
      'q=' + estado.fps,
    ];
    const dif = diferencas(def, estado.valores);
    if (Object.keys(dif).length) partes.push('p=' + paraBase64Url(JSON.stringify(dif)));
    const tema = E.temas.normalizar(estado.tema);
    delete tema.id;
    partes.push('t=' + paraBase64Url(JSON.stringify(tema)));
    return '#' + partes.join('&');
  }

  // Devolve o estado lido do # (campos ausentes ficam undefined) ou null se não houver.
  function decodificar(hash) {
    if (!hash || hash.length < 2) return null;
    const mapa = {};
    hash.replace(/^#/, '').split('&').forEach(par => {
      const i = par.indexOf('=');
      if (i > 0) mapa[par.slice(0, i)] = par.slice(i + 1);
    });
    if (!mapa.e) return null;
    const r = { efeito: decodeURIComponent(mapa.e) };
    if (mapa.s) r.semente = decodeURIComponent(mapa.s);
    if (mapa.d) r.duracao = parseFloat(mapa.d);
    if (mapa.r) { const [w, h] = mapa.r.split('x').map(Number); if (w && h) { r.largura = w; r.altura = h; } }
    if (mapa.q) r.fps = parseInt(mapa.q, 10);
    try { if (mapa.p) r.valores = JSON.parse(deBase64Url(mapa.p)); } catch (e) { console.warn('Parâmetros do link inválidos.'); }
    try { if (mapa.t) r.tema = E.temas.normalizar(JSON.parse(deBase64Url(mapa.t))); } catch (e) { console.warn('Tema do link inválido.'); }
    return r;
  }

  function linkCompleto(estado) {
    return location.href.split('#')[0] + codificar(estado);
  }

  async function copiar(texto) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(texto); return true; }
    } catch (e) { /* tenta o método antigo */ }
    const ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  const arquivoLocal = () => location.protocol === 'file:';

  E.compartilhar = { codificar, decodificar, linkCompleto, copiar, arquivoLocal, paraBase64Url, deBase64Url };
})(window.Estudio);
