/*
 * Fontes e escrita em canvas. As medidas são em "unidades" do livro
 * (1 unidade = 1 pixel da arte), e E é quantos pixels reais cabem em cada uma.
 */
(function (L) {
  'use strict';

  const FONTES = [
    { id: 'registro', nome: 'Registro', familia: 'Registro', negrito: true, italico: true },
    { id: 'gotica', nome: 'Gótica', familia: 'Livro Gotica', arquivos: [['Jacquard12-Regular.ttf']] },
    { id: 'bastarda', nome: 'Bastarda', familia: 'Livro Bastarda', arquivos: [['JacquardaBastarda9-Regular.ttf']] },
    { id: 'pixel', nome: 'Pixel', familia: 'Livro Pixel', arquivos: [['PixelifySans-Variavel.ttf', '400 700']], negrito: true },
    { id: 'imprensa', nome: 'Imprensa', familia: 'Livro Imprensa', arquivos: [['IMFellEnglish-Regular.ttf'], ['IMFellEnglish-Italic.ttf', '400', 'italic']], italico: true },
    { id: 'caligrafia', nome: 'Caligrafia', familia: 'Livro Caligrafia', arquivos: [['Almendra-Regular.ttf'], ['Almendra-Bold.ttf', '700'], ['Almendra-Italic.ttf', '400', 'italic'], ['Almendra-BoldItalic.ttf', '700', 'italic']], negrito: true, italico: true },
    { id: 'manuscrita', nome: 'Manuscrita', familia: 'Livro Manuscrita', arquivos: [['LaBelleAurore.ttf']] }
  ];
  const porId = (id) => FONTES.find(f => f.id === id) || FONTES[0];

  const regua = document.createElement('canvas').getContext('2d');
  const BASE = 100;

  /* Cada fonte usa o corpo de um jeito. O ajuste iguala o tamanho aparente. */
  function calibrar(f) {
    regua.font = `${BASE}px "${f.familia}"`;
    const cap = regua.measureText('H').actualBoundingBoxAscent, x = regua.measureText('x').actualBoundingBoxAscent;
    const alvo = (7 + 5) / 8 * BASE;
    f.escala = f.id === 'registro' ? 1 : Math.max(0.8, Math.min(1.9, alvo / (cap + x) * 0.98));
    const m = regua.measureText('Hg');
    f.sobe = m.fontBoundingBoxAscent / BASE; f.desce = m.fontBoundingBoxDescent / BASE;
  }

  async function carregar() {
    await L.carregarFonteRegistro();
    const falhas = [];
    await Promise.all(FONTES.flatMap(f => (f.arquivos || []).map(async ([arq, peso, estilo]) => {
      try {
        const ff = new FontFace(f.familia, `url("fontes/${arq}")`, { weight: peso || '400', style: estilo || 'normal' });
        document.fonts.add(await ff.load());
      } catch (e) { falhas.push(f); }
    })));
    // uma fonte que não carregou some da lista em vez de aparecer trocada
    for (const f of new Set(falhas)) FONTES.splice(FONTES.indexOf(f), 1);
    FONTES.forEach(calibrar);
  }

  function css(letra, px) {
    const f = porId(letra.fonte);
    return `${letra.italico && f.italico ? 'italic ' : ''}${letra.negrito && f.negrito ? '700 ' : '400 '}${px}px "${f.familia}", serif`;
  }
  function largura(s, letra, tam) {
    regua.font = css(letra, BASE);
    return regua.measureText(s).width / BASE * tam * porId(letra.fonte).escala + (letra.esp || 0) * Math.max(0, Array.from(s).length - 1);
  }
  /* Reduz o corpo até o texto caber na largura. */
  function caber(s, letra, tam, max) {
    let t = tam;
    while (t > 3.5 && largura(s, letra, t) > max) t -= 0.25;
    return t;
  }
  function corDe(v) { return v[0] === '#' ? v : L.arte.corante(v).tinta; }

  /* Escreve uma linha. x é a borda (ou o centro) conforme o alinhamento. */
  function escrever(ctx, E, s, x, y, letra, op) {
    op = op || {};
    if (!s) return;
    const tam = op.tam || letra.tam, f = porId(letra.fonte);
    const larg = largura(s, letra, tam);
    const al = op.alinhar || letra.alinhar || 'esquerda';
    let x0 = al === 'centro' ? x - larg / 2 : al === 'direita' ? x - larg : x;
    if (letra.fonte === 'registro') x0 = Math.round(x0);
    ctx.font = css(letra, tam * f.escala * E);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = op.cor || corDe(letra.cor);
    if (op.alfa !== undefined) ctx.globalAlpha = op.alfa;
    const by = Math.round(y * E);
    if (!letra.esp) ctx.fillText(s, Math.round(x0 * E), by);
    else {
      const letras = Array.from(s); let ate = '';
      letras.forEach((c, i) => {
        ctx.fillText(c, Math.round((x0 + largura(ate, Object.assign({}, letra, { esp: 0 }), tam) + i * letra.esp) * E), by);
        ate += c;
      });
    }
    if (letra.sublinhado) ctx.fillRect(Math.round(x0 * E), Math.round((y + 1.4) * E), Math.round(larg * E), Math.max(1, Math.round(E * Math.max(1, Math.round(tam / 10)))));
    ctx.globalAlpha = 1;
    return { x: x0, larg };
  }

  /* Quebra em linhas e diminui o corpo se passar do limite. */
  function quebrar(s, letra, max, maxLinhas) {
    const palavras = s.trim().split(/\s+/).filter(Boolean);
    let tam = letra.tam;
    for (; ;) {
      const linhas = []; let atual = '', cabe = true;
      for (const p of palavras) {
        const tenta = atual ? atual + ' ' + p : p;
        if (largura(tenta, letra, tam) <= max) { atual = tenta; continue; }
        if (atual) linhas.push(atual);
        atual = p;
        if (largura(p, letra, tam) > max) cabe = false;
      }
      if (atual) linhas.push(atual);
      if ((cabe && linhas.length <= maxLinhas) || tam <= 5) return { linhas: linhas.slice(0, maxLinhas), tam };
      tam -= 0.5;
    }
  }

  L.texto = { FONTES, porId, carregar, css, largura, caber, escrever, quebrar, corDe, PADRAO: { fonte: 'registro', cor: 'marrom', tam: 8, esp: 0 } };
})(window.Livro = window.Livro || {});
