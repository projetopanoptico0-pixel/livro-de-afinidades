/*
 * O livro na mesa: tamanho, abertura, páginas que viram e a edição das linhas.
 */
(function (L) {
  'use strict';
  const P = L.pintor, M = L.movimento;
  const el = (id) => document.getElementById(id);
  const dados = () => L.estado.livro;

  const geo = { W: 150, H: 192, M: 9, V: 8, u: 3, E: 3, alto: false, lupa: false, z: 1 };
  const vivo = { agora: 0, enchendo: new Map(), carimbos: new Map(), faiscas: [], sobre: null, ativo: null };
  let paginas = [], atual = 0, estado = 'fechado', ocupado = false;
  let foco = null, risco = null, cantoVivo = null, arteCapa = null, ultimoToque = 'mouse';
  let metades = {}, capa = {};
  let perto = null;      // no celular: a folha que está ampliada, 'esq' ou 'dir'

  /* ---------- medidas ---------- */
  /*
   * O livro aberto mostra sempre as duas folhas.
   * alto: janela em pé, com as orelhas embaixo e folhas mais compridas.
   * lupa: tela tão estreita que as duas folhas ficam pequenas para o dedo; o livro
   *       é desenhado no tamanho de uma folha, encolhe por z para mostrar as duas e
   *       volta ao tamanho cheio quando se toca numa delas.
   */
  function calcular() {
    const vw = window.innerWidth, vh = window.innerHeight, dpr = window.devicePixelRatio || 1;
    const alto = vw / vh < 1.12, duas = alto ? Math.min(vw / 322, vh / 242) : Math.min(vw / 360, vh / 213);
    const lupa = alto && duas < 1.7, ideal = lupa ? Math.min(vw / 163, vh / 242) : duas;
    const encaixe = Math.floor(ideal * dpr) / dpr;
    const n = encaixe / ideal >= (alto ? 0.95 : 0.8) ? encaixe : Math.floor(ideal * 20) / 20;
    return { alto, lupa, u: n, E: Math.max(1, Math.ceil(n * dpr - 0.01)), H: alto ? Math.max(192, Math.min(286, Math.floor(vh / n) - 50)) : 192, z: lupa ? duas / n : 1 };
  }
  function medir() {
    Object.assign(geo, calcular());
    if (!geo.lupa) perto = null;
    const r = document.documentElement, c = document.body.classList;
    r.style.setProperty('--u', geo.u + 'px');
    r.style.setProperty('--h', geo.H);
    c.toggle('largo', !geo.alto);
    c.toggle('alto', geo.alto);
    c.toggle('orelhas-curtas', !geo.alto && (window.innerWidth - 318 * geo.u) / 2 < 60 * geo.u);
    enquadrar();
  }

  /* Tamanho e lugar do livro na janela: as duas folhas, uma de perto, ou acima da folha de opções. */
  function enquadrar() {
    const { u: n, alto } = geo, vh = window.innerHeight, B = (geo.H + geo.V * 2) * n;
    let z = 1, zf = 1, x = 0, y = 0, yf = 0;
    if (alto && document.body.dataset.painel) {
      const livre = vh - Math.min(vh * 0.54, 178 * n) - 12;
      z = Math.min(geo.z, livre / B); zf = Math.min(1, livre / B);
      y = yf = 6 + livre / 2 - vh / 2;
    } else if (alto) {
      z = perto ? 1 : geo.z;
      x = perto ? (perto === 'esq' ? 79.5 : -79.5) * n : 0;
      y = yf = -13 * n;
    }
    const s = el('palco').style;
    s.setProperty('--z', z.toFixed(4)); s.setProperty('--zf', zf.toFixed(4));
    s.setProperty('--x', x.toFixed(2) + 'px'); s.setProperty('--y', y.toFixed(2) + 'px'); s.setProperty('--yf', yf.toFixed(2) + 'px');
    s.setProperty('--pe', (y + B * z / 2 - n).toFixed(2) + 'px');
    el('orelha-folhas').hidden = !perto;
  }

  /* No celular: amplia uma folha, ou volta a mostrar as duas (lado nulo). */
  function chegarPerto(lado) {
    if (!geo.lupa || ocupado || estado !== 'aberto') return;
    if (lado && L.paineis.aberto) L.paineis.fechar();
    perto = lado;
    if (el('aviso').textContent === CONVITE) el('aviso').hidden = true;
    enquadrar(); montar();
    metades[lado || 'dir'].raiz.focus({ preventScroll: true });
  }
  const ladoDe = (indice) => (indice % 2 ? 'dir' : 'esq');

  const novaTela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w * geo.E); c.height = Math.round(h * geo.E); return c; };
  function acertar(c, w, h) { c.width = Math.round(w * geo.E); c.height = Math.round(h * geo.E); c.style.width = `calc(var(--u) * ${w})`; c.style.height = `calc(var(--u) * ${h})`; }

  /* ---------- pintura ---------- */
  function opcoes(indice, lado) {
    return {
      lado, foco, risco, numero: indice + 1, cantoVivo,
      cantos: { prox: lado === 'dir' && atual + 2 < paginas.length, ant: lado === 'esq' && atual > 0 }
    };
  }
  function pintarMetade(m) {
    P.parado(m.fundo.getContext('2d'), geo.E, geo, dados(), paginas[m.indice], opcoes(m.indice, m.lado));
  }
  function pintar() { for (const m of ativas()) pintarMetade(m); }
  const ativas = () => [metades.esq, metades.dir];

  function retrato(indice, lado) {
    const c = novaTela(geo.W, geo.H), x = c.getContext('2d');
    P.parado(x, geo.E, geo, dados(), paginas[indice], opcoes(indice, lado));
    P.animado(x, geo.E, geo, dados(), paginas[indice], vivo.agora / 1000, { lado }, null);
    return c;
  }
  function emBranco(lado) {
    const c = novaTela(geo.W, geo.H);
    P.ampliar(c.getContext('2d'), geo.E, P.papel(geo, lado), 0, 0);
    return c;
  }

  function pintarPastas() {
    const img = P.pastas(geo, dados().capa.couro), w = geo.W + geo.M;
    for (const m of [metades.esq, metades.dir]) {
      const c = m.pasta.getContext('2d');
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, m.pasta.width, m.pasta.height);
      c.drawImage(img, m.lado === 'esq' ? 0 : w, 0, w, img.height, 0, 0, w * geo.E, img.height * geo.E);
    }
  }
  function pintarCapa() {
    arteCapa = P.capa(capa.frente.getContext('2d'), geo.E, geo, dados());
    const b = L.arte.bloco(geo.W + geo.M, geo.H + geo.V * 2, L.arte.corante(dados().capa.couro).couro).canvas();
    const c = capa.bloco.getContext('2d');
    c.clearRect(0, 0, capa.bloco.width, capa.bloco.height);
    P.ampliar(c, geo.E, b, 0, 0);
    const cor = L.arte.rampaCouro(L.arte.corante(dados().capa.couro).couro);
    const r = document.documentElement.style;
    r.setProperty('--couro', cor.base); r.setProperty('--couro-claro', cor.brilho);
    r.setProperty('--couro-escuro', cor.escuro); r.setProperty('--couro-fundo', cor.fundo); r.setProperty('--couro-luz', cor.claro);
    capa.botao.setAttribute('aria-label', 'Abrir o livro: ' + (dados().capa.titulo || 'sem título'));
    document.title = dados().capa.titulo || 'Livro de Afinidades';
  }

  function mesa() {
    // a madeira usa um pixel de arte inteiro, sem precisar da escala do livro
    const u = Math.max(2, Math.round(geo.u)), w = Math.ceil(window.innerWidth / u), h = Math.ceil(window.innerHeight / u);
    const t = L.arte.mesa(w, h, { raio: Math.hypot(w, h) * 0.56 }).canvas();
    const f = el('fundo');
    f.width = w; f.height = h; f.style.width = w * u + 'px'; f.style.height = h * u + 'px';
    f.getContext('2d').drawImage(t, 0, 0);
    const p = el('poeira'); p.width = w; p.height = h; p.style.width = w * u + 'px'; p.style.height = h * u + 'px';
  }

  /* ---------- montagem geral ---------- */
  function dimensionar() {
    medir();
    for (const m of [metades.esq, metades.dir]) {
      acertar(m.pasta, geo.W + geo.M, geo.H + geo.V * 2);
      acertar(m.fundo, geo.W, geo.H); acertar(m.viva, geo.W, geo.H);
    }
    acertar(capa.frente, geo.W + geo.M, geo.H + geo.V * 2);
    acertar(capa.reflexo, geo.W + geo.M, geo.H + geo.V * 2);
    acertar(capa.verso, geo.W + geo.M, geo.H + geo.V * 2);
    acertar(capa.bloco, geo.W + geo.M + 5, geo.H + geo.V * 2 + 5);
    mesa(); pintarPastas(); pintarCapa();
    atualizar();
    if (L.paineis) L.paineis.reposicionar();
  }

  /* Refaz a paginação, redesenha e remonta os campos, sem perder o foco. */
  function atualizar() {
    paginas = P.paginar(dados(), geo, foco === 'titulo');
    atual = Math.max(0, Math.min(atual - atual % 2, paginas.length - 2));
    distribuir();
  }
  function distribuir() {
    metades.esq.indice = atual; metades.dir.indice = atual + 1;
    pintar();
    if (estado === 'aberto') montar();
  }

  /* ---------- faíscas ---------- */
  const BRILHOS = {
    coracao: ['#ff9c86', '#ffd9b8', '#e2463f'], traicao: ['#b8506d', '#8f2a49', '#d9a0aa'],
    odio: ['#6b5a4a', '#ff8a3d', '#b6a27f'], romance: ['#bdf3f7', '#ffe48a', '#ffffff'], familia: ['#ffe48a', '#f2b824', '#fff6c2']
  };
  function faiscas(x, y, tipo, n) {
    if (M.calmo) return;
    const cores = BRILHOS[tipo];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.7, r = 7 + Math.random() * 7;
      vivo.faiscas.push({
        x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 3, vx: Math.cos(a) * r, vy: Math.sin(a) * r - 5,
        inicio: vivo.agora + Math.random() * 90, dura: 420 + Math.random() * 380, cor: cores[i % cores.length], estrela: i % 3 === 0
      });
    }
    if (vivo.faiscas.length > 90) vivo.faiscas.splice(0, vivo.faiscas.length - 90);
  }

  /* ---------- campos por cima do desenho ---------- */
  const u = (n) => `calc(var(--u) * ${n})`;
  function lugar(n, x, y, w, h) { n.style.left = u(x); n.style.top = u(y); n.style.width = u(w); n.style.height = u(h); return n; }
  function criar(tag, classe, atributos) {
    const n = document.createElement(tag);
    if (classe) n.className = classe;
    for (const k in atributos || {}) n.setAttribute(k, atributos[k]);
    return n;
  }
  /* Veste o campo com a letra da página, com a linha de base no mesmo lugar do desenho. */
  function vestir(campo, letra, tam, x, base, w, alt, alinhar) {
    const f = L.texto.porId(letra.fonte), corpo = tam * f.escala;
    const topo = base - ((alt - (f.sobe + f.desce) * corpo) / 2 + f.sobe * corpo);
    lugar(campo, x, topo, w, alt);
    Object.assign(campo.style, {
      fontFamily: `"${f.familia}", serif`, fontSize: u(corpo), lineHeight: u(alt),
      fontWeight: letra.negrito && f.negrito ? 700 : 400, fontStyle: letra.italico && f.italico ? 'italic' : 'normal',
      letterSpacing: letra.esp ? u(letra.esp) : 'normal',
      textAlign: { esquerda: 'left', centro: 'center', direita: 'right' }[alinhar || letra.alinhar || 'esquerda']
    });
    campo.style.setProperty('--tinta', L.texto.corDe(letra.cor));
  }
  function aoFocar(campo, chave) {
    campo.dataset.chave = chave;
    campo.addEventListener('focus', () => { foco = chave; pintar(); });
    campo.addEventListener('blur', () => { if (foco === chave) foco = null; pintar(); });
    campo.addEventListener('keydown', (e) => { if ((e.key === 'Enter' && !e.isComposing) || e.key === 'Escape') { e.preventDefault(); campo.blur(); } });
  }

  function montar() {
    const antes = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.chave : null;
    const sel = antes && 'selectionStart' in document.activeElement ? document.activeElement.selectionStart : null;
    vivo.sobre = null;
    for (const m of [metades.esq, metades.dir]) m.campos.textContent = '';
    for (const m of ativas()) montarMetade(m);
    if (antes) {
      const n = document.querySelector(`[data-chave="${CSS.escape(antes)}"]`);
      if (n) { n.focus({ preventScroll: true }); if (sel !== null && n.setSelectionRange) try { n.setSelectionRange(sel, sel); } catch (e) { /* tipo sem seleção */ } }
    }
  }

  function montarMetade(m) {
    const pag = paginas[m.indice], op = opcoes(m.indice, m.lado);
    if (!pag) return;
    const dx = P.recuo(m.lado);
    m.campos.style.left = u(dx);
    if (geo.lupa && !perto) {
      const b = criar('button', 'chegar', { type: 'button', 'aria-label': m.lado === 'esq' ? 'Chegar perto da página esquerda' : 'Chegar perto da página direita', 'data-chave': 'chegar-' + m.lado });
      lugar(b, -dx, 0, geo.W, geo.H);
      b.addEventListener('click', () => chegarPerto(m.lado));
      m.campos.append(b);
    } else {
      if (pag.cabeca && pag.cabeca.tem) montarTitulo(m, pag.cabeca);
      montarLista(m, pag);
    }
    for (const [qual, tem, rotulo] of [['ant', op.cantos.ant, 'Página anterior'], ['prox', op.cantos.prox, 'Próxima página']]) {
      if (!tem) continue;
      const b = criar('button', 'canto', { type: 'button', 'aria-label': rotulo, 'data-canto': qual, 'data-chave': 'canto-' + qual });
      lugar(b, (qual === 'prox' ? geo.W - 28 : 4) - dx, geo.H - 25, 24, 24);
      const acender = (v) => () => { cantoVivo = v; pintarMetade(m); };
      b.addEventListener('pointerenter', acender(qual)); b.addEventListener('pointerleave', acender(null));
      b.addEventListener('focus', acender(qual)); b.addEventListener('blur', acender(null));
      b.addEventListener('click', () => { cantoVivo = null; folhear(qual === 'prox' ? 1 : -1); });
      m.campos.append(b);
    }
  }

  function montarTitulo(m, c) {
    const lt = dados().titulo.letra;
    const titulo = criar('textarea', 'escrita', { rows: 3, maxlength: 48, spellcheck: 'false', 'aria-label': 'Título da página' });
    titulo.value = dados().titulo.texto;
    const ajustar = () => {
      const q = P.titulo(titulo.value || ' ', lt);
      vestir(titulo, lt, q.tam, P.X0 + 2, 19 + q.tam, P.LARG - 4, q.passo);
      titulo.style.height = u(q.passo * Math.max(1, q.linhas.length) + 2);
    };
    ajustar();
    titulo.addEventListener('input', () => {
      titulo.value = titulo.value.replace(/\n/g, ' ');
      L.estado.mudar(d => { d.titulo.texto = titulo.value; }, 'escrita');
      // se o título mudou de altura, a lista desce ou sobe junto
      if (P.cabeca(dados(), true).fim !== c.fim) atualizar(); else ajustar();
    });
    aoFocar(titulo, 'titulo');
    titulo.addEventListener('blur', () => setTimeout(() => { if (foco !== 'titulo' && !dados().titulo.texto.trim() && !ocupado) atualizar(); }, 0));
    m.campos.append(titulo);
  }
  function montarLista(m, pag) {
    const lv = dados(), l = lv.nomes.letra;
    const ul = criar('ul', 'linhas', { 'aria-label': m.lado === 'esq' ? 'Jogadores da folha esquerda' : 'Jogadores da folha direita' });
    for (const item of pag.itens) {
      const j = L.estado.jogador(item.id);
      if (j) ul.append(linha(m, item, j, l));
    }
    if (pag.novo) ul.append(linhaNova(pag.novo, l, m.indice));
    m.campos.append(ul);
  }

  function linha(m, item, j, l) {
    const p = P.partes(dados(), item, j);
    const li = criar('li', 'linha', { 'data-id': j.id });
    lugar(li, P.X0 - 3, item.y - 2, P.LARG + 6, p.h);
    const rel = (x, y) => [x - P.X0 + 3, y - item.y + 2];
    const passar = (mais) => { vivo.sobre = Object.assign({ id: j.id }, mais); };
    li.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') passar(); });
    li.addEventListener('pointerleave', () => { vivo.sobre = null; });
    li.addEventListener('pointerdown', (e) => { ultimoToque = e.pointerType; vivo.ativo = j.id; });
    li.addEventListener('focusin', () => { vivo.ativo = j.id; });

    const nome = criar('input', 'escrita', { type: 'text', maxlength: 24, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Nome do jogador' });
    nome.value = j.nome;
    const cabe = P.maxNome(l), sobra = P.LARG - cabe;
    const xNome = P.X0 + (l.alinhar === 'esquerda' ? 0 : l.alinhar === 'direita' ? sobra : sobra / 2);
    const ajustar = () => vestir(nome, l, L.texto.caber(nome.value, l, l.tam, cabe), rel(xNome, 0)[0], rel(0, p.base)[1], cabe, l.tam + 5);
    ajustar();
    aoFocar(nome, 'nome:' + j.id);
    let antigo = j.nome;
    nome.addEventListener('focus', () => { antigo = j.nome; });
    nome.addEventListener('input', () => {
      // um nome vazio nunca é guardado; ao sair do campo volta o anterior
      if (nome.value.trim()) L.estado.mudar(() => { L.estado.jogador(j.id).nome = nome.value; }, 'escrita');
      ajustar();
    });
    nome.addEventListener('blur', () => {
      const v = L.estado.jogador(j.id);
      if (!v) return;
      const limpo = nome.value.trim() || antigo;
      if (limpo !== v.nome || limpo !== nome.value) L.estado.mudar(() => { v.nome = limpo; }, 'escrita');
      nome.value = limpo; ajustar(); pintar();
    });
    li.append(nome);

    let rotular = () => {};
    if (j.escala) {
      const [sx, sy] = rel(p.coracoes[0] - 1, p.yi - 2);
      const s = criar('div', 'medida', { role: 'slider', tabindex: 0, 'aria-valuemin': 0, 'aria-valuemax': 5, 'data-chave': 'cor:' + j.id });
      lugar(s, sx, sy, 5 * P.PASSO + 1, 15);
      rotular = () => {
        const v = L.estado.jogador(j.id); if (!v) return;
        s.setAttribute('aria-label', 'Afeto por ' + v.nome); s.setAttribute('aria-valuenow', v.coracoes);
        s.setAttribute('aria-valuetext', String(v.coracoes).replace('.', ',') + ' de 5 corações');
      };
      rotular();
      const ler = (e) => {
        const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * (5 * P.PASSO + 1) - 1;
        const i = Math.max(0, Math.min(4, Math.floor(x / P.PASSO)));
        const agora = L.estado.jogador(j.id).coracoes;
        // com o mouse, a metade esquerda do coração vale meio
        if (e.pointerType === 'mouse' || (e.pointerType === undefined && ultimoToque === 'mouse')) {
          const v = x - i * P.PASSO < 5.5 ? i + 0.5 : i + 1;
          return v === agora ? 0 : v;
        }
        // com o dedo, tocar de novo no mesmo coração tira meio de cada vez
        return agora === i + 1 ? i + 0.5 : agora === i + 0.5 ? i : i + 1;
      };
      let ignorar = false;
      s.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !ignorar) passar({ valor: ler(e) }); });
      s.addEventListener('pointerleave', () => { ignorar = false; if (vivo.sobre) passar(); });
      s.addEventListener('click', (e) => {
        definirCoracoes(m, item, j.id, ler(e)); rotular();
        // depois do clique, a prévia espera o ponteiro sair, para não sugerir a retirada
        ignorar = true; if (vivo.sobre) passar();
      });
      s.addEventListener('keydown', (e) => {
        const v = L.estado.jogador(j.id).coracoes;
        const n = { ArrowRight: v + 0.5, ArrowUp: v + 0.5, ArrowLeft: v - 0.5, ArrowDown: v - 0.5, Home: 0, End: 5 }[e.key];
        if (n === undefined && !/^[0-5]$/.test(e.key)) return;
        e.preventDefault(); e.stopPropagation();
        definirCoracoes(m, item, j.id, Math.max(0, Math.min(5, n === undefined ? Number(e.key) : n))); rotular();
      });
      li.append(s);
    }

    L.icones.ORDEM.forEach((t, i) => {
      const { nome: rot } = L.icones.TIPOS[t];
      const b = criar('button', 'sinal', { type: 'button', 'aria-label': rot, 'aria-pressed': j.marcas[t], 'data-dica': rot, 'data-marca': t, 'data-chave': t + ':' + j.id });
      const [x, y] = rel(p.marcas[i] - 1, p.yi - 2);
      lugar(b, x, y, P.PASSO_M, 15);
      b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') passar({ marca: t }); });
      b.addEventListener('pointerleave', () => { if (vivo.sobre) passar(); });
      b.addEventListener('click', () => {
        const liga = L.estado.mudar(() => { const v = L.estado.jogador(j.id); return (v.marcas[t] = !v.marcas[t]); }, 'dados');
        b.setAttribute('aria-pressed', liga);
        if (liga) { vivo.carimbos.set(j.id + t, vivo.agora); faiscas(p.marcas[i] + 5.5, p.yi + 5, t, 11); vivo.faiscas.metade = m.lado; }
      });
      li.append(b);
    });

    const ferramenta = (onde, qual, rotulo, acao) => {
      const b = criar('button', 'ferramenta', { type: 'button', 'aria-label': rotulo + ' ' + j.nome, 'data-dica': rotulo.replace(':', ''), 'data-chave': qual + ':' + j.id });
      const [x, y] = rel(onde.x - 1, onde.y - 1);
      lugar(b, x, y, 13, 13);
      b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') passar(qual === 'zero' ? { ferramenta: qual, valor: 0 } : { ferramenta: qual }); });
      b.addEventListener('pointerleave', () => { if (vivo.sobre) passar(); });
      b.addEventListener('click', acao);
      li.append(b);
    };
    if (j.escala) ferramenta(p.zero, 'zero', 'Deixar em 0 corações:', () => { definirCoracoes(m, item, j.id, 0); rotular(); });
    ferramenta(p.escala, 'escala', j.escala ? 'Tirar os corações' : 'Pôr os corações', () => {
      L.estado.mudar(() => { const v = L.estado.jogador(j.id); v.escala = !v.escala; });
    });
    ferramenta(p.lixo, 'lixo', 'Apagar', () => apagar(j.id));
    return li;
  }

  function definirCoracoes(m, item, id, valor) {
    const j = L.estado.jogador(id), de = j.coracoes;
    if (valor === de) return;
    L.estado.mudar(() => { j.coracoes = valor; }, 'dados');
    if (M.calmo) return;
    vivo.enchendo.set(id, { de, para: valor, inicio: vivo.agora });
    if (valor > de) {
      const p = P.partes(dados(), item, j);
      for (let i = Math.floor(de); i < Math.ceil(valor); i++) faiscas(p.coracoes[i] + 5.5, p.yi + 5, 'coracao', 5);
      vivo.faiscas.metade = m.lado;
    }
  }

  const rascunhos = new Map();   // o que foi começado na linha de nome novo de cada folha
  function linhaNova(novo, l, folha) {
    const li = criar('li', 'linha nova');
    lugar(li, P.X0 - 3, novo.y - 2, P.LARG + 6, l.tam + 8);
    const campo = criar('input', 'escrita nova', {
      type: 'text', maxlength: 24, spellcheck: 'false', autocomplete: 'off', enterkeyhint: 'done',
      placeholder: 'novo nome', 'aria-label': 'Nome do novo jogador', 'data-chave': 'novo:' + folha
    });
    const ln = Object.assign({}, l, { alinhar: 'esquerda' });
    vestir(campo, ln, l.tam, 3, l.tam + 2, P.LARG - 16, l.tam + 5);
    campo.value = rascunhos.get(folha) || '';
    campo.addEventListener('focus', () => { vivo.ativo = null; });
    campo.addEventListener('input', () => {
      rascunhos.set(folha, campo.value);
      const t = L.texto.caber(campo.value, ln, l.tam, P.maxNome(l));
      vestir(campo, ln, t, 3, l.tam + 2, P.LARG - 16, l.tam + 5);
    });
    campo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); anotar(folha, true); }
      if (e.key === 'Escape') { campo.value = ''; rascunhos.delete(folha); campo.blur(); }
    });
    // sair do campo também anota; a espera deixa terminar o clique que tirou o foco
    campo.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== campo && campo.isConnected) anotar(folha, false); }, 220); });
    const b = criar('button', 'ferramenta', { type: 'button', 'aria-label': 'Anotar jogador', 'data-dica': 'Anotar' });
    lugar(b, P.LARG - 10, l.tam - 8, 14, 14);
    b.addEventListener('click', () => { if (campo.value.trim()) anotar(folha, false); else campo.focus(); });
    li.append(campo, b);
    return li;
  }

  async function anotar(folha, continuar) {
    const nome = (rascunhos.get(folha) || '').trim();
    if (!nome) return;
    rascunhos.delete(folha);
    const j = L.estado.novoJogador(nome, folha);
    const c = document.querySelector(`[data-chave="novo:${folha}"]`);
    if (c) c.value = '';
    vivo.ativo = j.id;
    L.estado.mudar(d => { d.jogadores.push(j); });
    if (!continuar) return;
    // folha cheia: o próximo nome vai para a seguinte que tiver espaço
    const i = paginas.findIndex((p, k) => k >= folha && p.novo);
    await escreverEm(i < 0 ? paginas.findIndex(p => p.novo) : i);
    vivo.ativo = j.id;
  }

  /* Vai até a folha e põe o cursor na linha de nome novo. */
  async function escreverEm(i) {
    if (geo.lupa && perto !== ladoDe(i)) { perto = ladoDe(i); enquadrar(); montar(); }
    await irPara(i);
    const n = document.querySelector(`[data-chave="novo:${i}"]`);
    if (n) n.focus({ preventScroll: true });
  }
  function escreverNovo() {
    // de preferência na folha que está de perto, depois nas que estão à mostra
    const abertas = [atual, atual + 1].filter(i => paginas[i].novo);
    const i = abertas.find(k => ladoDe(k) === perto);
    return escreverEm(i !== undefined ? i : abertas.length ? abertas[0] : paginas.findIndex(p => p.novo));
  }
  async function apagar(id) {
    if (risco) return;
    const i = dados().jogadores.findIndex(j => j.id === id), j = dados().jogadores[i];
    if (!j) return;
    if (!M.calmo) await M.animar(260, (ms) => { risco = { id, q: ms / 260 }; pintar(); });
    risco = null;
    L.estado.mudar(d => { const k = d.jogadores.findIndex(v => v.id === id); if (k >= 0) d.jogadores.splice(k, 1); });
    L.avisar(`${j.nome} saiu do livro.`, 'Desfazer', () => {
      L.estado.mudar(d => { if (!d.jogadores.some(v => v.id === id)) d.jogadores.splice(Math.min(i, d.jogadores.length), 0, j); });
    });
  }

  /* ---------- virar páginas ---------- */
  function folhear(sentido) {
    if (perto) {
      // de perto, passa primeiro para a outra folha aberta e só depois vira
      const outra = sentido > 0 ? 'dir' : 'esq';
      if (perto !== outra) return chegarPerto(outra);
      const destino = atual + sentido * 2;
      if (ocupado || destino < 0 || destino >= paginas.length) return;
      perto = sentido > 0 ? 'esq' : 'dir';
      enquadrar();
    }
    return irPara(atual + sentido * 2);
  }

  async function irPara(destino) {
    destino -= destino % 2;
    if (estado !== 'aberto' || ocupado || destino === atual || destino < 0 || destino >= paginas.length) return;
    const frente = destino > atual, de = atual;
    if (M.calmo) { atual = destino; distribuir(); return; }
    ocupado = true;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    for (const m of ativas()) m.campos.textContent = '';
    vivo.sobre = null; vivo.faiscas.length = 0;

    const da = retrato((frente ? de : destino) + 1, 'dir');
    const atras = retrato(frente ? destino : de, 'esq');
    const folha = new M.Folha(da, atras, geo);
    folha.posicionar(frente ? 0 : 1, 1);
    el('folhas').append(folha.raiz);
    atual = destino;
    if (frente) { metades.dir.indice = destino + 1; pintarMetade(metades.dir); }
    else { metades.esq.indice = destino; pintarMetade(metades.esq); }

    await M.animar(820, (ms) => {
      const q = M.vaiEVem(ms / 820);
      folha.posicionar(frente ? q : 1 - q, 1);
      const s = Math.sin(q * Math.PI) * 0.22;
      metades.dir.veu.style.opacity = s; metades.esq.veu.style.opacity = s;
    });
    metades.dir.veu.style.opacity = metades.esq.veu.style.opacity = 0;
    ocupado = false;
    atualizar();
    folha.raiz.remove();
  }

  /* ---------- abrir e fechar ---------- */
  function cenaDeAbertura() {
    const NF = 4;
    // o verso da capa é a pasta esquerda com a pilha de páginas
    const c = capa.verso.getContext('2d');
    c.clearRect(0, 0, capa.verso.width, capa.verso.height);
    c.drawImage(metades.esq.pasta, 0, 0);
    c.drawImage(emBranco('esq'), geo.M * geo.E, geo.V * geo.E);
    const brD = emBranco('dir'), brE = emBranco('esq');
    const folhas = [];
    for (let i = 0; i < NF; i++) {
      const ultima = i === NF - 1;
      const f = new M.Folha(brD, ultima ? retrato(atual, 'esq') : brE, geo);
      el('folhas').append(f.raiz); folhas.push(f);
    }
    const TOTAL = 1900;
    const em = (ms) => {
      const a = M.vaiEVem(M.entre(ms / 1150));
      capa.botao.style.transform = `translateZ(${((1 - a) * (NF + 3) * M.entre(ms / 200)).toFixed(2)}px) rotateY(${(-180 * a).toFixed(2)}deg)`;
      capa.sombraV.style.opacity = (Math.sin(a * Math.PI) * 0.35).toFixed(3);
      capa.sombraF.style.opacity = (a * 0.6).toFixed(3);
      folhas.forEach((f, i) => {
        const q = M.vaiEVem(M.entre((ms - 330 - i * 190) / 960));
        f.posicionar(q, (1 - q) * (NF - i) + q * (i + 1));
      });
      const c2 = M.vaiEVem(M.entre(ms / 1300));
      el('livro').style.setProperty('--aberto', c2.toFixed(4));
      capa.bloco.style.opacity = 1 - M.entre(ms / 500);
    };
    return { TOTAL, em, fim() { folhas.forEach(f => f.raiz.remove()); } };
  }

  function porEstado(novo) {
    estado = novo;
    document.body.dataset.livro = novo;
    capa.botao.disabled = novo !== 'fechado';
    el('orelhas').inert = novo !== 'aberto';
    capa.fita.inert = novo !== 'fechado';
    const repouso = novo === 'fechado' || novo === 'aberto';
    if (repouso) {
      el('livro').style.setProperty('--aberto', novo === 'aberto' ? 1 : 0);
      capa.botao.style.transform = ''; capa.bloco.style.opacity = '';
      capa.sombraV.style.opacity = capa.sombraF.style.opacity = 0;
    }
  }

  async function abrir() {
    if (estado !== 'fechado') return;
    L.paineis.fechar();
    atualizar();
    if (!M.calmo) {
      const cena = cenaDeAbertura();
      cena.em(0);
      porEstado('abrindo');
      await M.animar(cena.TOTAL, cena.em);
      porEstado('aberto'); distribuir(); cena.fim();
    } else { porEstado('aberto'); distribuir(); }
    metades.dir.raiz.focus({ preventScroll: true });
    if (geo.lupa && !avisado) { avisado = true; L.avisar(CONVITE); }
  }
  const CONVITE = 'Toque numa folha para chegar perto.';
  let avisado = false;

  async function fechar() {
    if (estado !== 'aberto' || ocupado) return;
    L.paineis.fechar();
    if (document.activeElement) document.activeElement.blur();
    for (const m of [metades.esq, metades.dir]) m.campos.textContent = '';
    if (!M.calmo) {
      const cena = cenaDeAbertura();
      cena.em(cena.TOTAL);
      porEstado('fechando');
      await M.animar(cena.TOTAL * 0.72, (ms) => cena.em(cena.TOTAL - ms / 0.72));
      porEstado('fechado'); cena.fim();
    } else porEstado('fechado');
    perto = null; enquadrar();
    capa.botao.focus({ preventScroll: true });
  }

  /* ---------- relógio ---------- */
  const graos = [];
  function poeira(t) {
    const p = el('poeira'), c = p.getContext('2d');
    c.clearRect(0, 0, p.width, p.height);
    if (M.calmo) return;
    while (graos.length < 26) graos.push({ x: Math.random(), y: Math.random(), v: 0.004 + Math.random() * 0.009, f: Math.random() * 9, d: Math.random() });
    for (const g of graos) {
      const y = ((g.y - t * g.v) % 1 + 1) % 1, x = g.x + Math.sin(t * 0.22 + g.f) * 0.018;
      const a = 0.12 + 0.34 * Math.max(0, Math.sin(t * 0.7 + g.f * 3)) * (1 - Math.abs(y - 0.5));
      c.fillStyle = `rgba(255,214,140,${a.toFixed(3)})`;
      c.fillRect(Math.floor(x * p.width), Math.floor(y * p.height), 1, 1);
    }
  }
  let ultimo = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (agora - ultimo < 30) return;
    ultimo = agora;
    desenharQuadro(agora);
  }
  function desenharQuadro(agora) {
    vivo.agora = agora;
    const t = agora / 1000;
    poeira(t);
    for (const [k, e] of vivo.enchendo) if (agora - e.inicio > 900) vivo.enchendo.delete(k);
    for (const [k, v] of vivo.carimbos) if (agora - v > 500) vivo.carimbos.delete(k);
    if (vivo.faiscas.length) { const m = vivo.faiscas.metade; vivo.faiscas = vivo.faiscas.filter(s => agora - s.inicio < s.dura); vivo.faiscas.metade = m; }
    if (estado !== 'aberto') {
      if (arteCapa) P.reflexoCapa(capa.reflexo.getContext('2d'), geo.E, geo, arteCapa, M.calmo ? 4 : t);
      if (estado === 'fechado') return;
    }
    for (const m of ativas()) {
      const c = m.viva.getContext('2d');
      c.clearRect(0, 0, m.viva.width, m.viva.height);
      const v = vivo.faiscas.metade === m.lado ? vivo : Object.assign({}, vivo, { faiscas: null });
      P.animado(c, geo.E, geo, dados(), paginas[m.indice], M.calmo ? 0 : t, opcoes(m.indice, m.lado), v);
    }
  }

  /* ---------- início ---------- */
  function iniciar() {
    for (const lado of ['esq', 'dir']) {
      const raiz = el('metade-' + lado), pagina = raiz.querySelector('.pagina');
      metades[lado] = {
        lado, raiz, indice: 0, pasta: raiz.querySelector('.pasta'), fundo: pagina.querySelector('.fundo-pagina'),
        viva: pagina.querySelector('.viva'), campos: pagina.querySelector('.campos'), veu: pagina.querySelector('.veu')
      };
    }
    const b = el('capa');
    capa = {
      botao: b, frente: b.querySelector('.frente-capa'), reflexo: b.querySelector('.reflexo'), verso: b.querySelector('.verso-capa'),
      sombraF: b.querySelector('.frente .veu'), sombraV: b.querySelector('.verso .veu'), bloco: el('bloco'), fita: el('fita')
    };
    porEstado('fechado');
    dimensionar();
    b.addEventListener('click', abrir);
    el('orelha-folhas').addEventListener('click', () => chegarPerto(null));
    // com o teclado, o foco pode ir para a folha que está fora da tela
    for (const m of ativas()) m.campos.addEventListener('focusin', () => {
      el('palco').scrollLeft = 0;
      if (perto && perto !== m.lado && !ocupado) { perto = m.lado; enquadrar(); }
    });

    let larguraAntes = window.innerWidth, espera = 0;
    window.addEventListener('resize', () => {
      // o teclado do celular encolhe a janela; isso não pode refazer a página
      const digitando = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if (digitando && window.innerWidth === larguraAntes) return;
      larguraAntes = window.innerWidth;
      clearTimeout(espera);
      espera = setTimeout(() => {
        const rodar = () => (ocupado || estado === 'abrindo' || estado === 'fechando' ? setTimeout(rodar, 200) : dimensionar());
        rodar();
      }, 120);
    });
    document.addEventListener('focusout', () => setTimeout(() => {
      const d = document.activeElement;
      if (geo.alto && !(d && /INPUT|TEXTAREA/.test(d.tagName)) && !ocupado && estado === 'aberto') {
        if (Math.abs(calcular().H - geo.H) > 2) dimensionar();
      }
    }, 350));

    document.addEventListener('keydown', (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.getAttribute('role') === 'slider' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') folhear(1);
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') folhear(-1);
    });
    let toque = null;
    el('palco').addEventListener('touchstart', (e) => { toque = e.touches.length === 1 && !e.target.closest('.painel') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    el('palco').addEventListener('touchend', (e) => {
      if (!toque) return;
      const dx = e.changedTouches[0].clientX - toque[0], dy = e.changedTouches[0].clientY - toque[1];
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.8) folhear(dx < 0 ? 1 : -1);
      toque = null;
    }, { passive: true });

    L.estado.aoMudar((tipo) => {
      if (tipo === 'dados') return;
      if (tipo === 'escrita') { pintar(); pintarCapa(); return; }
      if (tipo === 'tudo' || tipo === 'capa') { pintarPastas(); pintarCapa(); }
      if (tipo !== 'capa') { if (ocupado) return; atualizar(); }
    });
    requestAnimationFrame(quadro);
  }

  L.livro = {
    iniciar, abrir, fechar, irPara, folhear, escreverNovo, geo, enquadrar, criar, lugar, unidade: u, desenharQuadro,
    get estado() { return estado; }, get paginas() { return paginas; }, get atual() { return atual; },
    /* Mostra as duas folhas antes de pousar uma folha de opções. */
    afastar() { if (perto) { perto = null; montar(); } enquadrar(); }
  };
})(window.Livro = window.Livro || {});
