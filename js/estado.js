/*
 * O conteúdo do livro e a sua guarda.
 * Tudo fica no localStorage deste navegador. Nada sai do aparelho.
 */
(function (L) {
  'use strict';

  const CHAVE = 'livro-de-afinidades/v1';

  const novoLivro = () => ({
    versao: 2,
    dono: '',
    capa: {
      titulo: 'Livro de Afinidades', couro: 'vermelho', metal: 'ouro', emblema: 'coracao', placa: true,
      letra: { fonte: 'registro', cor: 'marrom', tam: 12, esp: 0, negrito: false, italico: false }
    },
    titulo: {
      texto: 'Livro de Afinidades',
      letra: { fonte: 'gotica', cor: 'marrom', tam: 12, esp: 0, entre: 2, alinhar: 'centro', negrito: false, italico: false, sublinhado: false }
    },
    nomes: { letra: { fonte: 'registro', cor: 'marrom', tam: 8, esp: 0, entre: 2, alinhar: 'esquerda', negrito: false, italico: false, sublinhado: false } },
    jogadores: []
  });

  /* ---------- leitura tolerante: um dado estranho nunca impede o livro de abrir ---------- */
  const texto = (v, max, padrao) => (typeof v === 'string' ? v.slice(0, max) : padrao);
  const numero = (v, a, b, padrao) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : padrao);
  const um = (v, opcoes, padrao) => (opcoes.includes(v) ? v : padrao);
  const cor = (v, padrao) => (typeof v === 'string' && (/^#[0-9a-f]{6}$/i.test(v) || L.arte.CORANTES.some(c => c.id === v)) ? v : padrao);

  function lerLetra(v, p) {
    v = v || {};
    const r = {
      fonte: um(v.fonte, L.texto.FONTES.map(f => f.id), p.fonte), cor: cor(v.cor, p.cor),
      tam: numero(v.tam, 6, 26, p.tam), esp: numero(v.esp, -1, 6, p.esp),
      negrito: !!v.negrito, italico: !!v.italico
    };
    if ('entre' in p) {
      r.entre = numero(v.entre, 0, 24, p.entre);
      r.alinhar = um(v.alinhar, ['esquerda', 'centro', 'direita'], p.alinhar);
      r.sublinhado = !!v.sublinhado;
    }
    return r;
  }

  function sanear(v) {
    const p = novoLivro();
    if (!v || typeof v !== 'object') return p;
    const c = v.capa || {}, t = v.titulo || {}, n = v.nomes || {};
    const vistos = new Set();
    // na versão 1 o título ocupava uma folha inteira; agora divide a folha com a lista
    const antigo = v.versao === 1 && t.letra && t.letra.tam === 15;
    return {
      versao: 2,
      dono: texto(v.dono, 24, ''),
      capa: {
        titulo: texto(c.titulo, 48, p.capa.titulo),
        couro: um(c.couro, L.arte.CORANTES.map(x => x.id), p.capa.couro),
        metal: um(c.metal, Object.keys(L.arte.METAIS), p.capa.metal),
        emblema: um(c.emblema, Object.keys(L.arte.EMBLEMAS), p.capa.emblema),
        placa: c.placa !== false,
        letra: lerLetra(c.letra, p.capa.letra)
      },
      titulo: { texto: texto(t.texto, 48, p.titulo.texto), letra: lerLetra(antigo ? Object.assign({}, t.letra, { tam: p.titulo.letra.tam }) : t.letra, p.titulo.letra) },
      nomes: { letra: lerLetra(n.letra, p.nomes.letra) },
      jogadores: (Array.isArray(v.jogadores) ? v.jogadores : []).filter(j => j && typeof j.nome === 'string').map(j => {
        let id = texto(j.id, 40, '') || novoId();
        while (vistos.has(id)) id = novoId();
        vistos.add(id);
        const m = j.marcas || {};
        return {
          id, nome: texto(j.nome, 24, ''),
          folha: Math.round(numero(j.folha, 0, 400, 1)),   // página em que foi anotado; antes tudo começava na direita
          coracoes: Math.round(numero(j.coracoes, 0, 5, 0) * 2) / 2,
          escala: j.escala !== false,
          marcas: Object.fromEntries(L.icones.ORDEM.map(k => [k, !!m[k]]))
        };
      })
    };
  }

  let contador = 0;
  const novoId = () => Date.now().toString(36) + '-' + (contador++).toString(36) + Math.random().toString(36).slice(2, 6);

  const ouvintes = new Set();
  let atual = null, temporizador = 0, gravaOk = true;

  function gravar() {
    clearTimeout(temporizador); temporizador = 0;
    try { localStorage.setItem(CHAVE, JSON.stringify(atual)); gravaOk = true; } catch (e) { gravaOk = false; }
    return gravaOk;
  }

  L.estado = {
    CHAVE,
    get livro() { return atual; },
    get gravaOk() { return gravaOk; },
    abrir() {
      let lido = null;
      try { lido = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { /* sem acesso ou texto inválido */ }
      atual = sanear(lido);
      gravar();
      window.addEventListener('pagehide', () => { if (temporizador) gravar(); });
      // o mesmo visitante com o livro aberto em duas abas
      window.addEventListener('storage', (e) => {
        if (e.key !== CHAVE) return;
        let v = null; try { v = JSON.parse(e.newValue); } catch (x) { return; }
        atual = sanear(v); avisar('tudo');
      });
    },
    /* tipo: 'tudo' refaz a página; 'dados' só redesenha. */
    mudar(fn, tipo) {
      const r = fn(atual);
      clearTimeout(temporizador);
      temporizador = setTimeout(gravar, 160);
      avisar(tipo || 'tudo');
      return r;
    },
    trocar(livro) { atual = sanear(livro); gravar(); avisar('tudo'); },
    aoMudar(fn) { ouvintes.add(fn); },
    novoLivro,
    novoJogador: (nome, folha) => ({
      id: novoId(), nome: nome.slice(0, 24), folha: folha || 0, coracoes: 0, escala: true,
      marcas: Object.fromEntries(L.icones.ORDEM.map(k => [k, false]))
    }),
    jogador: (id) => atual.jogadores.find(j => j.id === id)
  };
  function avisar(tipo) { for (const f of ouvintes) f(tipo); }
})(window.Livro = window.Livro || {});
