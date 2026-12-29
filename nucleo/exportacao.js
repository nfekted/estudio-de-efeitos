// Exportação: PNG do quadro, vídeo (MP4 ou WebM via MediaRecorder) e sequência de PNGs em .zip.
(function (E) {
  'use strict';

  // ---------- Formatos de vídeo suportados ----------
  const CANDIDATOS = [
    { id: 'mp4', ext: 'mp4', rotulo: 'MP4 (H.264)', nota: 'Abre em qualquer editor e rede social.',
      mimes: ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4'] },
    { id: 'webm', ext: 'webm', rotulo: 'WebM (VP9)', nota: 'Formato aberto. Alguns editores (Premiere, iPhone) leem mal.',
      mimes: ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'] },
  ];

  function formatosVideo() {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return [];
    const r = [];
    for (const c of CANDIDATOS) {
      const mime = c.mimes.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } });
      if (mime) r.push({ id: c.id, ext: c.ext, rotulo: c.rotulo, nota: c.nota, mime });
    }
    return r;
  }

  // ---------- Utilidades ----------
  function baixar(blob, nome) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function canvasParaBlob(canvas, tipo) {
    return new Promise((ok, falha) => canvas.toBlob(b => (b ? ok(b) : falha(new Error('Falha ao gerar a imagem.'))), tipo || 'image/png'));
  }

  const esperar = ms => new Promise(ok => setTimeout(ok, Math.max(0, ms)));

  function totalQuadros(duracao, segurar, fps) {
    return Math.max(1, Math.round((duracao + (segurar || 0)) * fps) + 1);
  }

  // ---------- PNG ----------
  async function png({ renderizar, largura, altura, t, transparente }) {
    const c = E.desenho.criarCanvas(largura, altura);
    renderizar(c.getContext('2d'), largura, altura, t, { transparente });
    return canvasParaBlob(c);
  }

  // ---------- Vídeo ----------
  // Grava em tempo real: cada quadro é desenhado e enviado no instante certo.
  async function video({ renderizar, largura, altura, fps, duracao, segurar, formato, transparente, aoProgresso, cancelado }) {
    const c = E.desenho.criarCanvas(largura, altura);
    const ctx = c.getContext('2d', { alpha: true });
    const manual = typeof c.captureStream === 'function';
    if (!manual) throw new Error('Este navegador não grava vídeo a partir do canvas.');

    renderizar(ctx, largura, altura, 0, { transparente });
    const stream = c.captureStream(0);
    const trilha = stream.getVideoTracks()[0];
    const pedeQuadro = typeof trilha.requestFrame === 'function';
    let fluxo = stream;
    if (!pedeQuadro) { trilha.stop(); fluxo = c.captureStream(fps); }

    const bitrate = Math.round(Math.min(40e6, Math.max(6e6, largura * altura * fps * 0.18)));
    const rec = new MediaRecorder(fluxo, { mimeType: formato.mime, videoBitsPerSecond: bitrate });
    const pedacos = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) pedacos.push(e.data); };
    const parado = new Promise(ok => { rec.onstop = ok; });
    rec.start(500);

    const n = totalQuadros(duracao, segurar, fps);
    const intervalo = 1000 / fps;
    const inicio = performance.now();
    let atrasos = 0;
    for (let i = 0; i < n; i++) {
      if (cancelado && cancelado()) break;
      const t = Math.min(duracao, i / fps);
      renderizar(ctx, largura, altura, t, { transparente });
      if (pedeQuadro) trilha.requestFrame();
      aoProgresso && aoProgresso((i + 1) / n);
      const alvo = inicio + (i + 1) * intervalo;
      const agora = performance.now();
      if (agora > alvo + intervalo) atrasos++;
      await esperar(alvo - agora);
    }
    await esperar(intervalo * 2);
    rec.stop();
    await parado;
    fluxo.getTracks().forEach(tr => tr.stop());
    if (cancelado && cancelado()) return null;
    const blob = new Blob(pedacos, { type: formato.mime.split(';')[0] });
    blob.quadrosAtrasados = atrasos;
    return blob;
  }

  // ---------- Sequência de PNGs (.zip sem compressão, gerado aqui mesmo) ----------
  const TABELA_CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = TABELA_CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function criarZip() {
    const partes = [];
    const central = [];
    let deslocamento = 0;
    const agora = new Date();
    const hora = (agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1);
    const data = ((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate();

    return {
      adicionar(nome, bytes) {
        const nomeB = new TextEncoder().encode(nome);
        const crc = crc32(bytes);
        const loc = new DataView(new ArrayBuffer(30));
        loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true);
        loc.setUint16(8, 0, true); loc.setUint16(10, hora, true); loc.setUint16(12, data, true);
        loc.setUint32(14, crc, true); loc.setUint32(18, bytes.length, true); loc.setUint32(22, bytes.length, true);
        loc.setUint16(26, nomeB.length, true); loc.setUint16(28, 0, true);
        partes.push(loc.buffer, nomeB, bytes);

        const cen = new DataView(new ArrayBuffer(46));
        cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true);
        cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true); cen.setUint16(12, hora, true); cen.setUint16(14, data, true);
        cen.setUint32(16, crc, true); cen.setUint32(20, bytes.length, true); cen.setUint32(24, bytes.length, true);
        cen.setUint16(28, nomeB.length, true); cen.setUint32(42, deslocamento, true);
        central.push(cen.buffer, nomeB);
        deslocamento += 30 + nomeB.length + bytes.length;
      },
      gerar() {
        let tamCentral = 0;
        central.forEach(p => { tamCentral += p.byteLength; });
        const qtd = central.length / 2;
        const fim = new DataView(new ArrayBuffer(22));
        fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, qtd, true); fim.setUint16(10, qtd, true);
        fim.setUint32(12, tamCentral, true); fim.setUint32(16, deslocamento, true);
        return new Blob(partes.concat(central, [fim.buffer]), { type: 'application/zip' });
      },
    };
  }

  async function sequencia({ renderizar, largura, altura, fps, duracao, segurar, transparente, nome, aoProgresso, cancelado }) {
    const c = E.desenho.criarCanvas(largura, altura);
    const ctx = c.getContext('2d', { alpha: true });
    const zip = criarZip();
    const n = totalQuadros(duracao, segurar, fps);
    const digitos = Math.max(4, String(n).length);
    for (let i = 0; i < n; i++) {
      if (cancelado && cancelado()) return null;
      renderizar(ctx, largura, altura, Math.min(duracao, i / fps), { transparente });
      const blob = await canvasParaBlob(c);
      zip.adicionar(nome + '_' + String(i + 1).padStart(digitos, '0') + '.png', new Uint8Array(await blob.arrayBuffer()));
      aoProgresso && aoProgresso((i + 1) / n);
    }
    return zip.gerar();
  }

  E.exportacao = { formatosVideo, baixar, png, video, sequencia, totalQuadros };
})(window.Estudio);
