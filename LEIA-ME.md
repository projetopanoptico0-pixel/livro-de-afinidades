# Livro de Afinidades

Um livro antigo, em pixel art, para anotar suas afinidades com outros jogadores e guardar como GIF ou PNG.
É um site estático: HTML, CSS e JavaScript, sem servidor, cadastro, instalação ou etapa de montagem.

Para ver no computador, abra `index.html` com dois cliques.

## Publicar no GitHub Pages

1. Crie um repositório público no GitHub.
2. Envie **o conteúdo** desta pasta para ele, com `index.html` na raiz (em *Add file > Upload files* dá para arrastar tudo).
3. Em *Settings > Pages*, escolha *Deploy from a branch*, o ramo `main` e a pasta `/ (root)`. Salve.
4. Em um ou dois minutos o endereço aparece no topo dessa mesma tela.

## Como usar

- **Capa:** clique no livro para abrir. A fita azul muda couro, metal, emblema, título e letras.
- **Anotar:** as duas folhas têm a sua lista. Escreva em "novo nome", na esquerda ou na direita, e aperte Enter. Dá para anotar vários em seguida; quando a folha enche, o próximo nome vai para a seguinte.
- **Título:** fica no alto da primeira folha; clique nele para mudar. Se apagar tudo, a lista ocupa a folha inteira, e o título volta em *Letras > Título*.
- **Corações:** com o mouse, a metade esquerda de um coração vale meio e a direita vale inteiro; clicar no valor atual zera.
  No celular, tocar de novo no mesmo coração tira meio por vez. No teclado, setas ou números de 0 a 5.
- **Sinais:** traição, ódio, romance e família são independentes entre si e dos corações.
- **Coração com um 0:** deixa o jogador em 0 corações, com a escala vazia à mostra. Aparece ao lado do nome quando se toca ou passa o mouse na linha.
- **Coração riscado:** tira a escala de corações de um jogador e deixa só os sinais.
- **Páginas:** clique no canto dobrado, use as setas do teclado ou deslize o dedo.
- **No celular:** o livro abre com as duas folhas. Toque numa delas para chegar perto e escrever; a orelha *Folhas* volta a mostrar as duas.
- **Letras:** fonte, estilo, alinhamento, tamanho, espaços e cor, para os nomes ou para o título.
- **Salvar:** GIF animado ou PNG, das páginas abertas ou do livro inteiro.

## Onde ficam os dados

No `localStorage` do navegador de cada visitante. Nada é enviado a lugar nenhum, então ninguém vê nem altera o livro de outra pessoa.
Limpar os dados do navegador apaga o livro. Em janela anônima ele dura até a janela fechar.

## Arquivos

| Arquivo | O que faz |
| --- | --- |
| `js/arte.js` | Couro, papel, metal, madeira e ornamentos, desenhados por código |
| `js/icones.js` | Corações, caveira, aliança e as animações deles |
| `js/fonte-registro.js` | A fonte pixelada "Registro" |
| `js/texto.js` | Carrega as fontes e escreve em canvas |
| `js/estado.js` | Dados do livro e gravação |
| `js/pintor.js` | Diagramação; o mesmo desenho serve à tela e às imagens |
| `js/folhas.js` | Folhas que se curvam ao virar |
| `js/livro.js` | Abertura, páginas e edição |
| `js/paineis.js` | Folhas de letras, capa e salvar |
| `js/gif.js` | Gravador de GIF com worker embutido |
| `js/exportar.js` | Monta a imagem final |

Para mudar os valores iniciais (título, couro, fonte), edite `novoLivro` em `js/estado.js`.

## Créditos

O visual é inspirado no mod [Scholar](https://modrinth.com/mod/scholar), de mortuusars. Nenhum arquivo do mod ou do Minecraft é usado:
texturas, ícones e a fonte Registro foram desenhados para este projeto. Projeto de fã, sem ligação com a Mojang, a Microsoft ou o autor do mod.

Fontes livres (SIL Open Font License, textos em `fontes/licencas`): Jacquard 12, Jacquarda Bastarda 9, Pixelify Sans, IM Fell English, Almendra e La Belle Aurore.
