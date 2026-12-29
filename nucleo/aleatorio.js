// Gerador aleatório com semente (texto livre). Mesmo texto = mesma sequência, em qualquer navegador.
(function (E) {
  'use strict';

  // Hash de texto em 4 inteiros de 32 bits (cyrb128).
  function hash128(str) {
    let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
    for (let i = 0; i < str.length; i++) {
      const k = str.charCodeAt(i);
      h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
      h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
      h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
      h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
    }
    h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
    h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
    h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
    h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
    h1 ^= (h2 ^ h3 ^ h4); h2 ^= h1; h3 ^= h1; h4 ^= h1;
    return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
  }

  // Gerador sfc32: rápido e com boa distribuição.
  function sfc32(a, b, c, d) {
    return function () {
      a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
      let t = (a + b) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      d = (d + 1) | 0;
      t = (t + d) | 0;
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  }

  /**
   * Cria um gerador. Uso: const rnd = criar('abc'); rnd() -> [0, 1)
   * rnd.filho('nome') cria um gerador independente: sortear mais coisas numa parte
   * do efeito não muda o que foi sorteado nas outras.
   */
  function criar(semente) {
    const s = String(semente);
    const h = hash128(s);
    const g = sfc32(h[0], h[1], h[2], h[3]);
    for (let i = 0; i < 15; i++) g();

    const rnd = function () { return g(); };
    rnd.semente = s;
    rnd.entre = (a, b) => a + (b - a) * g();
    rnd.inteiro = (a, b) => Math.floor(a + (b - a + 1) * g()); // inclui a e b
    rnd.escolher = arr => arr[Math.floor(g() * arr.length)];
    rnd.chance = p => g() < p;
    rnd.sinal = () => (g() < 0.5 ? -1 : 1);
    rnd.normal = (media = 0, desvio = 1) => {
      const u = 1 - g(), v = g();
      return media + desvio * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    rnd.embaralhar = arr => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(g() * (i + 1));
        const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    };
    rnd.filho = nome => criar(s + '/' + nome);
    return rnd;
  }

  // Sorteia uma semente nova para a interface. É o único uso de Math.random e fica fora do desenho.
  function novaSemente() {
    const alfabeto = 'abcdefghjkmnpqrstuvwxyz23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += alfabeto[Math.floor(Math.random() * alfabeto.length)];
    return s;
  }

  E.aleatorio = { criar, novaSemente, hash: str => hash128(String(str))[0] };
})(window.Estudio);
