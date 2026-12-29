// Relógio da prévia: o desenho depende do tempo (segundos), nunca da contagem de quadros.
(function (E) {
  'use strict';

  function criarRelogio(aoQuadro) {
    const r = {
      t: 0,
      duracao: 8,
      tocando: false,
      sujo: true,
    };
    let ultimo = null;

    r.tocar = function () {
      if (r.t >= r.duracao) r.t = 0; // no fim, tocar recomeça
      r.tocando = true;
      ultimo = null;
    };
    r.pausar = function () { r.tocando = false; r.sujo = true; };
    r.alternar = function () { r.tocando ? r.pausar() : r.tocar(); };
    r.reiniciar = function () { r.t = 0; r.sujo = true; ultimo = null; };
    r.buscar = function (t) { r.t = Math.max(0, Math.min(r.duracao, t)); r.sujo = true; };
    r.definirDuracao = function (d) { r.duracao = d; if (r.t > d) r.t = d; r.sujo = true; };
    r.pedirDesenho = function () { r.sujo = true; };

    function passo(agora) {
      if (r.tocando) {
        if (ultimo !== null) r.t += Math.min(0.1, (agora - ultimo) / 1000);
        ultimo = agora;
        if (r.t >= r.duracao) { r.t = r.duracao; r.tocando = false; } // para no último quadro
        r.sujo = true;
      }
      if (r.sujo) { r.sujo = false; aoQuadro(r.t); }
      requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
    return r;
  }

  E.animacao = { criarRelogio };
})(window.Estudio);
