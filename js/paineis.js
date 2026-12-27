/*
 * Folhas soltas de opções: letras, capa e salvar.
 * São papéis pousados sobre o livro, e cada mudança aparece nele na hora.
 */
(function (L) {
  'use strict';

  const el = (id) => document.getElementById(id);
  const lv = () => L.estado.livro;
  let aberto = null, alvo = 'nomes', quemAbriu = null, geracao = 0, urlAtual = null;
  const saida = { formato: 'gif', alcance: 'aberta', tamanho: 'media', fase: 'escolha', q: 0, pronto: null, erro: '' };

  /* ---------- peças ---------- */
  function h(tag, props, ...filhos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'estilo') Object.assign(n.style, v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...filhos.flat().filter(f => f !== null && f !== undefined));
    return n;
  }
  const icone = (nome, cor) => L.icones.elemento(nome, cor);
  function celula(chave, conteudo, op) {
    return h('button', {
      type: 'button', class: 'celula ' + (op.classe || ''), 'data-chave': chave, 'aria-label': op.rotulo, 'data-dica': op.dica,
      'aria-pressed': op.ligado === undefined ? null : String(!!op.ligado), disabled: op.travado, onclick: op.ao
    }, conteudo);
  }
  const linha = (rotulo, ...c) => h('div', { class: 'opcao' }, rotulo ? h('span', { class: 'rotulo' }, rotulo) : null, h('div', { class: 'grupo' }, ...c));

  function passos(rotulo, chave, valor, min, max, ao, passo) {
    const p = passo || 1;
    return linha(rotulo,
      celula(chave + '-', '-', { rotulo: 'Diminuir: ' + rotulo, travado: valor <= min, ao: () => ao(Math.max(min, valor - p)) }),
      h('output', { class: 'valor' }, String(valor)),
      celula(chave + '+', '+', { rotulo: 'Aumentar: ' + rotulo, travado: valor >= max, ao: () => ao(Math.min(max, valor + p)) }));
  }

  function escolhaDeFonte(letra, mudar) {
    const F = L.texto.FONTES, i = Math.max(0, F.findIndex(f => f.id === letra.fonte)), f = F[i];
    const ir = (d) => () => mudar({ fonte: F[(i + d + F.length) % F.length].id });
    const nome = h('span', { class: 'amostra', 'aria-live': 'polite' }, f.nome);
    nome.style.fontFamily = `"${f.familia}", serif`;
    nome.style.fontSize = `calc(var(--u) * ${8.5 * f.escala})`;
    return h('div', { class: 'opcao fonte' },
      celula('fonte-', icone('anterior'), { rotulo: 'Fonte anterior', ao: ir(-1) }), nome,
      celula('fonte+', icone('proximo'), { rotulo: 'Próxima fonte', ao: ir(1) }));
  }

  function estilos(letra, mudar, comSublinhado) {
    const f = L.texto.porId(letra.fonte);
    const b = (chave, s, rotulo, pode) => celula(chave, h('span', { class: chave }, s), {
      rotulo: pode ? rotulo : `${rotulo}: a fonte ${f.nome} não tem`, dica: pode ? rotulo : 'Esta fonte não tem', ligado: pode && letra[chave], travado: !pode,
      ao: () => mudar({ [chave]: !letra[chave] })
    });
    return [b('negrito', 'N', 'Negrito', !!f.negrito), b('italico', 'I', 'Itálico', !!f.italico), comSublinhado ? b('sublinhado', 'S', 'Sublinhado', true) : null];
  }

  function corantes(chave, valor, campo, mudar, livre) {
    const itens = L.arte.CORANTES.map(c => h('button', {
      type: 'button', class: 'tinta', 'data-chave': chave + c.id, 'aria-label': c.nome, 'data-dica': c.nome, 'aria-pressed': String(valor === c.id),
      estilo: { background: c[campo] }, onclick: () => mudar(c.id)
    }));
    if (livre) {
      const proprio = valor[0] === '#';
      const i = h('input', { type: 'color', value: proprio ? valor : L.texto.corDe(valor), 'aria-label': 'Outra cor', 'data-chave': chave + 'livre' });
      i.addEventListener('input', () => mudar(i.value, true));
      i.addEventListener('change', () => mudar(i.value));
      itens.push(h('label', { class: 'tinta livre', 'data-dica': 'Outra cor', 'aria-pressed': String(proprio), estilo: proprio ? { background: valor } : {} }, icone('pincel'), i));
    }
    return h('div', { class: 'corantes' + (livre ? ' com-livre' : '') }, itens);
  }

  /* ---------- folha das letras ---------- */
  function folhaLetras() {
    const titulo = alvo === 'titulo', letra = (titulo ? lv().titulo : lv().nomes).letra;
    const mudar = (v, semRefazer) => {
      L.estado.mudar(d => { Object.assign((titulo ? d.titulo : d.nomes).letra, v); });
      if (!semRefazer) refazer();
    };
    const trocarAlvo = (a) => async () => { alvo = a; await aproximar(); refazer(); };
    const partes = [
      h('div', { class: 'abas', role: 'group', 'aria-label': 'O que mudar' },
        celula('alvo-nomes', 'Nomes', { ligado: !titulo, ao: trocarAlvo('nomes') }),
        celula('alvo-titulo', 'Título', { ligado: titulo, ao: trocarAlvo('titulo') }))
    ];
    if (titulo) {
      const campo = h('input', { type: 'text', class: 'campo', maxlength: 48, value: lv().titulo.texto, 'aria-label': 'Título da página', 'data-chave': 'texto-titulo', spellcheck: 'false' });
      campo.addEventListener('input', () => L.estado.mudar(d => { d.titulo.texto = campo.value; }));
      partes.push(campo);
    }
    const alinhar = ['esquerda', 'centro', 'direita'].map(a => celula('al-' + a, icone(a), {
      rotulo: { esquerda: 'Alinhar à esquerda', centro: 'Centralizar', direita: 'Alinhar à direita' }[a], ligado: letra.alinhar === a, ao: () => mudar({ alinhar: a })
    }));
    partes.push(
      escolhaDeFonte(letra, mudar),
      h('div', { class: 'opcao estilos' }, h('div', { class: 'grupo' }, estilos(letra, mudar, true)), h('div', { class: 'grupo' }, alinhar)),
      passos('Tamanho', 'tam', letra.tam, titulo ? 9 : 7, titulo ? 26 : 14, v => mudar({ tam: v })),
      passos('Entre letras', 'esp', letra.esp, -1, 6, v => mudar({ esp: v })),
      passos('Entre linhas', 'ent', letra.entre, 0, 24, v => mudar({ entre: v })),
      corantes('tinta-', letra.cor, 'tinta', (v, arrasto) => mudar({ cor: v }, arrasto), true),
      celula('padrao', 'Voltar ao original', {
        classe: 'larga', ao: () => { const p = L.estado.novoLivro(); mudar((titulo ? p.titulo : p.nomes).letra); }
      }));
    return ['Letras', partes];
  }

  /* ---------- folha da capa ---------- */
  function folhaCapa() {
    const c = lv().capa;
    const mudar = (v, semRefazer) => { L.estado.mudar(d => { Object.assign(d.capa, v); }, 'capa'); if (!semRefazer) refazer(); };
    const mudarLetra = (v, arrasto) => mudar({ letra: Object.assign({}, c.letra, v) }, arrasto);
    const campo = (rotulo, chave, valor, max, ao) => {
      const i = h('input', { type: 'text', class: 'campo', maxlength: max, value: valor, placeholder: rotulo, 'aria-label': rotulo, 'data-chave': chave, spellcheck: 'false', autocomplete: 'off' });
      i.addEventListener('input', () => ao(i.value));
      return i;
    };
    const metais = Object.entries(L.arte.METAIS).map(([id, m]) => h('button', {
      type: 'button', class: 'tinta metal ' + id, 'data-chave': 'metal-' + id, 'aria-label': m.nome, 'data-dica': m.nome, 'aria-pressed': String(c.metal === id),
      estilo: m.tons ? { background: m.tons[3] } : {}, onclick: () => mudar({ metal: id })
    }));
    const IC = { coracao: 'coracao', partido: 'traicao', caveira: 'odio', alianca: 'romance' };
    const emblemas = Object.entries(L.arte.EMBLEMAS).map(([id, e]) => celula('emb-' + id, IC[id] ? icone(IC[id]) : '-', { rotulo: e.nome, dica: e.nome, ligado: c.emblema === id, ao: () => mudar({ emblema: id }) }));
    const etiqueta = (com) => () => {
      const v = { placa: com };
      // sem a etiqueta, a tinta escura some no couro
      if (!com && c.letra.cor === 'marrom') v.letra = Object.assign({}, c.letra, { cor: '#f0cf72' });
      if (com && c.letra.cor === '#f0cf72') v.letra = Object.assign({}, c.letra, { cor: 'marrom' });
      mudar(v);
    };
    return ['Capa', [
      campo('Título do livro', 'capa-titulo', c.titulo, 48, v => mudar({ titulo: v }, true)),
      campo('Seu nome', 'capa-dono', lv().dono, 24, v => L.estado.mudar(d => { d.dono = v.trimStart(); }, 'capa')),
      h('p', { class: 'rotulo' }, 'Couro'),
      corantes('couro-', c.couro, 'couro', v => mudar({ couro: v })),
      linha('Metal', metais),
      h('div', { class: 'opcao emblemas', role: 'group', 'aria-label': 'Emblema' }, emblemas),
      escolhaDeFonte(c.letra, mudarLetra),
      h('div', { class: 'opcao estilos' }, h('div', { class: 'grupo' }, estilos(c.letra, mudarLetra, false)),
        h('div', { class: 'grupo' },
          celula('placa-sim', 'Papel', { rotulo: 'Título em etiqueta de papel', ligado: c.placa, ao: etiqueta(true) }),
          celula('placa-nao', 'Couro', { rotulo: 'Título gravado no couro', ligado: !c.placa, ao: etiqueta(false) }))),
      passos('Tamanho', 'ctam', c.letra.tam, 8, 24, v => mudarLetra({ tam: v })),
      passos('Entre letras', 'cesp', c.letra.esp, -1, 6, v => mudarLetra({ esp: v })),
      corantes('ctinta-', c.letra.cor, 'tinta', (v, arrasto) => mudarLetra({ cor: v }, arrasto), true),
      celula('em-branco', 'Começar livro novo', { classe: 'larga perigo', ao: recomecar })
    ]];
  }

  function recomecar() {
    const antigo = JSON.parse(JSON.stringify(lv()));
    L.estado.trocar(L.estado.novoLivro());
    refazer();
    L.avisar('Livro novo, em branco.', 'Desfazer', () => { L.estado.trocar(antigo); refazer(); });
  }

  /* ---------- folha de salvar ---------- */
  function folhaSalvar() {
    const trocar = (k, v) => () => { saida[k] = v; saida.fase = 'escolha'; refazer(); };
    const grupo = (rotulo, k, itens) => h('div', { class: 'abas', role: 'group', 'aria-label': rotulo },
      itens.map(([v, s]) => celula(k + v, s, { ligado: saida[k] === v, travado: saida.fase === 'gerando', ao: trocar(k, v) })));
    const partes = [];
    if (saida.fase === 'pronto') {
      const p = saida.pronto;
      partes.push(
        h('div', { class: 'previa' }, h('img', { src: urlAtual, alt: 'Prévia da imagem gerada', width: p.largura, height: p.altura })),
        h('p', { class: 'nota' }, `${p.largura} x ${p.altura}, ${peso(p.blob.size)}`),
        h('a', { class: 'celula larga forte', href: urlAtual, download: p.nome, 'data-chave': 'baixar' }, `Baixar ${saida.formato.toUpperCase()}`),
        celula('outra', 'Fazer outra', { classe: 'larga', ao: () => { saida.fase = 'escolha'; refazer(); } }));
      return ['Salvar', partes];
    }
    const [w, a] = L.exportar.medidas(saida);
    partes.push(
      grupo('Formato', 'formato', [['gif', 'GIF animado'], ['png', 'PNG parado']]),
      grupo('Páginas', 'alcance', [['aberta', 'Páginas abertas'], ['inteiro', 'Livro inteiro']]),
      grupo('Tamanho', 'tamanho', [['pequena', 'Pequena'], ['media', 'Média'], ['grande', 'Grande']]),
      h('p', { class: 'nota' }, `${w} x ${a} pixels`));
    if (saida.fase === 'gerando') {
      partes.push(
        h('div', { class: 'barra', role: 'progressbar', 'aria-label': 'Gerando a imagem', 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i')),
        celula('cancelar', 'Cancelar', { classe: 'larga', ao: () => { geracao++; saida.fase = 'escolha'; refazer(); } }));
    } else {
      partes.push(celula('gerar', saida.formato === 'gif' ? 'Gerar GIF' : 'Gerar PNG', { classe: 'larga forte', ao: gerar }));
      partes.push(h('p', { class: 'nota' }, saida.fase === 'erro' ? saida.erro : 'A imagem é feita aqui no seu aparelho e não é enviada a ninguém.'));
    }
    return ['Salvar', partes];
  }
  const peso = (n) => (n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

  async function gerar() {
    const minha = ++geracao;
    saida.fase = 'gerando'; refazer();
    const andar = (q) => {
      if (minha !== geracao) return;
      const b = el('painel').querySelector('.barra');
      if (b) { b.firstChild.style.width = Math.round(q * 100) + '%'; b.setAttribute('aria-valuenow', Math.round(q * 100)); }
    };
    await new Promise(ok => setTimeout(ok, 40));
    try {
      const r = await L.exportar.gerar({ formato: saida.formato, alcance: saida.alcance, tamanho: saida.tamanho }, andar, () => minha !== geracao);
      if (!r || minha !== geracao) return;
      if (urlAtual) URL.revokeObjectURL(urlAtual);
      urlAtual = URL.createObjectURL(r.blob);
      saida.pronto = r; saida.fase = 'pronto';
    } catch (e) {
      if (minha !== geracao) return;
      saida.fase = 'erro'; saida.erro = 'Não deu para gerar: ' + e.message + '. Tente um tamanho menor.';
    }
    if (aberto === 'salvar') { refazer(); const b = el('painel').querySelector('[data-chave="baixar"]'); if (b) b.focus({ preventScroll: true }); }
  }

  /* ---------- abrir, trocar e fechar ---------- */
  const FOLHAS = { letras: folhaLetras, capa: folhaCapa, salvar: folhaSalvar };

  function refazer() {
    if (!aberto) return;
    const p = el('painel'), rol = p.querySelector('.rolagem'), topo = rol ? rol.scrollTop : 0;
    const chave = p.contains(document.activeElement) ? document.activeElement.dataset.chave : null;
    const [titulo, partes] = FOLHAS[aberto]();
    p.setAttribute('aria-label', titulo);
    const corpo = h('div', { class: 'rolagem' }, partes);
    p.replaceChildren(
      h('header', {}, h('h2', {}, titulo), celula('fechar', icone('fechar'), { rotulo: 'Fechar esta folha', classe: 'fechar', ao: fechar })), corpo);
    corpo.scrollTop = topo;
    if (chave) { const n = p.querySelector(`[data-chave="${CSS.escape(chave)}"]`); if (n && !n.disabled) n.focus({ preventScroll: true }); else p.focus({ preventScroll: true }); }
  }

  /* Deixa à mostra a página que está sendo mudada e pousa a folha na outra. */
  async function aproximar() {
    if (L.livro.estado !== 'aberto') { el('painel').dataset.lado = 'dir'; return; }
    if (aberto === 'letras' && alvo === 'titulo') await L.livro.irPara(0);
    const a = L.livro.atual, pg = L.livro.paginas;
    const soDireita = !pg[a].itens.length && pg[a + 1].itens.length;
    el('painel').dataset.lado = aberto === 'letras' && (alvo === 'titulo' || !soDireita) ? 'dir' : 'esq';
  }

  async function abrir(nome, botao) {
    if (aberto === nome) return fechar();
    aberto = nome; quemAbriu = botao || document.activeElement;
    if (nome === 'letras') alvo = 'nomes';
    if (nome === 'salvar' && saida.fase !== 'gerando') saida.fase = 'escolha';
    await aproximar();
    const p = el('painel');
    papel(p);
    p.hidden = false;
    document.body.dataset.painel = nome;
    L.livro.afastar();
    refazer();
    p.focus({ preventScroll: true });
  }
  function fechar() {
    if (!aberto) return;
    if (aberto === 'salvar') geracao++;
    if (saida.fase === 'gerando') saida.fase = 'escolha';
    aberto = null;
    delete document.body.dataset.painel;
    L.livro.enquadrar();
    const p = el('painel'); p.hidden = true; p.replaceChildren();
    if (quemAbriu && quemAbriu.isConnected) quemAbriu.focus({ preventScroll: true });
  }

  /* A janela mudou de tamanho ou girou. */
  async function reposicionar() {
    el('dica').hidden = true;
    if (!aberto) return;
    await aproximar(); papel(el('painel')); refazer();
  }

  const papeis = {};
  function papel(p) {
    const alto = L.livro.geo.alto, w = alto ? 159 : 146, alt = alto ? 150 : 196;
    const k = w + 'x' + alt;
    papeis[k] = papeis[k] || L.arte.folhaSolta(w, alt, 17).canvas().toDataURL();
    p.style.backgroundImage = `url(${papeis[k]})`;
  }

  /* ---------- avisos e dicas ---------- */
  let sumir = 0;
  L.avisar = function (texto, acao, ao) {
    const a = el('aviso');
    a.replaceChildren(h('span', {}, texto));
    if (acao) a.append(h('button', { type: 'button', class: 'celula', onclick: () => { ao(); a.hidden = true; } }, acao));
    a.hidden = false;
    clearTimeout(sumir);
    sumir = setTimeout(() => { a.hidden = true; }, acao ? 7000 : 3500);
  };

  function dicas() {
    const d = el('dica');
    let apagarDica = 0;
    const mostrar = (alvoD) => {
      const t = alvoD.getAttribute('data-dica'); if (!t) return;
      d.textContent = t; d.hidden = false;
      const r = alvoD.getBoundingClientRect(), b = d.getBoundingClientRect();
      const x = Math.max(4, Math.min(window.innerWidth - b.width - 4, r.left + r.width / 2 - b.width / 2));
      const acima = r.top - b.height - 6;
      d.style.left = Math.round(x) + 'px'; d.style.top = Math.round(acima > 4 ? acima : r.bottom + 6) + 'px';
    };
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const n = e.target.closest && e.target.closest('[data-dica]');
      if (n) mostrar(n); else d.hidden = true;
    });
    document.addEventListener('focusin', (e) => { if (e.target.matches('[data-dica]:focus-visible')) mostrar(e.target); else d.hidden = true; });
    let toque = false;
    document.addEventListener('pointerdown', (e) => { d.hidden = true; toque = e.pointerType === 'touch'; });
    // no toque não há mouse parado em cima: o nome do sinal aparece por um instante
    document.addEventListener('click', (e) => {
      const n = toque && e.target.closest('.sinal, .ferramenta');
      if (n && n.isConnected) { mostrar(n); clearTimeout(apagarDica); apagarDica = setTimeout(() => { d.hidden = true; }, 1300); }
    });
  }

  function iniciar() {
    dicas();
    for (const [id, nome] of [['orelha-escrever', 'pena'], ['orelha-letras', 'letras'], ['orelha-capa', 'capa'], ['orelha-salvar', 'salvar'], ['orelha-folhas', 'folhas']]) el(id).prepend(icone(nome));
    el('fita').prepend(icone('pincel'));
    el('orelha-escrever').addEventListener('click', () => { fechar(); L.livro.escreverNovo(); });
    el('orelha-letras').addEventListener('click', (e) => abrir('letras', e.currentTarget));
    el('orelha-salvar').addEventListener('click', (e) => abrir('salvar', e.currentTarget));
    el('orelha-capa').addEventListener('click', async () => { await L.livro.fechar(); abrir('capa', el('fita')); });
    el('fita').addEventListener('click', (e) => abrir('capa', e.currentTarget));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && aberto && !e.defaultPrevented) fechar(); });
  }

  L.paineis = { iniciar, abrir, fechar, refazer, reposicionar, get aberto() { return aberto; } };
})(window.Livro = window.Livro || {});
