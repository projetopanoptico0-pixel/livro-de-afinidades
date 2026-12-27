/*
 * Gravador de GIF89a.
 *
 * Feito sob medida para arte em pixel: monta uma paleta única com as cores
 * exatas do desenho (sem pontilhado) e, de um quadro para o outro, grava só o
 * que mudou. Roda em um worker criado a partir deste mesmo arquivo, sem script
 * auxiliar para configurar; se o navegador recusar o worker, roda na página.
 */
(function (L) {
  'use strict';

  /* Esta função é autossuficiente: o texto dela vira o código do worker. */
  function codificador() {
    let w = 0, h = 0, atraso = 8, contagem = null, vista = null, paleta = null, indices = null, anterior = null;
    let saida = null, tam = 0;
    const TRANSP = 255;

    function garantir(n) {
      if (tam + n <= saida.length) return;
      const s = new Uint8Array(Math.max(saida.length * 2, tam + n)); s.set(saida.subarray(0, tam)); saida = s;
    }
    const u8 = (v) => { garantir(1); saida[tam++] = v; };
    const u16 = (v) => { u8(v & 255); u8((v >> 8) & 255); };
    const txt = (s) => { for (let i = 0; i < s.length; i++) u8(s.charCodeAt(i)); };

    function iniciar(op) {
      w = op.w; h = op.h; atraso = op.atraso;
      contagem = new Map(); vista = null; paleta = null; anterior = null;
      saida = new Uint8Array(1 << 20); tam = 0;
    }

    /* 1ª passada: conta as cores, olhando só os pixels que mudaram. */
    function contar(buffer) {
      const d = new Uint32Array(buffer);
      let cor = -1, n = 0;
      for (let i = 0; i < d.length; i++) {
        const c = d[i] & 0xffffff;
        if (vista) { if (vista[i] === d[i]) continue; }
        if (c === cor) { n++; continue; }
        if (n) contagem.set(cor, (contagem.get(cor) || 0) + n);
        cor = c; n = 1;
      }
      if (n) contagem.set(cor, (contagem.get(cor) || 0) + n);
      vista = d;
    }

    function fecharPaleta() {
      const todas = Array.from(contagem.entries()).sort((a, b) => b[1] - a[1]);
      let cores;
      if (todas.length <= 255) cores = todas.map(e => e[0]);
      else {
        // as cores mais usadas ficam exatas; as demais são reunidas por proximidade
        const EXATAS = 140;
        cores = todas.slice(0, EXATAS).map(e => e[0]);
        let caixas = [todas.slice(EXATAS).map(([c, n]) => [c & 255, (c >> 8) & 255, (c >> 16) & 255, Math.sqrt(n)])];
        while (caixas.length < 255 - EXATAS) {
          let alvo = -1, maior = 0, eixo = 0;
          caixas.forEach((cx, i) => {
            if (cx.length < 2) return;
            for (let k = 0; k < 3; k++) {
              let a = 255, b = 0, p = 0;
              for (const v of cx) { if (v[k] < a) a = v[k]; if (v[k] > b) b = v[k]; p += v[3]; }
              const nota = (b - a) * Math.pow(p, 0.35);
              if (nota > maior) { maior = nota; alvo = i; eixo = k; }
            }
          });
          if (alvo < 0) break;
          const cx = caixas[alvo].sort((a, b) => a[eixo] - b[eixo]);
          let total = 0; for (const v of cx) total += v[3];
          let soma = 0, corte = 1;
          for (let i = 0; i < cx.length - 1; i++) { soma += cx[i][3]; corte = i + 1; if (soma >= total / 2) break; }
          caixas.splice(alvo, 1, cx.slice(0, corte), cx.slice(corte));
        }
        for (const cx of caixas) {
          let r = 0, g = 0, b = 0, p = 0;
          for (const v of cx) { r += v[0] * v[3]; g += v[1] * v[3]; b += v[2] * v[3]; p += v[3]; }
          if (p) cores.push(Math.round(r / p) | (Math.round(g / p) << 8) | (Math.round(b / p) << 16));
        }
      }
      paleta = cores; indices = new Map();
      cores.forEach((c, i) => { if (!indices.has(c)) indices.set(c, i); });
      vista = null; contagem = null;

      txt('GIF89a'); u16(w); u16(h); u8(0xf7); u8(TRANSP); u8(0);
      for (let i = 0; i < 256; i++) { const c = paleta[i] || 0; u8(c & 255); u8((c >> 8) & 255); u8((c >> 16) & 255); }
      u8(0x21); u8(0xff); u8(11); txt('NETSCAPE2.0'); u8(3); u8(1); u16(0); u8(0);
    }

    function indiceDe(c) {
      let v = indices.get(c);
      if (v !== undefined) return v;
      const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
      let melhor = 1e9; v = 0;
      for (let i = 0; i < paleta.length; i++) {
        const p = paleta[i], dr = (p & 255) - r, dg = ((p >> 8) & 255) - g, db = ((p >> 16) & 255) - b;
        const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (d < melhor) { melhor = d; v = i; }
      }
      indices.set(c, v);
      return v;
    }

    /* 2ª passada: grava o quadro, com transparência onde nada mudou. */
    function quadro(buffer) {
      if (!paleta) fecharPaleta();
      const d = new Uint32Array(buffer), ind = new Uint8Array(w * h);
      let uc = -1, ui = 0;
      for (let i = 0; i < d.length; i++) { const c = d[i] & 0xffffff; if (c !== uc) { uc = c; ui = indiceDe(c); } ind[i] = ui; }
      let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1;
      if (anterior) {
        x0 = w; y0 = h; x1 = -1; y1 = -1;
        for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (ind[i] !== anterior[i]) {
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        if (x1 < 0) { x0 = y0 = x1 = y1 = 0; }
      }
      const lw = x1 - x0 + 1, lh = y1 - y0 + 1, px = new Uint8Array(lw * lh);
      for (let y = 0, k = 0; y < lh; y++) for (let x = 0, i = (y0 + y) * w + x0; x < lw; x++, i++, k++) {
        px[k] = anterior && anterior[i] === ind[i] ? TRANSP : ind[i];
      }
      u8(0x21); u8(0xf9); u8(4); u8((1 << 2) | (anterior ? 1 : 0)); u16(atraso); u8(TRANSP); u8(0);
      u8(0x2c); u16(x0); u16(y0); u16(lw); u16(lh); u8(0);
      lzw(px);
      anterior = ind;
    }

    function lzw(px) {
      const N = 5003, chaves = new Int32Array(N).fill(-1), codigos = new Uint16Array(N);
      const LIMPA = 256, FIM = 257;
      let prox = 258, bits = 9, acum = 0, nb = 0, bloco = 0, inicioBloco = 0;
      u8(8);
      garantir(px.length + 1024);
      inicioBloco = tam; saida[tam++] = 0;
      const byte = (v) => {
        if (tam + 2 >= saida.length) garantir(1 << 16);
        saida[tam++] = v;
        if (++bloco === 255) { saida[inicioBloco] = 255; inicioBloco = tam; saida[tam++] = 0; bloco = 0; }
      };
      const emitir = (c) => { acum |= c << nb; nb += bits; while (nb >= 8) { byte(acum & 255); acum >>>= 8; nb -= 8; } };
      emitir(LIMPA);
      let pref = px[0];
      for (let i = 1; i < px.length; i++) {
        const c = px[i], chave = (pref << 8) | c;
        let p = ((c << 4) ^ pref) % N, achou = false;
        while (chaves[p] !== -1) { if (chaves[p] === chave) { pref = codigos[p]; achou = true; break; } p = p === 0 ? N - 1 : p - 1; }
        if (achou) continue;
        emitir(pref);
        if (prox < 4096) {
          chaves[p] = chave; codigos[p] = prox;
          if (prox === (1 << bits) && bits < 12) bits++;
          prox++;
        } else { emitir(LIMPA); chaves.fill(-1); prox = 258; bits = 9; }
        pref = c;
      }
      emitir(pref); emitir(FIM);
      if (nb > 0) byte(acum & 255);
      if (bloco) { saida[inicioBloco] = bloco; u8(0); } else saida[inicioBloco] = 0;
    }

    function terminar() { u8(0x3b); const r = saida.slice(0, tam); saida = null; anterior = null; return r; }
    return { iniciar, contar, quadro, terminar };
  }

  function criarTrabalhador() {
    const fonte = `const g=(${codificador.toString()})();onmessage=(e)=>{const{tipo,dado}=e.data;try{const r=g[tipo](dado);` +
      'if(r)postMessage({r},[r.buffer]);else postMessage({});}catch(x){postMessage({erro:String(x&&x.message||x)});}};';
    const url = URL.createObjectURL(new Blob([fonte], { type: 'text/javascript' }));
    const t = new Worker(url);
    const pedir = (tipo, dado, passar) => new Promise((ok, falha) => {
      t.onmessage = (e) => (e.data.erro ? falha(new Error(e.data.erro)) : ok(e.data.r));
      t.onerror = (e) => { e.preventDefault(); falha(new Error('worker')); };
      t.postMessage({ tipo, dado }, passar || []);
    });
    return { pedir, encerrar() { t.terminate(); URL.revokeObjectURL(url); } };
  }
  function criarLocal() {
    const g = codificador();
    return { pedir: (tipo, dado) => new Promise(ok => setTimeout(() => ok(g[tipo](dado)), 0)), encerrar() { } };
  }

  /*
   * pintar(i) devolve o ImageData do quadro i. São duas passadas, para que a
   * paleta conheça todas as cores antes de gravar e a memória fique baixa.
   */
  async function gravar({ w, h, quadros, atraso, pintar, progresso, cancelado }) {
    let t;
    try { t = criarTrabalhador(); await t.pedir('iniciar', { w, h, atraso }); }
    catch (e) { if (t) t.encerrar(); t = criarLocal(); await t.pedir('iniciar', { w, h, atraso }); }
    try {
      for (const [tipo, base, peso] of [['contar', 0, 0.35], ['quadro', 0.35, 0.65]]) {
        for (let i = 0; i < quadros; i++) {
          if (cancelado && cancelado()) return null;
          const b = pintar(i).data.buffer;
          await t.pedir(tipo, b, [b]);
          if (progresso) progresso(base + peso * (i + 1) / quadros);
        }
      }
      return new Blob([await t.pedir('terminar')], { type: 'image/gif' });
    } finally { t.encerrar(); }
  }

  L.gif = { gravar };
})(window.Livro = window.Livro || {});
