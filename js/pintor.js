/*
 * Diagramação e pintura das páginas e da capa.
 * O mesmo desenho serve à tela, às folhas que viram e às imagens exportadas:
 * o que se vê no livro é exatamente o que sai no PNG e no GIF.
 */
(function (L) {
  'use strict';
  const T = () => L.texto, I = () => L.icones, A = () => L.arte;

  const X0 = 15, LARG = 120;              // coluna de texto dentro da página
  const Y0 = 22;                          // topo da primeira linha
  const PASSO = 12, MARCAS_X = 65, PASSO_M = 13;
  const maxNome = (l) => LARG - (l.alinhar === 'centro' ? 52 : 39);   // o resto é dos três comandos da linha
  const SEPIA = '#9a6f43', APAGADO = '#b98f5e';

  // a moldura é um pouco deslocada para o lado da lombada; o texto acompanha
  const recuo = (lado) => (lado === 'esq' ? 3 : -3);
  const alturaLinha = (l) => l.tam + 15 + l.entre;
  const limite = (geo) => geo.H - 20;

  /* Título e dono no alto da primeira folha. Sem nenhum dos dois, a lista começa em cima. */
  function cabeca(livro, escrevendo) {
    const tem = !!livro.titulo.texto.trim() || escrevendo;
    if (!tem && !livro.dono) return null;
    const q = titulo(livro.titulo.texto || ' ', livro.titulo.letra), c = { q, tem, base: 19 + q.tam };
    let y = 19;
    if (tem) y += q.alt + 2;
    if (livro.dono) { c.dono = y + 8; y += 11; }
    c.regua = y + 3;
    c.fim = y + 9;
    return c;
  }

  /*
   * Distribui os jogadores pelas folhas. Cada um fica na folha em que foi anotado; o que
   * não couber (letra maior, folha mais curta) passa para o começo da seguinte.
   * Toda folha com espaço tem a sua linha de nome novo, e há sempre onde escrever no fim.
   */
  function paginar(livro, geo, escrevendoTitulo) {
    const l = livro.nomes.letra, h = alturaLinha(l), cabe = (y) => y + h - l.entre <= limite(geo) + 1;
    const porFolha = new Map(), paginas = [];
    let ultima = 1, sobra = [];
    for (const j of livro.jogadores) {
      if (!porFolha.has(j.folha)) porFolha.set(j.folha, []);
      porFolha.get(j.folha).push(j.id);
      ultima = Math.max(ultima, j.folha);
    }
    for (let i = 0; i <= ultima || sobra.length || i % 2 || !paginas.slice(-2).some(p => p.novo); i++) {
      const p = { itens: [], novo: null, cabeca: i ? null : cabeca(livro, escrevendoTitulo) };
      let y = p.cabeca ? p.cabeca.fim : Y0;
      sobra = sobra.concat(porFolha.get(i) || []);
      while (sobra.length && (cabe(y) || (i && !p.itens.length))) { p.itens.push({ id: sobra.shift(), y }); y += h; }
      if (!sobra.length && cabe(y)) p.novo = { y };
      paginas.push(p);
    }
    return paginas;
  }
  /* Onde fica cada parte de uma linha. Tela, toque e exportação usam isto. */
  function partes(livro, item, j, limpo) {
    const l = livro.nomes.letra, al = l.alinhar;
    // na imagem final só entram os sinais marcados, juntos; na tela cada um tem lugar fixo
    const ordem = I().ORDEM, vale = limpo ? ordem.filter(t => j.marcas[t]) : ordem, n = vale.length;
    const grupo = (j.escala ? 59 : 0) + (n ? (j.escala ? 6 : 0) + n * PASSO_M - 2 : 0);
    const dx = al === 'centro' ? Math.round((LARG - grupo) / 2) : al === 'direita' ? LARG - grupo : 0;
    const yi = item.y + l.tam + 3;
    const cx = X0 + dx, mx = cx + (j.escala ? MARCAS_X : 0);
    const nomeX = al === 'centro' ? X0 + LARG / 2 : al === 'direita' ? X0 + LARG : X0;
    const yf = item.y + Math.max(0, l.tam - 10);
    const ferramentas = al === 'esquerda' ? [X0 + LARG - 24, X0 + LARG - 11, X0 + LARG - 37] : al === 'direita' ? [X0 + 13, X0, X0 + 26] : [X0, X0 + LARG - 11, X0 + LARG - 24];
    return {
      base: item.y + l.tam, nomeX, yi, h: alturaLinha(l),
      coracoes: j.escala ? [0, 1, 2, 3, 4].map(n => cx + n * PASSO) : [],
      marcas: ordem.map(t => mx + Math.max(0, vale.indexOf(t)) * PASSO_M),
      escala: { x: ferramentas[0], y: yf }, lixo: { x: ferramentas[1], y: yf }, zero: { x: ferramentas[2], y: yf }
    };
  }

  /* ---------- fundo das páginas ---------- */
  const guardados = new Map();
  function guardar(chave, fn) {
    if (!guardados.has(chave)) {
      if (guardados.size > 40) guardados.delete(guardados.keys().next().value);
      guardados.set(chave, fn());
    }
    return guardados.get(chave);
  }
  const papel = (geo, lado) => guardar(`p${geo.H}${lado}`, () => A().pagina(geo.W, geo.H, lado, 3).canvas());
  const pastas = (geo, couro) => guardar(`c${geo.H}${couro}`, () => A().pastas(geo, A().corante(couro).couro).canvas());

  function ampliar(ctx, E, img, x, y) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x * E), Math.round(y * E), img.width * E, img.height * E);
  }

  /* Título da página: quebra em linhas e encolhe até caber no espaço que tem. */
  function titulo(texto, letra) {
    const max = 42, l = Object.assign({}, letra);
    for (; ;) {
      const q = T().quebrar(texto, l, 112, 3), n = Math.max(1, q.linhas.length);
      const alt = n * (q.tam + 1 + l.entre) - l.entre;
      if (alt <= max || q.tam <= 6) {
        const entre = alt > max && n > 1 ? Math.max(0, (max - n * (q.tam + 1)) / (n - 1)) : l.entre;
        return { linhas: q.linhas, tam: q.tam, passo: q.tam + 1 + entre, alt: Math.min(alt, max) };
      }
      l.tam = q.tam - 0.5;
    }
  }

  /* ---------- parte parada ---------- */
  function topo(ctx, E, livro, c, op) {
    const lt = livro.titulo.letra, meio = X0 + LARG / 2;
    if (c.tem && op.foco !== 'titulo') {
      const x = lt.alinhar === 'centro' ? meio : lt.alinhar === 'direita' ? X0 + LARG - 4 : X0 + 4;
      c.q.linhas.forEach((s, i) => T().escrever(ctx, E, s, x, c.base + i * c.q.passo, lt, { tam: c.q.tam }));
    }
    if (livro.dono) {
      const p = T().PADRAO, s = 'por ' + livro.dono;
      T().escrever(ctx, E, s, meio, c.dono, p, { alinhar: 'centro', cor: SEPIA, tam: T().caber(s, p, 8, 112) });
    }
    // fio com um losango no meio
    ctx.fillStyle = A().TINTA_ORNATO;
    const y = c.regua * E, fio = (x, dy, w) => ctx.fillRect(x * E, Math.round(y + dy * E), w * E, E);
    fio(X0 + 8, 0, 46); fio(X0 + 66, 0, 46);
    fio(meio - 1, -2, 2); fio(meio - 2, -1, 4); fio(meio - 3, 0, 6); fio(meio - 2, 1, 4); fio(meio - 1, 2, 2);
  }
  function lista(ctx, E, geo, livro, pag, op) {
    const l = livro.nomes.letra;
    if (pag.cabeca) topo(ctx, E, livro, pag.cabeca, op);
    pag.itens.forEach((item, n) => {
      const j = livro.jogadores.find(v => v.id === item.id);
      if (!j) return;
      const p = partes(livro, item, j, op.limpo);
      if (op.foco !== 'nome:' + j.id) {
        const tam = T().caber(j.nome, l, l.tam, maxNome(l));
        const r = T().escrever(ctx, E, j.nome, p.nomeX, p.base, l, { tam });
        const risco = op.risco && op.risco.id === j.id ? op.risco.q : 0;
        if (risco && r) {
          ctx.fillStyle = '#7a1f1a';
          ctx.fillRect(Math.round((r.x - 1) * E), Math.round((p.base - tam * 0.38) * E), Math.round((r.larg + 2) * risco * E), Math.ceil(E));
        }
      }
      if (n < pag.itens.length - 1) {
        ctx.fillStyle = A().TINTA_CLARA;
        const y = Math.round((p.yi + 11 + Math.min(1, l.entre / 2) + Math.max(0, l.entre - 3) / 2) * E);
        for (let x = 0; x < LARG; x += 3) ctx.fillRect((X0 + x) * E, y, E, E);
      }
    });
    if (!pag.itens.length && pag.novo && !op.limpo && op.numero === 1 && !livro.jogadores.length) {
      ['Escreva um nome.', 'Depois marque os', 'corações e os sinais', 'logo abaixo dele.'].forEach((s, i) =>
        T().escrever(ctx, E, s, X0, pag.novo.y + l.tam + 18 + i * 11, T().PADRAO, { cor: APAGADO }));
    }
    if (pag.novo && !op.limpo) {
      ctx.fillStyle = A().TINTA_ORNATO;
      const y = Math.round((pag.novo.y + l.tam + 3) * E);
      for (let x = 0; x < LARG - 15; x += 2) ctx.fillRect((X0 + x) * E, y, E, E);
      I().pena(ctx, E, X0 + LARG - 12, pag.novo.y + l.tam - 8);
    }
  }

  function dobra(ctx, E, geo, lado, n) {
    // canto da folha dobrado, convidando a virar
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      let cor;
      if (a + b < n - 1) cor = a + b > n - 4 ? '#d4b37e' : '#ecdcb0';
      else if (a + b === n - 1 || a === n - 1 || b === n - 1) cor = A().CONTORNO_PAPEL;
      else cor = a + b < n + 2 ? '#e7cf9e' : a > n - 4 || b > n - 4 ? '#fef6df' : '#f7e9c6';
      const x = lado === 'dir' ? geo.W - 8 - a : 7 + a;
      ctx.fillStyle = cor;
      ctx.fillRect(x * E, (geo.H - 5 - b) * E, E, E);
    }
  }

  /* op: {limpo, foco, risco, cantos:{prox,ant}, cantoVivo, numero, lado} */
  function parado(ctx, E, geo, livro, pag, op) {
    ctx.clearRect(0, 0, geo.W * E, geo.H * E);
    ampliar(ctx, E, papel(geo, op.lado), 0, 0);
    if (pag) {
      ctx.save(); ctx.translate(recuo(op.lado) * E, 0);
      lista(ctx, E, geo, livro, pag, op);
      ctx.restore();
      if (op.numero > 1) T().escrever(ctx, E, String(op.numero), geo.W / 2, geo.H - 14, T().PADRAO, { alinhar: 'centro', cor: '#cfac78' });
    }
    if (op.cantos && !op.limpo) {
      if (op.cantos.prox && op.lado === 'dir') dobra(ctx, E, geo, 'dir', op.cantoVivo === 'prox' ? 19 : 14);
      if (op.cantos.ant) dobra(ctx, E, geo, 'esq', op.cantoVivo === 'ant' ? 19 : 14);
    }
  }

  /* ---------- parte viva: ícones, brilhos e respingos ---------- */
  const suave = (v) => { v = Math.max(0, Math.min(1, v)); return 1 - Math.pow(1 - v, 3); };

  function coracaoEnchendo(ctx, E, x, y, de, para, q, f) {
    if (q >= 1 || de === para) return I().coracao(ctx, E, x, y, para, f);
    const enche = para > de;
    I().coracao(ctx, E, x, y, enche ? de : para, 0, { semBrilho: true });
    const alt = 12 * (enche ? q : 1 - q);
    ctx.save(); ctx.beginPath();
    ctx.rect((x - 1) * E, (y + 11 - alt) * E, 13 * E, (alt + 1) * E); ctx.clip();
    I().coracao(ctx, E, x, y, enche ? para : de, 0, { semBrilho: true });
    ctx.restore();
  }

  /*
   * tempo em segundos. vivo (só na tela): {agora, enchendo, carimbos, sobre, ativo, faiscas}
   */
  function animado(ctx, E, geo, livro, pag, tempo, op, vivo) {
    ctx.save(); ctx.translate(recuo(op.lado) * E, 0);
    icones(ctx, E, geo, livro, pag, tempo, op, vivo);
    ctx.restore();
  }
  function icones(ctx, E, geo, livro, pag, tempo, op, vivo) {
    ctx.imageSmoothingEnabled = false;
    vivo = vivo || {};
    const f0 = tempo / I().PERIODO;
    if (!pag) return;
    pag.itens.forEach((item, n) => {
      const j = livro.jogadores.find(v => v.id === item.id);
      if (!j) return;
      const p = partes(livro, item, j, op.limpo), f = f0 + n * 0.13;
      const sobre = vivo.sobre && vivo.sobre.id === j.id ? vivo.sobre : null;
      const ativo = vivo.ativo === j.id || !!sobre;
      const ench = vivo.enchendo && vivo.enchendo.get(j.id);
      p.coracoes.forEach((x, i) => {
        const nivel = (v) => Math.max(0, Math.min(1, v - i));
        if (sobre && sobre.valor !== undefined && !ench) {
          // prévia: o que ficará marcado aparece meio transparente
          const fica = nivel(j.coracoes), sera = nivel(sobre.valor);
          I().coracao(ctx, E, x, p.yi, Math.min(fica, sera), I().frac(f - i * 0.045));
          if (fica !== sera) { ctx.globalAlpha = 0.5; I().coracao(ctx, E, x, p.yi, Math.max(fica, sera), 0, { semBrilho: true }); ctx.globalAlpha = 1; }
          return;
        }
        if (ench) {
          const ordem = ench.para > ench.de ? i - Math.floor(ench.de) : Math.ceil(ench.de) - 1 - i;
          const q = suave((vivo.agora - ench.inicio - Math.max(0, ordem) * 85) / 300);
          return coracaoEnchendo(ctx, E, x, p.yi, nivel(ench.de), nivel(ench.para), q, 0);
        }
        I().coracao(ctx, E, x, p.yi, nivel(j.coracoes), I().frac(f - i * 0.045));
      });
      I().ORDEM.forEach((t, i) => {
        const x = p.marcas[i], alvo = sobre && sobre.marca === t;
        if (j.marcas[t]) {
          const c = vivo.carimbos && vivo.carimbos.get(j.id + t);
          let e = 1;
          if (c !== undefined) { const q = (vivo.agora - c) / 380; e = q >= 1 ? 1 : q < 0.45 ? 1.7 - q * 1.9 : 0.85 + (q - 0.45) * 0.28; }
          I().marca(ctx, E, t, x, p.yi - (alvo ? 1 : 0), f + 0.2 + i * 0.21, e);
        } else if (!op.limpo) I().fantasma(ctx, E, t, x, p.yi - (alvo ? 1 : 0), alvo ? 1 : ativo ? 0.75 : 0.27);
      });
      if (!op.limpo && ativo) {
        const s = sobre && sobre.ferramenta;
        if (j.escala) I().comando(ctx, E, 'zero', p.zero.x, p.zero.y, SEPIA, s === 'zero' ? 1 : j.coracoes ? 0.55 : 0.25);
        I().comando(ctx, E, j.escala ? 'semcoracao' : 'comcoracao', p.escala.x, p.escala.y, SEPIA, s === 'escala' ? 1 : 0.55);
        I().comando(ctx, E, 'lixeira', p.lixo.x, p.lixo.y, s === 'lixo' ? '#a3211b' : SEPIA, s === 'lixo' ? 1 : 0.55);
      }
    });
    if (vivo.faiscas) for (const s of vivo.faiscas) {
      const q = (vivo.agora - s.inicio) / s.dura;
      if (q < 0 || q > 1) continue;
      const x = s.x + s.vx * suave(q), y = s.y + s.vy * suave(q) + 7 * q * q;
      if (s.estrela) I().cintilar(ctx, E, Math.round(x), Math.round(y), Math.sin(q * Math.PI), s.cor);
      else I().pix(ctx, E, Math.round(x), Math.round(y), s.cor, 1 - q * q);
    }
  }

  /* ---------- capa ---------- */
  function capa(ctx, E, geo, livro) {
    const w = geo.W + geo.M, h = geo.H + geo.V * 2, c = livro.capa;
    const q = T().quebrar(c.titulo || ' ', c.letra, 104, 3);
    const passo = Math.round(q.tam * 1.25), autor = livro.dono ? 12 : 0;
    const alt = Math.max(30, Math.round(q.linhas.length * passo + autor + (autor ? 20 : 17)));
    const chave = ['capa', h, c.couro, c.metal, c.emblema, c.placa, alt].join();
    const arte = guardar(chave, () => {
      const r = A().capa(w, h, { couro: A().corante(c.couro).couro, metal: c.metal, emblema: c.emblema, placa: c.placa, alturaPlaca: alt });
      // guarda onde há metal, para o reflexo que passa por ele
      const metal = [];
      const tons = c.metal === 'nenhum' ? [] : r.tons.slice(2);
      const alvo = new Set(tons.map(hex => { const [a, b, d] = A().lerCor(hex); return ((255 << 24) | (d << 16) | (b << 8) | a) >>> 0; }));
      r.tela.d.forEach((v, i) => { if (alvo.has(v)) metal.push([i % w, Math.floor(i / w)]); });
      return { img: r.tela.canvas(), placa: r.placa, metal };
    });
    ctx.clearRect(0, 0, w * E, h * E);
    ampliar(ctx, E, arte.img, 0, 0);
    const y = arte.placa.y + (alt - q.linhas.length * passo - autor) / 2 + q.tam + (passo - q.tam) / 2 - 0.5;
    q.linhas.forEach((s, i) => {
      const base = Math.round(y + i * passo);
      if (!c.placa) T().escrever(ctx, E, s, arte.placa.cx, base + 1, c.letra, { alinhar: 'centro', tam: q.tam, cor: '#1c0f12', alfa: 0.7 });
      T().escrever(ctx, E, s, arte.placa.cx, base, c.letra, { alinhar: 'centro', tam: q.tam });
    });
    if (autor) {
      const p = T().PADRAO, s = 'por ' + livro.dono;
      T().escrever(ctx, E, s, arte.placa.cx, Math.round(y + q.linhas.length * passo + 0.5), p,
        { alinhar: 'centro', cor: c.placa ? APAGADO : T().corDe(c.letra.cor), tam: T().caber(s, p, 8, 100) });
    }
    return arte;
  }

  function reflexoCapa(ctx, E, geo, arte, tempo) {
    const w = geo.W + geo.M, h = geo.H + geo.V * 2, volta = 7;
    ctx.clearRect(0, 0, w * E, h * E);
    const k = ((tempo % volta) / 2.2) * (w + h);
    if (k < w + h) for (const [x, y] of arte.metal) {
      const d = k - x - y;
      if (d >= 0 && d < 9) { ctx.fillStyle = d < 3 ? 'rgba(255,255,240,.85)' : 'rgba(255,248,214,.42)'; ctx.fillRect(x * E, y * E, E, E); }
    }
    const f = I().frac(tempo / volta);
    if (arte.metal.length) {
      I().cintilar(ctx, E, 24, 9, I().sino(f, 0.06, 0.05), '#fff6d0');
      I().cintilar(ctx, E, w - 9, h - 12, I().sino(f, 0.34, 0.05), '#fff6d0');
      I().cintilar(ctx, E, w - 12, 8, I().sino(f, 0.62, 0.05), '#fff6d0');
    }
  }

  L.pintor = {
    recuo, titulo, cabeca, X0, LARG, Y0, PASSO, PASSO_M, maxNome, alturaLinha, paginar, partes, papel, pastas, ampliar,
    parado, animado, capa, reflexoCapa
  };
})(window.Livro = window.Livro || {});
