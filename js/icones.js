/*
 * Ícones de afinidade e da interface, desenhados pixel a pixel (11 x 11).
 * Toda animação depende só de uma "fase" de 0 a 1, então ela se repete sem
 * emenda tanto na página quanto no GIF.
 */
(function (L) {
  'use strict';

  const CORACAO = [
    '..kkk.kkk..',
    '.krrrkrrrk.',
    'krhhrrrrrdk',
    'krhrrrrrrdk',
    'krrrrrrrrdk',
    'krrrrrrrddk',
    '.krrrrrddk.',
    '..krrrddk..',
    '...krddk...',
    '....kdk....',
    '.....k.....'];
  const CAVEIRA = [
    '..kkkkkkk..',
    '.kwwwwwwsk.',
    'kwhwwwwwwsk',
    'kwwwwwwwwsk',
    'kweewwweesk',
    'kweewwweesk',
    'kswwwnwwssk',
    '.kkwnnnskk.',
    '..kwwwwsk..',
    '..kwkwkwk..',
    '...kkkkk...'];
  const ALIANCA = [
    '...kkkkk...',
    '..kaWabBk..',
    '...kabBk...',
    '..kkkbkkk..',
    '.kyYkkkYdk.',
    'kyYk...kYdk',
    'kyk.....kdk',
    'kyk.....kdk',
    'kyYk...kddk',
    '.kyYYYYddk.',
    '..kkkkkkk..'];

  const CORES = {
    vermelho: { k: '#4a0f14', r: '#cf2a2a', h: '#ffc4b0', d: '#93191f' },
    vazio: { k: '#8a6442', r: '#e3cc9f', h: '#cfb181', d: '#eedcb6' },
    amarelo: { k: '#6b3d08', r: '#f2b824', h: '#fff6c2', d: '#c97f12' },
    partido: { k: '#2d0f1d', r: '#8f2a49', h: '#d98a98', d: '#5f1a35' },
    caveira: { k: '#2a1f1b', w: '#eadfc4', h: '#fffaf0', s: '#b6a27f', e: '#1b1312', n: '#5a4839' },
    alianca: { k: '#4d2b0d', y: '#ffe48a', Y: '#e6ac35', d: '#ab6c19', a: '#b9f1f5', W: '#ffffff', b: '#58c6d6', B: '#25849c' }
  };

  const TIPOS = {
    traicao: { nome: 'Traição', desc: 'Coração partido' },
    odio: { nome: 'Ódio', desc: 'Caveira' },
    romance: { nome: 'Romance', desc: 'Aliança' },
    familia: { nome: 'Família', desc: 'Coração amarelo' }
  };

  // Ícones de comando, no tom da tinta sépia.
  const COMANDOS = {
    lixeira: ['....kkk....', '.kkkkkkkkk.', '...........', '..kkkkkkk..', '..k.k.k.k..', '..k.k.k.k..', '..k.k.k.k..', '..k.k.k.k..', '..k.....k..', '..kkkkkkk..', '...........'],
    semcoracao: ['..kk...kkk.', '.k..k.kk.k.', 'k....kk...k', 'k...kk....k', 'k..kk.....k', '.kkk.....k.', '.kk.....k..', 'kk.k...k...', 'k...k.k....', '.....k.....', '...........'],
    comcoracao: ['..kk...kk..', '.k..k.k..k.', 'k....k....k', 'k.........k', 'k.........k', '.k.......k.', '..k.....k..', '...k...k...', '....k.k....', '.....k.....', '...........'],
    zero: ['..kk...kk..', '.k..k.k..k.', 'k....k....k', 'k...kkk...k', 'k...k.k...k', '.k..k.k..k.', '..k.kkk.k..', '...k...k...', '....k.k....', '.....k.....', '...........'],
    fechar: ['...........', '.kk.....kk.', '.kkk...kkk.', '..kkk.kkk..', '...kkkkk...', '....kkk....', '...kkkkk...', '..kkk.kkk..', '.kkk...kkk.', '.kk.....kk.', '...........'],
    esquerda: ['...........', '.kkkkkkkkk.', '...........', '.kkkkkk....', '...........', '.kkkkkkkk..', '...........', '.kkkkk.....', '...........', '.kkkkkkk...', '...........'],
    centro: ['...........', '.kkkkkkkkk.', '...........', '...kkkkk...', '...........', '.kkkkkkkkk.', '...........', '....kkk....', '...........', '..kkkkkkk..', '...........'],
    direita: ['...........', '.kkkkkkkkk.', '...........', '....kkkkkk.', '...........', '..kkkkkkkk.', '...........', '.....kkkkk.', '...........', '...kkkkkkk.', '...........'],
    anterior: ['...........', '......kk...', '.....kk....', '....kk.....', '...kk......', '..kk.......', '...kk......', '....kk.....', '.....kk....', '......kk...', '...........'],
    proximo: ['...........', '...kk......', '....kk.....', '.....kk....', '......kk...', '.......kk..', '......kk...', '.....kk....', '....kk.....', '...kk......', '...........']
  };

  // Ícones coloridos das orelhas do livro.
  const ORELHAS = {
    folhas: {
      m: ['...........', 'kkkkk.kkkkk', 'kwwwwkwwwwk', 'kwsswkwsswk', 'kwwwwkwwwwk', 'kwsswkwsswk', 'kwwwwkwwwwk', 'kwwwwkwwwwk', 'krrrrkrrrrk', '.kkkkkkkkk.', '...........'],
      c: { k: '#17131a', w: '#fbf6e8', s: '#b9ae9b', r: '#e0ad3a' }
    },
    pena: {
      m: ['.........ww', '.......wwws', '......wwwws', '.....wwwbs.', '....wwwbs..', '...wwwbws..', '..wwwbws...', '..wwbws....', '..wbss.....', '..b........', '.k.........'],
      c: { w: '#fbf6e8', s: '#b9ae9b', b: '#83776a', k: '#17131a' }
    },
    letras: {
      m: ['....kk.....', '...kwwk....', '...kwwk....', '..kwkkwk...', '..kwkkwk...', '.kwwwwwwk..', '.kwkkkkwk..', 'kwk....kwk.', 'kkk....kkk.', '..rrrrrrrr.', '...........'],
      c: { k: '#17131a', w: '#fbf6e8', r: '#e0ad3a' }
    },
    capa: {
      m: ['..kkkkkkkk.', '.kdrrrrrrhk', '.kdryyyyrrk', '.kdryyyyrrk', '.kdrrrrrrrk', '.kdrrrrrrrk', '.kdrrrrrrrk', '.kdddddddrk', '.kwwwwwwwwk', '.kdddddddrk', '..kkkkkkkk.'],
      c: { k: '#17131a', r: '#8a5230', d: '#5a3018', h: '#b9794b', y: '#f1dca8', w: '#f6ecd0' }
    },
    salvar: {
      m: ['....kkk....', '....kgk....', '....kgk....', '..kkkgkkk..', '..kgggggk..', '...kgggk...', 'kk..kgk..kk', 'kwk..k..kwk', 'kwwkkkkkwwk', 'kwwwwwwwwsk', 'kkkkkkkkkkk'],
      c: { k: '#17131a', g: '#8fc55a', w: '#f6ecd0', s: '#b9a37a' }
    },
    pincel: {
      m: ['........kk.', '.......kyyk', '......kyyk.', '.....kyyk..', '....kyyk...', '...kwwk....', '..kwwk.....', '.krrk......', 'krrrk......', 'krrk.......', '.kk........'],
      c: { k: '#17131a', y: '#c58a45', w: '#d5dce0', r: '#d63c34' }
    }
  };

  const cache = new Map();
  function sprite(mapa, cores, chave) {
    let c = cache.get(chave);
    if (!c) {
      const t = new L.arte.Tela(mapa[0].length, mapa.length);
      t.mapa(0, 0, mapa, cores);
      c = t.canvas();
      cache.set(chave, c);
    }
    return c;
  }

  /* Coração em duas metades, com a fenda em zigue-zague. */
  const FENDA = [5, 5, 4, 5, 6, 7, 6, 5, 4, 5, 5];
  function metades() {
    const corta = (lado) => CORACAO.map((l, y) => Array.from(l).map((p, x) => {
      const z = FENDA[y];
      if (p === '.') return '.';
      if (lado === 0) return x < z ? (x === z - 1 ? 'k' : p) : '.';
      return x >= z ? (x === z ? 'k' : p) : '.';
    }).join(''));
    return [corta(0), corta(1)];
  }
  const [META_E, META_D] = metades();

  /* ---------- apoio às animações ---------- */
  const frac = (v) => v - Math.floor(v);
  const sino = (f, centro, larg) => {
    let d = Math.abs(f - centro); d = Math.min(d, 1 - d);
    return d >= larg ? 0 : 0.5 + 0.5 * Math.cos((d / larg) * Math.PI);
  };
  // batida dupla: um pulso forte e outro mais curto
  const batida = (f) => Math.max(sino(f, 0.14, 0.13), sino(f, 0.36, 0.11) * 0.6);

  function por(ctx, E, img, x, y, escala, sx) {
    const w = img.width * E, h = img.height * E;
    const e = escala === undefined ? 1 : escala, ex = sx === undefined ? e : sx;
    const nw = Math.round(w * ex / 2) * 2 + (w & 1), nh = Math.round(h * e / 2) * 2 + (h & 1);
    ctx.drawImage(img, Math.round(x * E + (w - nw) / 2), Math.round(y * E + (h - nh) / 2), nw, nh);
  }
  function pix(ctx, E, x, y, cor, alfa) {
    if (alfa !== undefined) ctx.globalAlpha = alfa;
    ctx.fillStyle = cor;
    ctx.fillRect(Math.round(x * E), Math.round(y * E), Math.ceil(E), Math.ceil(E));
    if (alfa !== undefined) ctx.globalAlpha = 1;
  }
  // brilho de quatro pontas, em três tamanhos
  function cintilar(ctx, E, x, y, forca, cor, meio) {
    if (forca <= 0.12) return;
    pix(ctx, E, x, y, meio || '#ffffff');
    if (forca > 0.4) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) pix(ctx, E, x + i, y + j, cor);
    if (forca > 0.8) for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) pix(ctx, E, x + i, y + j, cor);
  }
  // faixa de luz que atravessa o ícone na diagonal
  function reflexo(ctx, E, mapa, x, y, f, janela, cor) {
    if (f > janela) return;
    const k = Math.floor((f / janela) * 24) - 2;
    for (let j = 0; j < mapa.length; j++) for (const i of [k - j, k - j - 1]) {
      const p = mapa[j][i];
      if (p && p !== '.' && p !== 'k') pix(ctx, E, x + i, y + j, cor, i === k - j ? 0.75 : 0.4);
    }
  }

  function coracao(ctx, E, x, y, nivel, f, op) {
    op = op || {};
    const cheio = nivel >= 0.75, meio = !cheio && nivel >= 0.25;
    const b = nivel > 0 ? 1 + 0.1 * batida(f) : 1;
    const paleta = op.paleta || 'vermelho';
    const vazio = sprite(CORACAO, CORES.vazio, 'c-vazio');
    if (cheio) por(ctx, E, sprite(CORACAO, CORES[paleta], 'c-' + paleta), x, y, b);
    else if (meio) {
      por(ctx, E, vazio, x, y, b);
      const m = CORACAO.map(l => l.slice(0, 6) + '.....');
      por(ctx, E, sprite(m, CORES[paleta], 'cm-' + paleta), x, y, b);
    } else por(ctx, E, vazio, x, y);
    if (nivel > 0 && b < 1.02 && !op.semBrilho) reflexo(ctx, E, cheio ? CORACAO : CORACAO.map(l => l.slice(0, 6)), x, y, frac(f - 0.55), 0.24, '#fff1e4');
  }

  const DESENHO = {
    traicao(ctx, E, x, y, f, e) {
      const a = sino(f, 0.45, 0.3), tremor = sino(f, 0.1, 0.05);
      const d = Math.round(a * E) / E;
      por(ctx, E, sprite(META_E, CORES.partido, 'p-e'), x - 0.5 - d * 0.5 - tremor * 0.5, y + d * 0.5, e);
      por(ctx, E, sprite(META_D, CORES.partido, 'p-d'), x + 0.5 + d * 0.5 + tremor * 0.5, y + d, e);
      // um caco se solta e cai
      const q = frac(f - 0.4);
      if (q < 0.36 && e > 0.9) pix(ctx, E, x + 5 + (q > 0.2 ? 1 : 0), y + 5 + q * 20, '#8f2a49', 1 - q * 2.4);
    },
    odio(ctx, E, x, y, f, e) {
      por(ctx, E, sprite(CAVEIRA, CORES.caveira, 'cav'), x, y, e);
      if (e < 0.95) return;
      const brasa = 0.25 + 0.75 * sino(f, 0.5, 0.42) * (0.85 + 0.15 * Math.sin(f * Math.PI * 14));
      for (const i of [2, 7]) {
        pix(ctx, E, x + i, y + 5, '#c23a1c', brasa); pix(ctx, E, x + i + 1, y + 5, '#c23a1c', brasa);
        pix(ctx, E, x + i + 1, y + 4, '#ff9a3d', brasa * 0.7);
      }
      // a mandíbula bate uma vez por volta
      if (sino(f, 0.82, 0.05) > 0.4) {
        ctx.fillStyle = CORES.caveira.k;
        ctx.fillRect(Math.round((x + 3) * E), Math.round((y + 9) * E), 5 * E, E);
        const m = sprite(['kwkwkwk', '.kkkkk.'], CORES.caveira, 'cav-m');
        ctx.drawImage(m, Math.round((x + 2) * E), Math.round((y + 10) * E), 7 * E, 2 * E);
      }
    },
    romance(ctx, E, x, y, f, e) {
      por(ctx, E, sprite(ALIANCA, CORES.alianca, 'ali'), x, y, e);
      if (e < 0.95) return;
      reflexo(ctx, E, ALIANCA, x, y, f, 0.42, '#ffffff');
      cintilar(ctx, E, x + 4, y + 1, sino(f, 0.62, 0.14), '#dffaff');
      cintilar(ctx, E, x + 9, y + 8, sino(f, 0.85, 0.09) * 0.7, '#fff2b8');
    },
    familia(ctx, E, x, y, f, e) {
      const b = 0.5 - 0.5 * Math.cos(f * Math.PI * 2);
      const halo = b * 0.32;
      ctx.globalAlpha = halo; ctx.fillStyle = '#ffd65c';
      ctx.fillRect(Math.round((x + 1) * E), Math.round((y - 1) * E), 9 * E, 11 * E);
      ctx.fillRect(Math.round((x - 1) * E), Math.round((y + 1) * E), 13 * E, 6 * E);
      ctx.globalAlpha = 1;
      por(ctx, E, sprite(CORACAO, CORES.amarelo, 'c-am'), x, y, e * (1 + 0.08 * b));
      if (e < 0.95) return;
      const voltas = [[-1, 0], [11, 2], [9, 9], [1, 8]];
      voltas.forEach(([i, j], n) => cintilar(ctx, E, x + i, y + j, sino(f, 0.18 + n * 0.22, 0.1) * 0.75, '#ffe9a0', '#fffbe2'));
    }
  };

  function marca(ctx, E, tipo, x, y, f, escala) {
    DESENHO[tipo](ctx, E, x, y, frac(f), escala === undefined ? 1 : escala);
  }

  /* Contorno apagado, para mostrar onde uma marca pode ser feita. */
  const MAPA_DE = { traicao: null, odio: CAVEIRA, romance: ALIANCA, familia: CORACAO };
  function sombraDe(tipo) {
    const c = { k: '#a98455', e: '#a98455', n: '#a98455' };
    if (tipo === 'traicao') {
      const m = CORACAO.map((l, y) => Array.from(l).map((p, x) => (p === 'k' || (p !== '.' && x === FENDA[y]) ? 'k' : '.')).join(''));
      return sprite(m, c, 's-tr');
    }
    if (tipo === 'familia') {
      const m = CORACAO.map(l => l.replace(/[hd]/g, 'e'));
      return sprite(m, c, 's-fa');
    }
    return sprite(MAPA_DE[tipo], c, 's-' + tipo);
  }
  function fantasma(ctx, E, tipo, x, y, alfa) {
    ctx.globalAlpha = alfa;
    por(ctx, E, sombraDe(tipo), x, y);
    ctx.globalAlpha = 1;
  }

  function comando(ctx, E, nome, x, y, cor, alfa) {
    ctx.globalAlpha = alfa === undefined ? 1 : alfa;
    por(ctx, E, sprite(COMANDOS[nome], { k: cor }, 'cmd-' + nome + cor), x, y);
    ctx.globalAlpha = 1;
  }

  /* Canvas pronto para usar dentro de um botão. */
  function elemento(nome, cor) {
    let img;
    if (COMANDOS[nome]) img = sprite(COMANDOS[nome], { k: cor || '#5c3a22' }, 'cmd-' + nome + (cor || '#5c3a22'));
    else if (ORELHAS[nome]) img = sprite(ORELHAS[nome].m, ORELHAS[nome].c, 'or-' + nome);
    else if (nome === 'traicao') img = sprite(CORACAO.map((l, y) => Array.from(l).map((p, x) => (p !== '.' && x === FENDA[y] ? 'k' : p)).join('')), CORES.partido, 'el-tr');
    else img = { odio: () => sprite(CAVEIRA, CORES.caveira, 'cav'), romance: () => sprite(ALIANCA, CORES.alianca, 'ali'), familia: () => sprite(CORACAO, CORES.amarelo, 'c-am'), coracao: () => sprite(CORACAO, CORES.vermelho, 'c-vermelho') }[nome]();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    c.className = 'icone';
    c.setAttribute('aria-hidden', 'true');
    return c;
  }

  L.icones = {
    TIPOS, ORDEM: Object.keys(TIPOS), PERIODO: 2.4,
    coracao, marca, fantasma, comando, elemento, cintilar, pix, sino, frac,
    pena: (ctx, E, x, y) => por(ctx, E, sprite(ORELHAS.pena.m, ORELHAS.pena.c, 'or-pena'), x, y)
  };
})(window.Livro = window.Livro || {});
