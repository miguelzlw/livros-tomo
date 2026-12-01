/*
 * COLINHA INÍCIO: este bloco muda textos e organização sem mexer na consulta.
 * colunasEstante controla os livros salvos; mostrarOutrasLeituras oculta a lista
 * secundária. O destaque e a página atual vêm do progresso guardado no banco.
 */
const INICIO = {
  titulo: 'Suas leituras',
  tituloEstante: 'Na sua estante',
  tituloOutras: 'Outras leituras',
  tituloVazio: 'Uma história espera por você.',
  textoVazio: 'Escolha um livro para começar. Sua leitura continua aqui.',
  colunasEstante: 4,
  mostrarOutrasLeituras: true, // Use false para ocultar essa seção.
};

async function inicio() {
  // As duas listas são carregadas juntas: progresso para retomar e livros salvos.
  const [leituras, salvos] = await Promise.all([
    dados.listarContinuarLendo(),
    dados.listarSalvosParaLer(),
  ]);
  const destaque = leituras[0];
  const livro = destaque?.livro;
  const totalPaginas = Math.max(1, Number(destaque?.total_paginas) || 1);
  const paginaAtual = Math.min(totalPaginas, Math.max(1, Number(destaque?.pagina_numero) || 1));

  return `
    <div class="dashboard-layout literary-home">
      <header class="home-intro"><h1>${seguro(INICIO.titulo)}</h1></header>

      ${livro ? `
        <section class="reading-feature">
          <button class="featured-cover" data-acao="ler" data-id="${seguro(livro.id)}" aria-label="Retomar leitura">${capa(livro)}</button>
          <div class="reading-details">
            <p class="reading-eyebrow">Continuar lendo</p>
            <h2>${seguro(livro.titulo)}</h2>
            ${livro.autor?.nome_usuario ? `<p class="reading-author">@${seguro(livro.autor.nome_usuario)}</p>` : ''}
            <p class="reading-description">${seguro(livro.descricao)}</p>
            <p class="reading-position"><span>Página ${paginaAtual} de ${totalPaginas}</span><progress max="${totalPaginas}" value="${paginaAtual}" aria-label="Progresso da leitura"></progress></p>
            ${botao('ler', 'Retomar leitura →', livro.id, 'btn-primary resume-reading')}
          </div>
        </section>
      ` : `
        <section class="reading-empty">
          ${icone('livro')}
          <h2>${seguro(INICIO.tituloVazio)}</h2>
          <p>${seguro(INICIO.textoVazio)}</p>
          ${botao('tela', 'Explorar bibliotecas →', 'biblioteca', 'btn-primary')}
        </section>
      `}

      ${INICIO.mostrarOutrasLeituras && leituras.length > 1 ? `
        <section class="other-readings">
          <h2 class="section-title">${seguro(INICIO.tituloOutras)}</h2>
          <div class="other-reading-list">
            ${leituras.slice(1).map(item => botao('ler', `<span>${seguro(item.livro?.titulo || 'Continuar leitura')}</span><small>Pág. ${item.pagina_numero} →</small>`, item.livro_id, '')).join('')}
          </div>
        </section>
      ` : ''}

      <section class="home-shelf" id="minha-estante" tabindex="-1">
        <div class="section-header"><h2 class="section-title">${seguro(INICIO.tituloEstante)}</h2></div>
        <div class="home-saved-grid" style="--shelf-columns: ${INICIO.colunasEstante}">
          ${salvos.map(item => botao('detalhes', `
            <span class="saved-cover">${capa(item)}</span>
            <span class="saved-title">${seguro(item.titulo)}</span>
          `, item.id, 'saved-book')).join('')}
        </div>
        ${salvos.length ? '' : vazio('Salve os livros que quer ler. Eles vão encontrar um lugar aqui.')}
      </section>
    </div>`;
}
