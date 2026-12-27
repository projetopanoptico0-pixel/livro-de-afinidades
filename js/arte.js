/*
 * Arte em pixel do livro: couro, papel, metal, madeira e ornamentos.
 * Tudo é desenhado aqui, um pixel por vez, em telas pequenas que depois são
 * ampliadas sem suavização. Não há nenhum arquivo de imagem no projeto.
 */
(function (L) {
  'use strict';

  /* ---------- cores ---------- */
  const lerCor = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  const cacheCor = new Map();
  function u32(hex) {
    let v = cacheCor.get(hex);
    if (v === undefined) {
      const [r, g, b] = lerCor(hex);
      v = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
      cacheCor.set(hex, v);
    }
    return v;
  }
  function misturar(a, b, t) {
    const A = lerCor(a), B = lerCor(b);
    return '#' + A.map((v, i) => hex2(v + (B[i] - v) * t)).join('');
  }

  const PAPEL = ['#fffbee', '#fef6df', '#faeecd', '#f3e2b9', '#e7cf9e', '#d4b37e', '#b98f5e'];
  const TINTA_CLARA = '#dfc594';
  const TINTA_ORNATO = '#c39a63';
  const CONTORNO_PAPEL = '#7d5433';

  // Os 16 corantes, em tons de couro tingido (capa) e de tinta (escrita).
  const CORANTES = [
    ['vermelho', 'Vermelho', '#a2322c', '#a3211b'], ['marrom', 'Marrom', '#754527', '#6b4526'],
    ['laranja', 'Laranja', '#c4662a', '#b9520f'], ['amarelo', 'Amarelo', '#cf9d33', '#a87808'],
    ['lima', 'Verde-lima', '#739a30', '#4f8010'], ['verde', 'Verde', '#48642c', '#33591f'],
    ['ciano', 'Ciano', '#23747a', '#0d6b72'], ['azulclaro', 'Azul-claro', '#4b8bb0', '#2277a6'],
    ['azul', 'Azul', '#31477f', '#26408f'], ['roxo', 'Roxo', '#663483', '#642a8c'],
    ['magenta', 'Magenta', '#96407f', '#96267d'], ['rosa', 'Rosa', '#c4718a', '#c04a70'],
    ['branco', 'Branco', '#d3cbb9', '#fff7e0'], ['cinzaclaro', 'Cinza-claro', '#918a80', '#8c8275'],
    ['cinza', 'Cinza', '#4b4a4e', '#4c4744'], ['preto', 'Preto', '#29272d', '#1d1a1c']
  ].map(([id, nome, couro, tinta]) => ({ id, nome, couro, tinta }));

  const METAIS = {
    ouro: { nome: 'Ouro', tons: ['#3a1f0a', '#7d4c14', '#b57a20', '#dfab3b', '#f6da78', '#fff5c4'] },
    ferro: { nome: 'Ferro', tons: ['#1d2025', '#4b5159', '#7b848d', '#a7b0b6', '#d3dade', '#ffffff'] },
    cobre: { nome: 'Cobre', tons: ['#2c130b', '#6d3118', '#a4502b', '#cc7746', '#eca776', '#ffe0c2'] },
    nenhum: { nome: 'Só couro', tons: null }
  };

  const acender = (cor, f) => '#' + lerCor(cor).map(v => hex2(v * f + (f - 1) * 26)).join('');

  function rampaCouro(base) {
    return {
      contorno: '#0f0a0d',
      fundo: misturar(base, '#140a16', 0.58),
      escuro: misturar(base, '#1a0c18', 0.34),
      sombra: misturar(base, '#1a0c18', 0.07),
      base,
      leve: acender(base, 1.04),
      leve: acender(base, 1.04),
      claro: acender(base, 1.09),
      brilho: acender(base, 1.36)
    };
  }

  /* ---------- acaso repetível ---------- */
  function sorteio(semente) {
    let a = semente >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ponto(x, y, s) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function ruido(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = ponto(xi, yi, s), b = ponto(xi + 1, yi, s), c = ponto(xi, yi + 1, s), d = ponto(xi + 1, yi + 1, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  const manchas = (x, y, s) => ruido(x, y, s) * 0.65 + ruido(x * 2.3, y * 2.3, s + 9) * 0.35;

  /* ---------- tela de pixels ---------- */
  class Tela {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
    por(x, y, cor) {
      x |= 0; y |= 0;
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = cor ? u32(cor) : 0;
    }
    vazio(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h || this.d[y * this.w + x] === 0; }
    ret(x, y, w, h, cor) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.por(i, j, cor); }
    moldura(x, y, w, h, cor) {
      this.ret(x, y, w, 1, cor); this.ret(x, y + h - 1, w, 1, cor);
      this.ret(x, y, 1, h, cor); this.ret(x + w - 1, y, 1, h, cor);
    }
    mapa(x, y, linhas, cores, espelhoX, espelhoY) {
      const h = linhas.length, w = linhas[0].length;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const cor = cores[linhas[espelhoY ? h - 1 - j : j][espelhoX ? w - 1 - i : i]];
        if (cor) this.por(x + i, y + j, cor);
      }
    }
    colar(t, x, y) {
      for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) {
        const v = t.d[j * t.w + i];
        if (v && x + i >= 0 && y + j >= 0 && x + i < this.w && y + j < this.h) this.d[(y + j) * this.w + x + i] = v;
      }
    }
    recorte(x, y, w, h) {
      const t = new Tela(w, h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!this.vazio(x + i, y + j)) t.d[j * w + i] = this.d[(y + j) * this.w + x + i];
      return t;
    }
    canvas() {
      const c = document.createElement('canvas');
      c.width = this.w; c.height = this.h;
      const id = new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h);
      c.getContext('2d').putImageData(id, 0, 0);
      return c;
    }
  }

  /* ---------- traços ---------- */
  // Traça uma curva de 1 pixel de espessura e tira os "cotovelos" duplicados.
  function tracar(pontos) {
    const s = [];
    for (const [px, py] of pontos) {
      const x = Math.round(px), y = Math.round(py), u = s[s.length - 1];
      if (u && u[0] === x && u[1] === y) continue;
      s.push([x, y]);
    }
    const limpo = [];
    for (let i = 0; i < s.length; i++) {
      const a = limpo[limpo.length - 1], b = s[i], c = s[i + 1];
      if (a && c && Math.abs(a[0] - c[0]) === 1 && Math.abs(a[1] - c[1]) === 1 &&
        (a[0] === b[0] || a[1] === b[1]) && (b[0] === c[0] || b[1] === c[1])) continue;
      limpo.push(b);
    }
    return limpo;
  }
  function bezier(a, b, c, d) {
    const p = [];
    for (let i = 0; i <= 90; i++) {
      const t = i / 90, u = 1 - t;
      p.push([0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]));
    }
    return p;
  }
  function espiral(cx, cy, r0, r1, a0, a1) {
    const p = [];
    for (let i = 0; i <= 140; i++) {
      const t = i / 140, a = a0 + (a1 - a0) * t, r = r0 + (r1 - r0) * t;
      p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return p;
  }

  /* Cantoneira de folhagem: duas volutas espelhadas na diagonal e uma folha. */
  function pontosVoluta() {
    const P = Math.PI, pts = new Set();
    const juntar = (lista) => { for (const [x, y] of lista) { pts.add(x + ',' + y); pts.add(y + ',' + x); } };
    juntar(tracar(espiral(13, 7, 0.6, 5, P * 0.2, P * 2.95).concat(bezier([8, 7.6], [8, 2], [13, 0.6], [30, 1]))));
    juntar(tracar(bezier([19, 1], [21, 4], [24, 5], [26, 4])));
    juntar([[27, 3], [26, 3], [32, 1], [34, 1], [35, 1]]);
    juntar([[2, 2], [3, 3], [4, 4], [3, 4], [4, 5], [5, 5]]);
    return Array.from(pts, s => s.split(',').map(Number));
  }
  let _voluta = null;
  function voluta(tela, x, y, dx, dy, cor, sombra) {
    _voluta = _voluta || pontosVoluta();
    if (sombra) for (const [i, j] of _voluta) tela.por(x + i * dx + 1, y + j * dy + 1, sombra);
    for (const [i, j] of _voluta) tela.por(x + i * dx, y + j * dy, cor);
  }

  /* Vinheta horizontal com ramos simétricos. O centro fica livre. */
  function vinheta(tela, cx, cy, alcance, cor, folha) {
    const P = Math.PI;
    const meio = tracar(bezier([9, 1], [alcance * 0.4, -7], [alcance * 0.55, 7], [alcance - 5, 0]))
      .concat(tracar(espiral(alcance - 5, -3, 3, 0.7, P / 2, -P * 1.15)));
    const ramo = tracar(bezier([alcance * 0.32, -2], [alcance * 0.4, -7], [alcance * 0.5, -7], [alcance * 0.56, -5]));
    const folhas = [[alcance * 0.24, 2], [alcance * 0.46, 3], [alcance * 0.68, 0]];
    for (const s of [-1, 1]) {
      for (const [x, y] of meio.concat(ramo)) tela.por(cx + s * x, cy + y, cor);
      for (const [fx, fy] of folhas) {
        const x = Math.round(fx), y = Math.round(fy);
        for (const [i, j] of [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]]) tela.por(cx + s * (x + i), cy + y + j, folha || cor);
      }
    }
  }

  /* ---------- couro ---------- */
  function couro(tela, x0, y0, w, h, base, semente) {
    const c = rampaCouro(base);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = Math.min(x, w - 1 - x), dy = Math.min(y, h - 1 - y), canto = dx + dy;
      if (canto < 3) continue;
      const d = Math.min(dx, dy, Math.max(0, canto - 3));
      const luz = (x === dx && dx <= dy) || (y === dy && dy <= dx);
      const m = manchas(x / 21, y / 26, semente);
      const fino = ponto(x, y, semente + 3);
      let cor;
      if (d === 0) cor = c.contorno;
      else if (d === 1) cor = luz ? c.brilho : c.fundo;
      else if (d < 5) cor = m > 0.58 ? (luz ? c.brilho : c.claro) : c.claro;
      else if (d === 5) cor = ruido(x / 5, y / 5, semente + 1) > 0.7 ? c.sombra : c.escuro;
      else cor = m < 0.36 ? c.sombra : m > 0.66 ? c.leve : c.base;
      if (d === 4 && !luz) cor = c.sombra;
      if (d > 5 && fino > 0.996) cor = c.escuro;
      tela.por(x0 + x, y0 + y, cor);
    }
    // rachaduras e lascas nas beiradas
    const r = sorteio(semente + 77);
    const n = Math.round((w + h) / 26);
    for (let i = 0; i < n; i++) {
      const lado = Math.floor(r() * 4), fundo = 2 + Math.floor(r() * 3);
      const pos = 10 + Math.floor(r() * ((lado < 2 ? h : w) - 20));
      for (let k = 0; k <= fundo; k++) {
        const desvio = k > 1 && r() > 0.5 ? 1 : 0;
        const [px, py] = lado === 0 ? [k, pos + desvio] : lado === 1 ? [w - 1 - k, pos + desvio]
          : lado === 2 ? [pos + desvio, k] : [pos + desvio, h - 1 - k];
        tela.por(x0 + px, y0 + py, k === 0 ? null : k === 1 ? c.contorno : k < fundo ? c.fundo : c.escuro);
      }
    }
    return c;
  }

  /* Pastas abertas do livro (as duas metades de couro atrás das páginas). */
  function pastas(geo, base) {
    const w = (geo.W + geo.M) * 2, h = geo.H + geo.V * 2;
    const t = new Tela(w, h);
    const c = couro(t, 0, 0, w, h, base, 21);
    const meio = w / 2;
    for (let y = 1; y < h - 1; y++) for (let k = -9; k < 9; k++) {
      const a = k < 0 ? -k - 1 : k;
      const cor = a === 8 ? c.fundo : a === 7 ? c.brilho : a > 4 ? c.sombra : a > 1 ? c.escuro : c.fundo;
      t.por(meio + k, y, cor);
    }
    for (const y of [0, h - 1]) for (let k = -4; k < 4; k++) t.por(meio + k, y, null);
    for (const y of [1, h - 2]) for (let k = -5; k < 5; k++) t.por(meio + k, y, c.contorno);
    return t;
  }

  /* ---------- papel ---------- */
  // Desenha com a lombada em x = 0; a página esquerda é a mesma arte espelhada.
  function pagina(W, H, lado, semente) {
    const t = new Tela(W, H);
    const s = semente + (lado === 'esq' ? 50 : 0);
    const dente = (k, y) => (ruido(y / 4.5, k * 7, s) > 0.6 ? 1 : 0) + (ponto(k, y >> 1, s) > 0.93 ? 1 : 0);
    const denteV = (k, x) => (ruido(x / 6, k * 5 + 40, s) > 0.66 ? 1 : 0);
    const folhas = [];
    for (let k = 3; k >= 0; k--) {
      folhas.push({
        k,
        dir: (y) => W - 1 - (3 - k) * 2 - (k === 3 ? 0 : dente(k, y)),
        cima: (x) => (k === 0 ? 1 + denteV(0, x) : 0),
        baixo: (x) => H - 1 - (3 - k) - (k === 3 ? 0 : denteV(k, x)),
        canto: k === 0 ? 5 : 2
      });
    }
    for (const f of folhas) {
      const dentro = (x, y) => {
        const a = f.dir(y) - x, b = y - f.cima(x), c = f.baixo(x) - y;
        return a >= 0 && b >= 0 && c >= 0 && a + b >= f.canto && a + c >= f.canto;
      };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (!dentro(x, y)) continue;
        const beira = !dentro(x + 1, y) || !dentro(x, y - 1) || !dentro(x, y + 1);
        let cor;
        if (f.k === 3) cor = beira ? CONTORNO_PAPEL : PAPEL[5];
        else if (f.k > 0) cor = beira ? PAPEL[6] : PAPEL[f.k === 2 ? 4 : 3];
        else {
          const borda = Math.min(f.dir(y) - x, y - 1, H - 5 - y);
          let g = manchas(x / 24, y / 19, s) * 2.5 - 0.35;
          g += Math.max(0, 13 - borda) * 0.13 + Math.max(0, 5 - borda) * 0.2;
          const m2 = ruido(x / 6, y / 6, s + 4);
          if (x < 20) g += (20 - x) * 0.09 + (m2 - 0.5) * 0.6;
          if (x < 5) g += (5 - x) * 0.5;
          if (borda < 12) g += (m2 - 0.5) * 1.1;
          if (ponto(x, y, s + 6) > 0.994) g += 1;
          cor = beira ? PAPEL[6] : PAPEL[Math.max(0, Math.min(6, Math.floor(g)))];
        }
        t.por(x, y, cor);
      }
    }
    for (let y = 0; y < H; y++) if (!t.vazio(0, y)) { t.por(0, y, '#8d6440'); t.por(1, y, PAPEL[6]); }
    // manchas de uso: um anel de caneca quase apagado e respingos
    const r = sorteio(s + 5);
    const ax = 40 + r() * (W - 80), ay = H * (0.62 + r() * 0.2), ar = 13 + r() * 5;
    for (const [x, y] of tracar(espiral(ax, ay, ar, ar + 0.6, r() * 6, 5.2 + r() * 6))) if (r() > 0.25) t.por(x, y, PAPEL[3]);

    // moldura à tinta
    const x0 = 6, x1 = W - 13, y0 = 7, y1 = H - 10;
    for (let x = x0 + 34; x <= x1 - 34; x++) { t.por(x, y0 + 1, TINTA_CLARA); t.por(x, y1 - 1, TINTA_CLARA); }
    for (let y = y0 + 34; y <= y1 - 34; y++) { t.por(x0 + 1, y, TINTA_CLARA); t.por(x1 - 1, y, TINTA_CLARA); }
    voluta(t, x0, y0, 1, 1, TINTA_CLARA); voluta(t, x1, y0, -1, 1, TINTA_CLARA);
    voluta(t, x0, y1, 1, -1, TINTA_CLARA); voluta(t, x1, y1, -1, -1, TINTA_CLARA);
    if (lado !== 'esq') return t;
    const e = new Tela(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) e.d[y * W + W - 1 - x] = t.d[y * W + x];
    return e;
  }

  /* Folha solta, usada nos painéis de escolha. */
  function folhaSolta(w, h, semente) {
    const t = new Tela(w, h);
    const d = (a, s) => (ruido(a / 5, s, semente) > 0.62 ? 1 : 0);
    const dentro = (x, y) => {
      const a = x - d(y, 1), b = w - 1 - x - d(y, 8), c = y - d(x, 20), e = h - 1 - y - d(x, 30);
      return a >= 0 && b >= 0 && c >= 0 && e >= 0 && a + c > 2 && b + c > 2 && a + e > 4 && b + e > 2;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!dentro(x, y)) continue;
      const beira = !dentro(x + 1, y) || !dentro(x - 1, y) || !dentro(x, y - 1) || !dentro(x, y + 1);
      const borda = Math.min(x, y, w - 1 - x, h - 1 - y);
      let g = manchas(x / 22, y / 18, semente) * 2.6 + Math.max(0, 7 - borda) * 0.3;
      if (h - 1 - y < 3) g += 1;
      t.por(x, y, beira ? CONTORNO_PAPEL : PAPEL[Math.max(1, Math.min(5, Math.floor(g + 0.6)))]);
    }
    return t;
  }

  /* Etiqueta de papel com moldura dupla, para o título da capa. */
  function etiqueta(tela, x, y, w, h) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = Math.min(i, w - 1 - i), b = Math.min(j, h - 1 - j);
      if (a + b < 1) continue;
      const d = Math.min(a, b);
      let cor = d === 0 || a + b === 1 ? '#5c3420' : PAPEL[manchas((x + i) / 14, (y + j) / 9, 5) > 0.52 ? 1 : 2];
      if (d === 1) cor = j === 1 || i === 1 ? PAPEL[0] : PAPEL[4];
      if ((d === 3 && a + b > 7) || (a + b === 8 && d > 3) || (a === 4 && b === 4)) cor = TINTA_ORNATO;
      if (a <= 4 && b <= 4 && a + b >= 7 && a !== b && d === 3) cor = PAPEL[2];
      tela.por(x + i, y + j, cor);
    }
  }

  /* ---------- relevos em metal ---------- */
  function relevo(tela, x0, y0, w, h, altura, tons) {
    const H = (x, y) => altura(x, y);
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      const a = H(x, y);
      if (a <= 0) {
        if (H(x + 1, y) > 0 || H(x - 1, y) > 0 || H(x, y + 1) > 0 || H(x, y - 1) > 0) tela.por(x0 + x, y0 + y, tons[0]);
        continue;
      }
      const gx = Math.max(0, H(x - 1, y)) - Math.max(0, H(x + 1, y));
      const gy = Math.max(0, H(x, y - 1)) - Math.max(0, H(x, y + 1));
      const luz = 0.52 - (gx * 0.55 + gy * 0.75) * 0.26;
      const i = 1 + Math.max(0, Math.min(4, Math.floor(luz * 5 + (ponto(x, y, 12) - 0.5) * 0.25)));
      tela.por(x0 + x, y0 + y, tons[i]);
    }
  }

  function cantoneira(tela, x, y, dx, dy, tons) {
    const N = 32;
    const dentro = (i, j) => {
      if (i < 0 || j < 0 || i >= N || j >= N || i + j < 3) return false;
      const a = Math.max(i, j), b = Math.min(i, j);
      if (a > 26) return b < 7 - (a - 26) && b >= (a - 26) * 0.4 - 0.5;
      return Math.hypot(i - 27, j - 27) > 20.6;
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (!dentro(i, j)) continue;
      const fora = !dentro(i + 1, j) || !dentro(i, j + 1) || !dentro(i - 1, j) || !dentro(i, j - 1);
      const claro = !dentro(i - 2, j) || !dentro(i, j - 2);
      const escuro = !dentro(i + 2, j) || !dentro(i, j + 2);
      const m = manchas(i / 5, j / 5, 31);
      let cor = m > 0.6 ? tons[4] : tons[3];
      if (escuro) cor = tons[2];
      if (claro) cor = dx * dy > 0 || i < j ? tons[5] : tons[4];
      if (fora) cor = tons[0];
      tela.por(x + i * dx, y + j * dy, cor);
    }
    // gravação e cravos
    const gravar = tracar(espiral(9, 9, 0.8, 4.4, 0, Math.PI * 2.7));
    for (const [i, j] of gravar) tela.por(x + i * dx, y + j * dy, tons[1]);
    for (const [i, j] of tracar(bezier([13, 6], [16, 3], [20, 3], [25, 3]))) {
      tela.por(x + i * dx, y + j * dy, tons[1]); tela.por(x + j * dx, y + i * dy, tons[1]);
    }
    for (const [i, j] of [[28, 3], [3, 28]]) {
      tela.por(x + i * dx, y + j * dy, tons[1]);
    }
  }

  /* Emblemas da capa: cada um é um mapa de altura iluminado do alto à esquerda. */
  const coracaoF = (x, y, r) => {
    const u = x / r, v = -y / r + 0.12, k = u * u + v * v - 1;
    return -(k * k * k - u * u * v * v * v * 1.15);
  };
  const EMBLEMAS = {
    coracao: {
      nome: 'Coração', altura(x, y) {
        const f = coracaoF(x - 19, y - 17, 17);
        return f <= 0 ? 0 : f < 0.5 ? 1 + Math.sin(f / 0.5 * Math.PI) * 3 : 0.4;
      },
      esmalte: (x, y) => coracaoF(x - 19, y - 17, 17) >= 0.5
    },
    partido: {
      nome: 'Coração partido', altura(x, y) {
        const z = 19 + [0, 1, 2, 3, 2, 1, 0, -1, -2, -1, 0, 1][((y % 12) + 12) % 12] * 1.1;
        if (Math.abs(x - z) < 1.3) return 0;
        const s = x < z ? -1 : 1;
        const f = coracaoF(x - 19 - s * 0.8, y - 17 - (s > 0 ? 1 : 0), 17);
        return f <= 0 ? 0 : f < 0.5 ? 1 + Math.sin(f / 0.5 * Math.PI) * 3 : 0.4;
      },
      esmalte(x, y) {
        const z = 19 + [0, 1, 2, 3, 2, 1, 0, -1, -2, -1, 0, 1][((y % 12) + 12) % 12] * 1.1;
        const s = x < z ? -1 : 1;
        return Math.abs(x - z) >= 2.4 && coracaoF(x - 19 - s * 0.8, y - 17 - (s > 0 ? 1 : 0), 17) >= 0.5;
      }
    },
    caveira: {
      nome: 'Caveira', altura(x, y) {
        const u = x - 19;
        const cr = 1 - (u / 13.5) ** 2 - ((y - 14) / 12) ** 2;
        const mand = Math.abs(u) < 8 && y > 20 && y < 33 - Math.abs(u) * 0.18 ? 0.35 : 0;
        const v = Math.max(cr, mand);
        if (v <= 0) return 0;
        const olho = Math.hypot((Math.abs(u) - 5.8) / 1.05, y - 16) < 3.7;
        const nariz = y > 20 && y < 24 && Math.abs(u) < (y - 19) * 0.6;
        const dente = y > 27 && Math.abs(u) < 7 && Math.round(u + 20) % 3 === 0;
        if (olho || nariz || dente) return 0;
        return 1 + Math.sqrt(v) * 4 - (y === 26 ? 1.2 : 0);
      }
    },
    alianca: {
      nome: 'Aliança', altura(x, y) {
        const u = x - 19, d = Math.hypot(u, y - 23);
        if (Math.abs(u) + Math.abs(y - 6.5) * 1.05 < 6.6 && y > 1) return 3 + (u < 0 ? 1.2 : 0) - Math.abs(u) * 0.35 - Math.abs(y - 5) * 0.3 + (y < 5 ? 1.5 : 0);
        if (y > 10 && y < 14 && Math.abs(u) < 4) return 2;
        const e = 2.3 - Math.abs(d - 10);
        return e <= 0 ? 0 : 1 + Math.sqrt(e) * 1.8;
      }
    },
    nenhum: { nome: 'Sem emblema', altura: null }
  };

  /* ---------- capa fechada ---------- */
  function capa(w, h, op) {
    const t = new Tela(w, h);
    const c = couro(t, 0, 0, w, h, op.couro, 8);
    const metal = METAIS[op.metal].tons;
    const tons = metal || [c.fundo, c.escuro, c.sombra, c.claro, c.brilho, c.brilho];
    const fio = metal ? metal[3] : c.fundo, fioSombra = metal ? c.fundo : c.brilho;

    // lombada e nervuras
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < 11; x++) {
        const cor = x < 2 ? c.escuro : x < 4 ? c.sombra : x < 6 ? c.claro : x < 8 ? c.base : x < 10 ? c.escuro : c.fundo;
        if (!t.vazio(x, y) && !t.vazio(x - 1, y)) t.por(x, y, cor);
      }
      t.por(11, y, c.brilho);
    }
    for (const f of [0.14, 0.38, 0.62, 0.86]) {
      const y = Math.round(h * f);
      t.ret(1, y - 2, 9, 1, tons[4]); t.ret(1, y - 1, 9, 2, tons[3]); t.ret(1, y + 1, 9, 1, tons[1]); t.ret(1, y + 2, 9, 1, c.contorno);
    }

    // filetes gravados
    const x0 = 12, x1 = w - 2;
    const fx0 = x0 + 7, fx1 = x1 - 7, fy0 = 9, fy1 = h - 10;
    const linha = (xa, ya, xb, yb, cor) => { for (let x = xa; x <= xb; x++) for (let y = ya; y <= yb; y++) t.por(x, y, cor); };
    for (const [d, falha] of [[0, 0], [3, 1]]) {
      const [a, b, e, f] = [fx0 + d, fx1 - d, fy0 + d, fy1 - d];
      if (falha && !metal) break;
      linha(a, e + 1, b, e + 1, fioSombra); linha(a, f + 1, b, f + 1, fioSombra);
      linha(a + 1, e, a + 1, f, fioSombra); linha(b + 1, e, b + 1, f, fioSombra);
      linha(a, e, b, e, fio); linha(a, f, b, f, fio); linha(a, e, a, f, fio); linha(b, e, b, f, fio);
    }
    // o ouro gasto falha em alguns pontos
    for (let y = fy0; y <= fy1 + 1; y++) for (let x = fx0; x <= fx1 + 1; x++) {
      const perto = Math.min(x - fx0, fx1 - x, y - fy0, fy1 - y) < 5;
      if (perto && ruido(x / 3, y / 3, 60) > 0.8) t.por(x, y, c.base);
    }

    if (metal) {
      const q = 1;
      cantoneira(t, x0 + q, q, 1, 1, tons); cantoneira(t, x1 - q + 1, q, -1, 1, tons);
      cantoneira(t, x0 + q, h - 1 - q, 1, -1, tons); cantoneira(t, x1 - q + 1, h - 1 - q, -1, -1, tons);
    } else {
      for (const [x, y, a, b] of [[fx0 + 5, fy0 + 5, 1, 1], [fx1 - 5, fy0 + 5, -1, 1], [fx0 + 5, fy1 - 5, 1, -1], [fx1 - 5, fy1 - 5, -1, -1]]) voluta(t, x, y, a, b, c.fundo, c.brilho);
    }

    const cx = Math.round((x0 + x1) / 2);
    const cyE = Math.round(h * 0.655);
    const emb = EMBLEMAS[op.emblema];
    if (emb.altura) {
      // medalhão: anel de contas em torno do emblema
      const rx = 31, ry = 31, n = 40;
      for (let i = 0; i < n; i++) {
        // folhinhas de louro entre as contas
        if (i % 4 === 2) {
          const a = (i / n) * Math.PI * 2;
          for (let k = -3; k <= 3; k++) {
            const b = a + k * 0.045, r = rx + (k > 0 ? k * 0.9 : 0) - 0.5;
            t.por(Math.round(cx + Math.cos(b) * r), Math.round(cyE + Math.sin(b) * r), k > 1 ? tons[4] : tons[2]);
            if (k > -2 && k < 2) t.por(Math.round(cx + Math.cos(b) * (r + 1)), Math.round(cyE + Math.sin(b) * (r + 1)), tons[3]);
          }
          continue;
        }
        const a = (i / n) * Math.PI * 2, x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cyE + Math.sin(a) * ry);
        const cor = i % 4 === 0 ? tons[4] : fio;
        t.por(x + 1, y + 1, c.fundo); t.por(x, y + 1, c.fundo);
        t.por(x, y, cor);
        if (i % 4 === 0) { t.por(x + 1, y, tons[2]); t.por(x, y + 1, tons[2]); t.por(x + 1, y + 1, tons[1]); }
      }
      relevo(t, cx - 19, cyE - 17, 39, 39, emb.altura, tons);
      if (emb.esmalte && metal) {
        const E = ['#4d0a18', '#7d1322', '#a81d2b', '#cf3a3d', '#f28d7c'];
        for (let y = 0; y < 39; y++) for (let x = 0; x < 39; x++) {
          if (!emb.esmalte(x, y)) continue;
          const beiraA = !emb.esmalte(x - 1, y) || !emb.esmalte(x, y - 1), beiraB = !emb.esmalte(x + 1, y) || !emb.esmalte(x, y + 1);
          const d = Math.hypot(x - 11, y - 10) / 26 + (ponto(x, y, 3) - 0.5) * 0.05;
          const vidro = Math.hypot(x - 11, y - 11) < 3.1 && Math.hypot(x - 13, y - 13) > 3;
          t.por(cx - 19 + x, cyE - 17 + y, beiraA ? E[0] : vidro ? E[4] : beiraB ? E[3] : E[d < 0.28 ? 3 : d < 0.62 ? 2 : 1]);
        }
      }
    }
    for (const s of [-1, 1]) {
      const y = h - 23;
      if (s < 0) { const som = new Tela(w, h); vinheta(som, cx, y, 34, fioSombra); vinheta(som, cx, y, 34, fioSombra); t.colar(som, 0, 1); vinheta(t, cx, y, 34, fio, tons[metal ? 4 : 0]); }
    }
    t.mapa(cx - 3, h - 26, ['.aa.aa.', 'abbabba', 'abbbbba', '.abbba.', '..aba..', '...a...'], { a: tons[metal ? 2 : 0], b: tons[metal ? 4 : 1] });

    // área do título: o texto é escrito por cima, em alta resolução
    const placa = { x: x0 + 13, w: x1 - x0 - 26, cx, y: Math.round(h * 0.18), h: op.alturaPlaca || 44 };
    if (op.placa) {
      t.ret(placa.x + 1, placa.y + placa.h, placa.w - 1, 2, c.fundo);
      t.ret(placa.x + placa.w, placa.y + 2, 1, placa.h, c.fundo);
      etiqueta(t, placa.x, placa.y, placa.w, placa.h);
    }
    return { tela: t, placa, tons };
  }

  /* Miolo de papel que aparece atrás da capa fechada. */
  function bloco(w, h, base) {
    const t = new Tela(w + 5, h + 5);
    const c = couro(t, 4, 4, w + 1, h + 1, base, 14);
    for (let y = 5; y < h + 2; y++) for (let x = 4; x < w + 2; x++) {
      const k = Math.max(x - w + 2, y - h + 2);
      t.por(x, y, k > 3 ? c.contorno : (x + y * 3) % 7 === 0 ? PAPEL[5] : k % 2 ? PAPEL[3] : PAPEL[4]);
    }
    return t;
  }

  /* ---------- mesa de madeira ---------- */
  function mesa(w, h, op) {
    op = op || {};
    const t = new Tela(w, h);
    const tons = ['#120b08', '#1d120c', '#291a11', '#352216', '#432c1c', '#523724', '#64442c'];
    const AL = 24;
    const cx = w * (op.cx === undefined ? 0.5 : op.cx), cy = h * (op.cy === undefined ? 0.46 : op.cy);
    const raio = op.raio || Math.hypot(w, h) * 0.5;
    const emendas = new Map();
    const emenda = (tab) => {
      if (!emendas.has(tab)) { const r = sorteio(tab * 71 + 5); const l = []; let x = -r() * 90; while (x < w) { x += 60 + r() * 90; l.push(Math.round(x)); } emendas.set(tab, l); }
      return emendas.get(tab);
    };
    for (let y = 0; y < h; y++) {
      const tab = Math.floor(y / AL), ny = y % AL;
      const cortes = emenda(tab);
      for (let x = 0; x < w; x++) {
        const veio = ruido(x / 26, (ny + ruido(x / 18, tab * 3, 2) * 4) / 1.7 + tab * 40, 7);
        let g = 2.2 + veio * 1.9 + ponto(tab, cortes.findIndex(c => c > x), 3) * 0.9 - 0.4;
        const corte = cortes.includes(x);
        if (ny === 0 || corte) g = 0.3;
        else if (ny === 1 || cortes.includes(x - 1)) g += 1;
        else if (ny === AL - 1) g -= 0.8;
        const prego = cortes.some(c => Math.abs(c - x) === 4) && (ny === 5 || ny === AL - 6);
        if (prego) g = 0;
        const d = Math.hypot((x - cx), (y - cy) * 1.12) / raio;
        // o degrau de luz é quebrado por uma trama de 2x2, como em jogo antigo
        const trama = ((x + y) & 1) * 0.28 + (y & 1) * 0.12;
        g -= Math.floor((d * 3.1 + trama) * 2) / 2 - 0.6;
        t.por(x, y, tons[Math.max(0, Math.min(6, Math.round(g)))]);
      }
    }
    return t;
  }

  L.arte = {
    Tela, PAPEL, CORANTES, METAIS, EMBLEMAS, TINTA_CLARA, TINTA_ORNATO, CONTORNO_PAPEL,
    sorteio, ponto, misturar, lerCor, tracar, bezier, espiral, vinheta, voluta, rampaCouro, couro,
    pastas, pagina, folhaSolta, etiqueta, capa, bloco, mesa, relevo,
    corante: (id) => CORANTES.find(c => c.id === id) || CORANTES[0]
  };
})(window.Livro = window.Livro || {});
