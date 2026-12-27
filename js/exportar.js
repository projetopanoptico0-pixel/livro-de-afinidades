/*
 * Exportação do livro como PNG ou GIF, inteira dentro do navegador.
 * Usa o mesmo pintor da tela, com a opção "limpo": sem campos, marcas
 * apagadas, cantos dobrados nem botões.
 */
(function (L) {
  'use strict';

  const QUADROS = 48, ATRASO = 5;                 // 48 x 0,05 s = 2,4 s, uma volta das animações
  const ESCALAS = { png: { pequena: 2, media: 4, grande: 6 }, gif: { pequena: 2, media: 3, grande: 4 } };
  const LIMITE = { png: 16e6, gif: 7e6 };         // pixels; acima disso celulares falham
  const MARGEM = 12, VAO = 12;

  /* Decide o que entra na imagem e onde fica cada peça, em unidades do livro. */
  function compor(op) {
    const lv = L.estado.livro, tela = L.livro.geo;
    const inteiro = op.alcance === 'inteiro';
    const geo = inteiro ? { W: 150, H: 192, M: 9, V: 8 } : { W: tela.W, H: tela.H, M: tela.M, V: tela.V };
    const paginas = L.pintor.paginar(lv, geo);
    const meia = geo.W + geo.M, alt = geo.H + geo.V * 2;
    const largura = meia * 2;
    let inicios;
    if (inteiro) {
      let uteis = paginas.length;
      while (uteis > 2 && !(paginas[uteis - 1].itens || []).length) uteis--;
      inicios = Array.from({ length: Math.ceil(uteis / 2) }, (_, i) => i * 2);
    } else inicios = [Math.min(L.livro.atual, paginas.length - 1)];
    const colunas = inicios.length > 3 ? 2 : 1, filas = Math.ceil(inicios.length / colunas);
    const livros = inicios.map((p, i) => ({ p, x: MARGEM + (i % colunas) * (largura + VAO), y: MARGEM + Math.floor(i / colunas) * (alt + VAO) }));
    const w = MARGEM * 2 + colunas * largura + (colunas - 1) * VAO, h = MARGEM * 2 + filas * alt + (filas - 1) * VAO;
    let E = ESCALAS[op.formato][op.tamanho];
    while (E > 1 && w * h * E * E > LIMITE[op.formato]) E--;
    return { lv, geo, paginas, meia, alt, largura, livros, w, h, E };
  }

  function preparar(op) {
    const c = compor(op), { geo, E, lv } = c, P = L.pintor;
    const tela = () => { const k = document.createElement('canvas'); k.width = c.w * E; k.height = c.h * E; return k; };
    const fundo = tela(), x = fundo.getContext('2d');
    if (!x) throw new Error('memória insuficiente para esse tamanho');
    P.ampliar(x, E, L.arte.mesa(c.w, c.h, { raio: Math.hypot(c.w, c.h) * 0.62 }).canvas(), 0, 0);

    const cores = P.pastas(geo, lv.capa.couro), folha = document.createElement('canvas');
    folha.width = geo.W * E; folha.height = geo.H * E;
    const pecas = [];
    for (const b of c.livros) {
      // sombra em degraus, do mais largo ao mais justo
      for (const [d, a] of [[5, 0.2], [3, 0.28], [1, 0.4]]) {
        x.fillStyle = `rgba(6,2,4,${a})`;
        x.fillRect((b.x + 2 - d + 2) * E, (b.y + 4) * E, (c.largura - 4 + d * 2 - 2) * E, (c.alt - 2 + d) * E);
      }
      x.imageSmoothingEnabled = false;
      x.drawImage(cores, 0, 0, c.largura, c.alt, b.x * E, b.y * E, c.largura * E, c.alt * E);
      const lados = [['esq', b.p, b.x + geo.M], ['dir', b.p + 1, b.x + c.meia]];
      for (const [lado, indice, px] of lados) {
        const pag = c.paginas[indice], o = { lado, limpo: true, numero: indice + 1 };
        P.parado(folha.getContext('2d'), E, geo, lv, pag, o);
        x.drawImage(folha, px * E, (b.y + geo.V) * E);
        if (pag) pecas.push({ pag, o, x: px * E, y: (b.y + geo.V) * E });
      }
    }
    const final = tela(), f = final.getContext('2d', { willReadFrequently: op.formato === 'gif' });
    return {
      largura: final.width, altura: final.height, canvas: final, ctx: f,
      desenhar(tempo) {
        f.drawImage(fundo, 0, 0);
        for (const p of pecas) {
          f.save(); f.translate(p.x, p.y);
          P.animado(f, E, geo, lv, p.pag, tempo, p.o, null);
          f.restore();
        }
      }
    };
  }

  async function gerar(op, progresso, cancelado) {
    const cena = preparar(op);
    let blob;
    if (op.formato === 'png') {
      cena.desenhar(0.02);
      progresso(0.6);
      blob = await new Promise(ok => cena.canvas.toBlob(ok, 'image/png'));
      if (!blob) throw new Error('o navegador não conseguiu montar a imagem');
      progresso(1);
    } else {
      const periodo = L.icones.PERIODO;
      blob = await L.gif.gravar({
        w: cena.largura, h: cena.altura, quadros: QUADROS, atraso: ATRASO, progresso, cancelado,
        pintar(i) { cena.desenhar(i / QUADROS * periodo); return cena.ctx.getImageData(0, 0, cena.largura, cena.altura); }
      });
      if (!blob) return null;
    }
    return { blob, largura: cena.largura, altura: cena.altura, nome: nomeDoArquivo(op.formato) };
  }

  function nomeDoArquivo(ext) {
    const t = (L.estado.livro.titulo.texto || 'livro de afinidades').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    return (t || 'livro-de-afinidades') + '.' + ext;
  }

  L.exportar = { gerar, medidas(op) { const c = compor(op); return [c.w * c.E, c.h * c.E]; } };
})(window.Livro = window.Livro || {});
