/*
 * Fonte "Registro": letras pixeladas desenhadas para este livro.
 *
 * Cada letra é uma sequência de linhas de 5 pixels. Uma linha é um dígito na
 * base 32 (e = .###., h = #...#, v = #####). As 7 primeiras linhas ficam acima
 * da linha de base; a 8ª e a 9ª, quando existem, descem dela.
 *
 * O arquivo monta uma TrueType de verdade na memória, para que a mesma fonte
 * sirva aos campos de texto da página e aos desenhos em canvas.
 */
(function (L) {
  'use strict';

  const LETRAS = {
    A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vggsggv', F: 'vggsggg',
    G: 'fggjhhe', H: 'hhhvhhh', I: 's88888s', J: '11111he', K: 'hikokih', L: 'ggggggv',
    M: 'hrlhhhh', N: 'hpljhhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih',
    S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhaa4', W: 'hhhllrh', X: 'hha4ahh',
    Y: 'hha4444', Z: 'v1248gv',
    a: '00e1fhf', b: 'ggmphhu', c: '00ehghe', d: '11djhhf', e: '00ehvgf', f: '68u8888',
    g: '00fhhhf1e', h: 'ggmphhh', i: 'g0ggggg', j: '4044444k8', k: 'ggikoki', l: 'gggggg8',
    m: '00qllhh', n: '00uhhhh', o: '00ehhhe', p: '00mphhugg', q: '00djhhf11', r: '00mpggg',
    s: '00fge1u', t: '88s8884', u: '00hhhhf', v: '00hhha4', w: '00hhllf', x: '00ha4ah',
    y: '00hhhhf1e', z: '00v248v',
    0: 'ehjlphe', 1: '4c4444e', 2: 'eh1648v', 3: 'eh161he', 4: '26aiv22', 5: 'vgu11he',
    6: '68guhhe', 7: 'v124444', 8: 'ehhehhe', 9: 'ehhf12c',
    '.': '000000g', ',': '000000gg', ':': '00g000g', ';': '00g000gg', '!': 'ggggg0g',
    '?': 'eh16404', "'": 'gg', '"': 'kk', '-': '000s', '_': '0000000v', '(': '8ggggg8',
    ')': 'g88888g', '[': 'ogggggo', ']': 'o88888o', '/': '112448g', '\\': 'gg84421',
    '+': '0044v44', '=': '000v0v', '*': '0l4e4l', '#': 'aavavaa', '&': '8k8diid',
    '%': 'op248j3', '@': 'ehnnnge', '<': '248g842', '>': 'g84248g', '~': '0009m',
    '|': 'ggggggg', '^': '4ah', '`': 'g8', '{': '488g884', '}': 'g88488g', '$': '4fke5u4',
    'º': 'ehhe0v', 'ª': 'e1fhf0v', '°': '8k8', '·': '000g', '…': '000000l',
    '–': '000v', '—': '000v', '‘': 'gg', '’': 'gg', '“': 'kk', '”': 'kk',
    '«': '00 5ak a5'.replace(/ /g, ''), '»': '00k a5 ak'.replace(/ /g, ''),
    'ı': '0088888', 'æ': '00q5fkf', 'ß': 'eihihhm'
  };

  // Acentos: duas linhas desenhadas acima da letra, com uma linha de respiro.
  const ACENTOS = {
    agudo: ['24', '48'], grave: ['84', 'g8'], circunflexo: ['4a', '8k'],
    til: ['9m', '9m'], trema: ['0a', '0k']
  };
  const COMPOSTAS = {
    agudo: 'aáAÁeéEÉiíIÍoóOÓuúUÚyýYÝ', grave: 'aàAÀeèEÈiìIÌoòOÒuùUÙ',
    circunflexo: 'aâAÂeêEÊiîIÎoôOÔuûUÛ', til: 'aãAÃoõOÕnñNÑ',
    trema: 'aäAÄeëEËiïIÏoöOÖuüUÜ'
  };

  const TOPO = 3;            // linhas extras acima das maiúsculas, para acentos
  const PIXEL = 128;         // unidades da fonte por pixel (8 pixels = 1 em)

  function linhas(codigo) {
    const g = [0, 0, 0];
    for (const c of codigo) g.push(parseInt(c, 32));
    while (g.length < TOPO + 9) g.push(0);
    return g;
  }

  function montarGlifos() {
    const mapa = new Map();
    for (const c of Object.keys(LETRAS)) mapa.set(c, linhas(LETRAS[c]));
    for (const [acento, pares] of Object.entries(COMPOSTAS)) {
      const letras = Array.from(pares);
      for (let i = 0; i < letras.length; i += 2) {
        const base = letras[i], nova = letras[i + 1];
        const estreita = base === 'i' || base === 'I';
        const g = mapa.get(base === 'i' ? 'ı' : base).slice();
        const marca = ACENTOS[acento][estreita ? 1 : 0];
        const topo = base === base.toLowerCase() ? 2 : 0;
        g[topo] |= parseInt(marca[0], 32);
        g[topo + 1] |= parseInt(marca[1], 32);
        mapa.set(nova, g);
      }
    }
    for (const [base, nova] of [['c', 'ç'], ['C', 'Ç']]) {
      const g = mapa.get(base).slice();
      g[TOPO + 7] = 4; g[TOPO + 8] = 12;
      mapa.set(nova, g);
    }
    mapa.delete('ı');
    return mapa;
  }

  /* Contornos: um retângulo por trecho horizontal e um por trecho vertical.
     Eles se sobrepõem de propósito, para não deixar fresta entre pixels. */
  function contornar(g, negrito, inclinado) {
    const larg = 5 + (negrito ? 1 : 0);
    const cheio = (x, y) => {
      if (y < 0 || y >= g.length || x < 0 || x >= larg) return false;
      const bit = (n) => n >= 0 && n < 5 && ((g[y] >> (4 - n)) & 1) === 1;
      return bit(x) || (negrito && bit(x - 1));
    };
    const rets = [];
    let direita = 0;
    for (let y = 0; y < g.length; y++) {
      for (let x = 0; x < larg; x++) {
        if (!cheio(x, y)) continue;
        direita = Math.max(direita, x + 1);
        if (!cheio(x - 1, y)) {
          let f = x; while (cheio(f + 1, y)) f++;
          if (f > x || (!cheio(x, y - 1) && !cheio(x, y + 1))) rets.push([x, y, f + 1, y + 1]);
        }
        if (!cheio(x, y - 1) && cheio(x, y + 1)) {
          let f = y; while (cheio(x, f + 1)) f++;
          rets.push([x, y, x + 1, f + 1]);
        }
      }
    }
    const base = TOPO + 7;
    const contornos = rets.map(([x0, y0, x1, y1]) =>
      [[x0, y1], [x0, y0], [x1, y0], [x1, y1]].map(([x, y]) => {
        const alto = (base - y) * PIXEL;
        return [Math.round(x * PIXEL + (inclinado ? alto * 0.22 : 0)), alto];
      }));
    return { contornos, avanco: (direita + 1) * PIXEL };
  }

  class Bytes {
    constructor() { this.b = []; }
    u8(v) { this.b.push(v & 255); return this; }
    u16(v) { this.b.push((v >> 8) & 255, v & 255); return this; }
    u32(v) { return this.u16(v >>> 16).u16(v & 65535); }
    txt(s) { for (const c of s) this.b.push(c.charCodeAt(0)); return this; }
    alinhar(n) { while (this.b.length % n) this.b.push(0); return this; }
    get tam() { return this.b.length; }
  }

  function montarFonte(glifos, nome, negrito, inclinado) {
    const itens = Array.from(glifos.entries())
      .map(([c, g]) => ({ cod: c.codePointAt(0), ...contornar(g, negrito, inclinado) }))
      .sort((a, b) => a.cod - b.cod);
    const caixa = { cod: -1, avanco: 6 * PIXEL, contornos: [[[0, 0], [0, 896], [640, 896], [640, 0]], [[128, 128], [512, 128], [512, 768], [128, 768]]] };
    const espaco = { cod: 32, avanco: (negrito ? 5 : 4) * PIXEL, contornos: [] };
    const duro = { cod: 160, avanco: 4 * PIXEL, contornos: [] };
    const todos = [caixa].concat([espaco, duro, ...itens].sort((a, b) => a.cod - b.cod));

    const glyf = new Bytes(), loca = new Bytes(), hmtx = new Bytes();
    let maxPontos = 0, maxContornos = 0, X0 = 0, X1 = 0, Y0 = 0, Y1 = 0;
    for (const g of todos) {
      loca.u32(glyf.tam);
      const pts = g.contornos.flat();
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const xMin = pts.length ? Math.min(...xs) : 0;
      hmtx.u16(g.avanco).u16(xMin);
      if (!pts.length) continue;
      const xMax = Math.max(...xs), yMin = Math.min(...ys), yMax = Math.max(...ys);
      X0 = Math.min(X0, xMin); X1 = Math.max(X1, xMax); Y0 = Math.min(Y0, yMin); Y1 = Math.max(Y1, yMax);
      maxPontos = Math.max(maxPontos, pts.length);
      maxContornos = Math.max(maxContornos, g.contornos.length);
      glyf.u16(g.contornos.length).u16(xMin).u16(yMin).u16(xMax).u16(yMax);
      let fim = -1;
      for (const c of g.contornos) { fim += c.length; glyf.u16(fim); }
      glyf.u16(0);
      pts.forEach((_, i) => glyf.u8(i === 0 ? 0x41 : 0x01));
      let ant = 0; for (const x of xs) { glyf.u16(x - ant); ant = x; }
      ant = 0; for (const y of ys) { glyf.u16(y - ant); ant = y; }
      glyf.alinhar(4);
    }
    loca.u32(glyf.tam);

    // cmap formato 4, com um segmento por letra
    const mapeados = todos.map((g, i) => [g.cod, i]).filter(p => p[0] >= 0);
    const nSeg = mapeados.length + 1;
    const pot = Math.floor(Math.log2(nSeg));
    const cmap = new Bytes();
    cmap.u16(0).u16(1).u16(3).u16(1).u32(12);
    cmap.u16(4).u16(16 + nSeg * 8).u16(0).u16(nSeg * 2).u16(2 << pot).u16(pot).u16(nSeg * 2 - (2 << pot));
    for (const [c] of mapeados) cmap.u16(c);
    cmap.u16(0xffff).u16(0);
    for (const [c] of mapeados) cmap.u16(c);
    cmap.u16(0xffff);
    for (const [c, i] of mapeados) cmap.u16(i - c);
    cmap.u16(1);
    for (let i = 0; i < nSeg; i++) cmap.u16(0);

    const SOBE = 10 * PIXEL, DESCE = 2 * PIXEL;
    const mac = (negrito ? 1 : 0) | (inclinado ? 2 : 0);
    const head = new Bytes().u32(0x10000).u32(0x10000).u32(0).u32(0x5f0f3cf5).u16(3).u16(1024)
      .u32(0).u32(0).u32(0).u32(0).u16(X0).u16(Y0).u16(X1).u16(Y1).u16(mac).u16(8).u16(2).u16(1).u16(0);
    const hhea = new Bytes().u32(0x10000).u16(SOBE).u16(-DESCE).u16(0).u16(7 * PIXEL).u16(0).u16(0)
      .u16(X1).u16(1).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(todos.length);
    const maxp = new Bytes().u32(0x10000).u16(todos.length).u16(maxPontos).u16(maxContornos)
      .u16(0).u16(0).u16(2).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0);
    const os2 = new Bytes().u16(3).u16(5 * PIXEL).u16(negrito ? 700 : 400).u16(5).u16(0)
      .u16(650).u16(700).u16(0).u16(140).u16(650).u16(700).u16(0).u16(480).u16(50).u16(300).u16(0);
    for (let i = 0; i < 10; i++) os2.u8(0);
    os2.u32(3).u32(0).u32(0).u32(0).txt('LIVR')
      .u16((negrito ? 0x20 : 0) | (inclinado ? 1 : 0) | (mac ? 0 : 0x40)).u16(32).u16(0x2026)
      .u16(SOBE).u16(-DESCE).u16(0).u16(SOBE).u16(DESCE).u32(1).u32(0)
      .u16(5 * PIXEL).u16(7 * PIXEL).u16(0).u16(32).u16(1);

    const estilo = [negrito && 'Bold', inclinado && 'Italic'].filter(Boolean).join(' ') || 'Regular';
    const textos = [[1, nome], [2, estilo], [3, nome + ' ' + estilo], [4, nome + ' ' + estilo], [5, 'Version 1.0'], [6, (nome + '-' + estilo).replace(/ /g, '')]];
    const name = new Bytes().u16(0).u16(textos.length).u16(6 + textos.length * 12);
    let pos = 0;
    for (const [id, s] of textos) { name.u16(3).u16(1).u16(0x409).u16(id).u16(s.length * 2).u16(pos); pos += s.length * 2; }
    for (const [, s] of textos) for (const c of s) name.u16(c.charCodeAt(0));
    const post = new Bytes().u32(0x30000).u32(0).u16(-100).u16(100).u32(0).u32(0).u32(0).u32(0).u32(0);

    const tabelas = [['OS/2', os2], ['cmap', cmap], ['glyf', glyf], ['head', head], ['hhea', hhea],
      ['hmtx', hmtx], ['loca', loca], ['maxp', maxp], ['name', name], ['post', post]];
    const n = tabelas.length, p2 = Math.floor(Math.log2(n));
    const saida = new Bytes().u32(0x10000).u16(n).u16(16 << p2).u16(p2).u16(n * 16 - (16 << p2));
    const soma = (b) => {
      let s = 0;
      for (let i = 0; i < b.length; i += 4) s = (s + (((b[i] || 0) << 24) | ((b[i + 1] || 0) << 16) | ((b[i + 2] || 0) << 8) | (b[i + 3] || 0))) >>> 0;
      return s;
    };
    let desloc = 12 + n * 16;
    for (const [tag, t] of tabelas) {
      saida.txt(tag).u32(soma(t.b)).u32(desloc).u32(t.tam);
      desloc += (t.tam + 3) & ~3;
    }
    let posHead = 0;
    for (const [tag, t] of tabelas) {
      if (tag === 'head') posHead = saida.tam;
      for (const v of t.b) saida.b.push(v);
      saida.alinhar(4);
    }
    const ajuste = (0xb1b0afba - soma(saida.b)) >>> 0;
    for (let i = 0; i < 4; i++) saida.b[posHead + 8 + i] = (ajuste >>> (24 - i * 8)) & 255;
    return new Uint8Array(saida.b).buffer;
  }

  L.carregarFonteRegistro = async function () {
    const glifos = montarGlifos();
    const variantes = [[false, false], [true, false], [false, true], [true, true]];
    await Promise.all(variantes.map(async ([n, i]) => {
      const f = new FontFace('Registro', montarFonte(glifos, 'Registro', n, i),
        { weight: n ? '700' : '400', style: i ? 'italic' : 'normal' });
      document.fonts.add(await f.load());
    }));
  };
})(window.Livro = window.Livro || {});
