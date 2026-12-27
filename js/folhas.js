/*
 * Movimento: relógio das animações e folhas de papel que se curvam ao virar.
 */
(function (L) {
  'use strict';

  const calma = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Chama fn(ms) até durar "dur". O setTimeout garante o fim mesmo se a aba
     estiver escondida e o navegador segurar o requestAnimationFrame. */
  function animar(dur, fn) {
    return new Promise((fim) => {
      const inicio = performance.now();
      let raf = 0, tempo = 0;
      const passo = () => {
        cancelAnimationFrame(raf); clearTimeout(tempo);
        const ms = performance.now() - inicio;
        fn(Math.min(ms, dur));
        if (ms >= dur) return fim();
        raf = requestAnimationFrame(passo); tempo = setTimeout(passo, 120);
      };
      passo();
    });
  }
  const vaiEVem = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const entre = (v) => Math.max(0, Math.min(1, v));

  /*
   * Uma folha é feita de tiras presas umas às outras. Girando cada tira um
   * pouco mais que a anterior, o papel se curva como papel.
   */
  class Folha {
    constructor(frente, verso, geo, tiras) {
      const n = this.n = tiras || 6;
      const passo = geo.W / n;
      this.raiz = document.createElement('div');
      this.raiz.className = 'folha';
      this.tiras = [];
      let pai = this.raiz;
      for (let i = 0; i < n; i++) {
        const t = document.createElement('div');
        t.className = 'tira';
        t.style.width = `calc(var(--u) * ${passo})`;
        t.style.left = i ? `calc(var(--u) * ${passo})` : '0';
        const f = this.face(frente, i * passo, passo, geo), v = this.face(verso, geo.W - (i + 1) * passo, passo, geo);
        v.el.classList.add('verso');
        t.append(f.el, v.el);
        pai.appendChild(t); pai = t;
        this.tiras.push({ el: t, f: f.sombra, v: v.sombra });
      }
    }
    face(origem, x, w, geo) {
      const el = document.createElement('div'); el.className = 'face';
      const c = document.createElement('canvas');
      const E = origem.width / geo.W;
      c.width = Math.round(w * E); c.height = origem.height;
      c.getContext('2d').drawImage(origem, -Math.round(x * E), 0);
      const sombra = document.createElement('div'); sombra.className = 'veu';
      el.append(c, sombra);
      return { el, sombra };
    }
    /* q: 0 = deitada à direita, 1 = deitada à esquerda. z separa folhas empilhadas. */
    posicionar(q, z) {
      const curva = Math.sin(q * Math.PI);
      const atraso = curva * 8.5;
      const base = -180 * q - curva * 10;
      let soma = 0;
      this.tiras.forEach((t, i) => {
        const a = i === 0 ? base : atraso * (i / this.n) * 1.1;
        soma += a;
        t.el.style.transform = (i === 0 ? `translateZ(${z || 0}px) ` : '') + `rotateY(${a.toFixed(2)}deg)`;
        const s = Math.abs(Math.sin(soma * Math.PI / 180));
        t.f.style.opacity = (s * 0.42).toFixed(3);
        t.v.style.opacity = (s * 0.3).toFixed(3);
      });
    }
  }

  L.movimento = { animar, vaiEVem, entre, Folha, get calmo() { return calma.matches; } };
})(window.Livro = window.Livro || {});
