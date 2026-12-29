// Registro de efeitos. Cada arquivo em efeitos/ chama Estudio.registrar({...}).
window.Estudio = window.Estudio || {};

(function (E) {
  'use strict';

  const lista = [];
  const porId = {};
  const TIPOS = ['numero', 'inteiro', 'cor', 'texto', 'textoLongo', 'booleano', 'opcoes', 'lista', 'imagem'];

  function erro(msg) {
    console.error('[Estudio.registrar] ' + msg);
  }

  E.registrar = function (def) {
    if (!def || typeof def !== 'object') return erro('declaração inválida.');
    if (!def.id || !/^[a-z0-9-]+$/.test(def.id)) return erro('id ausente ou inválido (use letras minúsculas, números e hífen): ' + def.id);
    if (porId[def.id]) return erro('id repetido: ' + def.id);
    if (typeof def.desenhar !== 'function') return erro('o efeito "' + def.id + '" não tem a função desenhar.');

    def.nome = def.nome || def.id;
    def.descricao = def.descricao || '';
    def.duracao = def.duracao || 8;
    def.controles = def.controles || [];

    for (const c of def.controles) {
      if (c.secao) continue;
      if (!c.id) erro('controle sem id no efeito "' + def.id + '".');
      if (TIPOS.indexOf(c.tipo) < 0) erro('tipo de controle desconhecido "' + c.tipo + '" em "' + def.id + '.' + c.id + '".');
    }

    lista.push(def);
    porId[def.id] = def;
  };

  E.efeitos = function () { return lista.slice(); };
  E.efeito = function (id) { return porId[id] || null; };

  // Valor padrão de um controle (cópia, para listas não serem compartilhadas).
  E.padraoDoControle = function (c) {
    if (c.padrao !== undefined) return JSON.parse(JSON.stringify(c.padrao));
    switch (c.tipo) {
      case 'numero': case 'inteiro': return c.min !== undefined ? c.min : 0;
      case 'booleano': return false;
      case 'lista': return [];
      case 'imagem': return null;
      case 'cor': return 'tema:destaque';
      case 'opcoes': return E.opcoesDoControle(c)[0][0];
      default: return '';
    }
  };

  E.padroes = function (def) {
    const v = {};
    for (const c of def.controles) if (!c.secao) v[c.id] = E.padraoDoControle(c);
    return v;
  };

  // Aceita opcoes como { valor: 'Rótulo' } ou [['valor', 'Rótulo'], ...]. Devolve sempre a forma de lista.
  E.opcoesDoControle = function (c) {
    if (Array.isArray(c.opcoes)) return c.opcoes.map(o => Array.isArray(o) ? o : [o, String(o)]);
    return Object.keys(c.opcoes || {}).map(k => [k, c.opcoes[k]]);
  };
})(window.Estudio);
