/* Põe o livro na mesa: fontes, dados guardados e, por fim, a capa. */
(async function (L) {
  'use strict';
  try {
    await L.texto.carregar();
    L.estado.abrir();
    L.livro.iniciar();
    L.paineis.iniciar();
    if (!L.estado.gravaOk) L.avisar('Este navegador não deixa guardar. O livro se perde ao fechar a página.');

    const i = L.icones.elemento('coracao'), f = document.createElement('canvas');
    f.width = f.height = 33;
    const c = f.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(i, 0, 0, 33, 33);
    const l = document.createElement('link'); l.rel = 'icon'; l.href = f.toDataURL(); document.head.append(l);
    document.body.classList.add('pronto');
  } catch (e) {
    console.error(e);
    document.getElementById('falha').hidden = false;
  }
})(window.Livro);
