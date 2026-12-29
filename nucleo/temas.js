// Temas: cores e fontes. Dois embutidos + temas salvos no navegador (localStorage), com importar/exportar JSON.
(function (E) {
  'use strict';

  const CHAVE = 'estudio-efeitos:temas';

  // Papéis de cor que todo tema tem. Os controles de cor podem apontar para eles ("tema:destaque").
  const PAPEIS = {
    fundo: 'Fundo',
    superficie: 'Superfície',
    texto: 'Texto',
    textoSuave: 'Texto suave',
    destaque: 'Destaque',
    secundaria: 'Secundária',
    alerta: 'Alerta',
  };
  const PAPEIS_FONTE = { titulo: 'Fonte dos títulos', texto: 'Fonte do texto', mono: 'Fonte monoespaçada' };

  const EMBUTIDOS = [
    {
      id: 'neutro', nome: 'Neutro', embutido: true,
      cores: { fundo: '#efede8', superficie: '#ffffff', texto: '#1e1e1e', textoSuave: '#6e6e6e', destaque: '#2f62c8', secundaria: '#9a9a9a', alerta: '#c2362b' },
      fontes: { titulo: 'Oswald', texto: 'Sistema sem serifa', mono: 'IBM Plex Mono' },
    },
    {
      id: 'escuro', nome: 'Escuro', embutido: true,
      cores: { fundo: '#121212', superficie: '#1e1e1e', texto: '#ececec', textoSuave: '#8c8c8c', destaque: '#d9b44a', secundaria: '#56636b', alerta: '#d0473a' },
      fontes: { titulo: 'Oswald', texto: 'IBM Plex Mono', mono: 'IBM Plex Mono' },
    },
  ];

  function lerSalvos() {
    try { return JSON.parse(localStorage.getItem(CHAVE)) || []; }
    catch (e) { return []; }
  }
  function gravarSalvos(lista) {
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); return true; }
    catch (e) { return false; }
  }

  const copia = o => JSON.parse(JSON.stringify(o));
  const corValida = v => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

  // Completa e limpa um tema vindo de fora (JSON importado ou link).
  function normalizar(t) {
    const base = EMBUTIDOS[0];
    const r = { id: t && t.id ? String(t.id) : '', nome: (t && t.nome ? String(t.nome) : 'Tema').slice(0, 60), cores: {}, fontes: {} };
    for (const k in PAPEIS) r.cores[k] = t && t.cores && corValida(t.cores[k]) ? t.cores[k].toLowerCase() : base.cores[k];
    for (const k in PAPEIS_FONTE) {
      const f = t && t.fontes && t.fontes[k];
      r.fontes[k] = typeof f === 'string' && f.length < 60 ? f : base.fontes[k];
    }
    return r;
  }

  function listar() { return EMBUTIDOS.map(copia).concat(lerSalvos()); }
  function obter(id) { return listar().find(t => t.id === id) || null; }

  function salvar(tema) {
    const t = normalizar(tema);
    if (!t.id || t.id === 'neutro' || t.id === 'escuro' || t.embutido) t.id = 'tema-' + Date.now().toString(36);
    const lista = lerSalvos().filter(x => x.id !== t.id);
    lista.push(t);
    gravarSalvos(lista);
    return t;
  }

  function excluir(id) { gravarSalvos(lerSalvos().filter(t => t.id !== id)); }

  function exportar(tema) {
    const t = normalizar(tema);
    delete t.id;
    return JSON.stringify(t, null, 2);
  }

  // Aceita um tema ou uma lista de temas. Salva todos e devolve os salvos.
  function importar(texto) {
    const dados = JSON.parse(texto);
    const lista = Array.isArray(dados) ? dados : [dados];
    return lista.map(t => { const n = normalizar(t); n.id = ''; return salvar(n); });
  }

  // Resolve "tema:destaque" -> cor do tema; cores "#rrggbb" passam direto.
  function resolverCor(valor, tema) {
    if (typeof valor === 'string' && valor.indexOf('tema:') === 0) return tema.cores[valor.slice(5)] || tema.cores.destaque;
    return valor;
  }

  E.temas = { PAPEIS, PAPEIS_FONTE, listar, obter, salvar, excluir, exportar, importar, normalizar, resolverCor };
})(window.Estudio);
