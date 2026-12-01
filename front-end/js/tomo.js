'use strict';

/*
 * COLINHA TOMO.JS: controlador das telas. inicio/inicio.js monta a página
 * inicial; aqui ficam navegação, biblioteca, perfil, editor/leitor e eventos.
 * Para cores/posições, edite os CSS; para consultas, use a ponte em conexao/
 * e a operação com o mesmo nome em servidor/operacoes.js.
 */
const raiz = document.querySelector('#root');
const sobreposicao = document.querySelector('#sobreposicao');
const dados = dadosTomo;
const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
const tamanhosFonte = ['padrao', 'grande', 'extra-grande'];
const tamanhoFonteSalvo = localStorage.getItem('tomo_tamanho_fonte');
const EMAIL_CONTATO = 'joaotse@gmail.com';
const estado = {
  usuario: null,
  tela: 'inicio',
  cadastro: false,
  tema: localStorage.getItem('tomo_tema') || 'claro',
  tamanhoFonte: tamanhosFonte.includes(tamanhoFonteSalvo) ? tamanhoFonteSalvo : 'padrao',
  indiceCarrossel: 0,
  abaPesquisa: 'livros',
  fotoPerfilUpload: null,
  fotoPerfilLendo: false,
  fotoPerfilRemovida: false,
};
let versao = 0;
let observador;

const seguro = valor => String(valor ?? '').replace(/[&<>"']/g, letra => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[letra]);
const marca = classe => `<span class="brand-logo ${classe || ''}">To<span>mo</span></span>`;
const imagem = valor => /^(https?:\/\/|data:image\/(?:png|jpeg|webp|gif);base64,)/i.test(valor || '') ? seguro(valor) : '';
const botao = (acao, rotulo, id = '', classe = 'btn-secondary', desativado = false) =>
  `<button type="button" class="${classe}" data-acao="${acao}" data-id="${seguro(id)}"${desativado ? ' disabled' : ''}>${rotulo}</button>`;
const icones = {
  inicio: '<path d="m3 10 9-7 9 7v10H3Zm6 10v-6h6v6"/>',
  biblioteca: '<path d="M3 4h4v16H3Zm7 0h4v16h-4Zm7 1 3-1 4 15-3 1Z"/>',
  livros: '<path d="m4 16 12-12 4 4L8 20H4Z"/>',
  pesquisa: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  lixeira: '<path d="M3 6h18M8 6V4h8v2m-11 0 1 14h10l1-14M10 10v6m4-6v6"/>',
  sair: '<path d="M10 17l5-5-5-5M15 12H3M21 4v16a1 1 0 0 1-1 1h-5"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  livro: '<path d="M12 5v16M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2Z"/>',
  marcador: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  aviso: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
  camera: '<path d="M14 4h-4L8 7H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
};
const icone = nome => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icones[nome] || icones.livro}</svg>`;
const botaoAvisos = () => `<button type="button" class="btn-secondary notification-button" data-acao="tela" data-id="notificacoes" aria-label="Avisos" title="Avisos">${icone('aviso')}</button>`;

function erro(texto) {
  const alvo = sobreposicao.querySelector('dialog[open] [data-mensagem]') || raiz.querySelector('[data-mensagem]');
  if (alvo) { alvo.textContent = texto; alvo.hidden = !texto; }
  else if (texto) alert(texto);
}

function informar(texto) {
  const alvo = raiz.querySelector('[data-mensagem]');
  if (alvo) { alvo.textContent = texto; alvo.hidden = false; }
}

function aplicarTamanhoFonte() {
  document.documentElement.dataset.tamanhoFonte = estado.tamanhoFonte;
}

function atualizarPreviaFoto(src = '') {
  const previa = sobreposicao.querySelector('.profile-photo-preview');
  if (!previa) return;
  const imagemSegura = imagem(src);
  previa.innerHTML = imagemSegura
    ? `<img src="${imagemSegura}" alt="">`
    : seguro((estado.usuario?.nome_usuario || '?').slice(0, 1).toUpperCase());
}

function lerArquivoComoDataUrl(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.addEventListener('load', () => {
      if (typeof leitor.result !== 'string') {
        reject(Error('Não foi possível ler essa imagem.'));
        return;
      }
      resolve(leitor.result);
    }, { once: true });
    leitor.addEventListener('error', () => reject(Error('Não foi possível ler essa imagem.')), { once: true });
    leitor.readAsDataURL(arquivo);
  });
}

const abas = [['inicio','Início'],['biblioteca','Bibliotecas'],['livros','Criar / Editar'],['pesquisa','Pesquisa'],['perfil','Perfil']];
function estrutura(conteudo) {
  // O coração de Avisos aparece apenas na página inicial, como na referência.
  const mostrarAdmin = estado.usuario?.papel === 'admin' && ['perfil', 'admin'].includes(estado.tela);
  const classeLeitor = estado.tela === 'leitor' ? 'reader-view' : '';
  return `<div class="app-container ${classeLeitor}">
    <a class="skip-link" href="#conteudo-principal">Pular para o conteúdo</a>
    <header class="top-header">
      ${botao('tela', marca(), 'inicio', 'tomo-home-link')}
      <div class="header-navigation-group">
        <nav class="desktop-navigation" aria-label="Atalhos principais">
          ${botao('tela', 'Início', 'inicio', '')}${botao('tela', 'Explorar', 'biblioteca', '')}${botao('estante', 'Minha estante', '', '')}${botao('tela', 'Acessibilidade', 'acessibilidade', '')}
        </nav>
      </div>
      <div class="tomo-header-actions">
        ${botaoTema('btn-secondary site-theme-toggle')}
        ${estado.tela === 'inicio' ? botaoAvisos() : ''}
        ${mostrarAdmin ? botao('tela', 'Aprovações', 'admin', 'btn-secondary admin-header-button') : ''}
        <div class="profile-menu">
          <button type="button" class="btn-secondary" data-acao="menu-conta" aria-label="Abrir menu da conta" aria-controls="account-menu" aria-expanded="false" title="Menu da conta">${icone('menu')}</button>
          <div class="profile-menu-options" id="account-menu" hidden>
            <p class="profile-menu-caption">Sua conta</p>
            <button type="button" class="profile-menu-item" data-acao="tela" data-id="lixeira">${icone('lixeira')}<span>Lixeira</span>${icone('chevron')}</button>
            <div class="profile-menu-divider"></div>
            <button type="button" class="profile-menu-item profile-menu-exit" data-acao="sair">${icone('sair')}<span>Sair da conta</span></button>
          </div>
        </div>
      </div>
    </header>
    <main id="conteudo-principal" class="main-view" tabindex="-1">${conteudo}<p role="status" data-mensagem hidden></p></main>
    <footer class="tomo-footer">
      <span>Um lugar para escrever, ler e compartilhar.</span>
      <nav aria-label="Links do rodapé">
        ${botao('tela', 'Contato', 'contato', 'footer-link')}
        ${botao('tela', 'Acessibilidade', 'acessibilidade', 'footer-link')}
      </nav>
    </footer>
    <nav class="bottom-nav" aria-label="Navegação principal">
      <div class="nav-inner">
        <svg class="nav-wave" viewBox="0 0 500 64" preserveAspectRatio="none" aria-hidden="true">
          <g style="transform:translateX(${Math.max(0, abas.findIndex(([nome]) => nome === estado.tela)) * 100}px)">
            <path d="M -500 60 H 4 C 28 60 23 10 50 10 C 77 10 72 60 96 60 H 1000"/>
          </g>
        </svg>
        ${abas.map(([nome, rotulo]) => `<button type="button" class="nav-button ${estado.tela === nome ? 'active' : ''}" aria-label="${rotulo}" ${estado.tela === nome ? 'aria-current="page"' : ''} title="${rotulo}" data-acao="tela" data-id="${nome}">${icone(nome)}</button>`).join('')}
      </div>
    </nav>
  </div>`;
}
function capa(livro) {
  const src = imagem(livro.capa_url);
  return src ? `<img src="${src}" alt="" loading="lazy">` : `<span class="typographic-cover">${icone('livro')}<span>${seguro(livro.titulo || 'Sem título')}</span></span>`;
}
const autor = livro => livro.autor?.nome_usuario ? `<small>@${seguro(livro.autor.nome_usuario)}</small>` : '';
const vazio = texto => `<p class="tomo-vazio">${texto}</p>`;
const grade = (livros, acao='detalhes', mostrarSalvar=false) => livros.length ? `<div class="library-grid">${livros.map(livro => `<article class="library-book"><button class="library-cover" type="button" data-acao="${acao}" data-id="${seguro(livro.id)}" aria-label="Abrir ${seguro(livro.titulo)}">${capa(livro)}</button><div class="library-book-info"><div class="library-book-text"><h2>${seguro(livro.titulo)}</h2>${autor(livro)}</div>${mostrarSalvar ? `<button type="button" class="save-book-button save-book-compact" data-acao="salvar-livro" data-id="${seguro(livro.id)}" aria-label="${livro.salvo ? 'Remover da estante' : 'Salvar na estante'}" aria-pressed="${Boolean(livro.salvo)}" title="${livro.salvo ? 'Remover da estante' : 'Salvar na estante'}">${icone('marcador')}</button>` : ''}</div></article>`).join('')}</div>` : vazio('Nenhum livro por aqui ainda.');

async function biblioteca() {
  const livros = await dados.listarFeed();
  return `<section class="library-page"><header class="library-heading"><h1>Biblioteca</h1></header><p class="library-count">${livros.length} ${livros.length === 1 ? 'livro' : 'livros'}</p>${grade(livros, 'detalhes', true)}</section>`;
}
async function meusLivros() {
  const [rascunhos,publicados]=await Promise.all([dados.listarMeusRascunhos(),dados.listarMeusLivros()]);
  const capasRascunho = rascunhos.map((livro, indice) => `<article class="draft-slot"><button class="draft-cover" type="button" data-acao="editar" data-id="${seguro(livro.id)}" aria-label="Editar rascunho ${seguro(livro.titulo)}">${capa(livro)}</button><div class="draft-caption"><div><h3>${seguro(livro.titulo)}</h3><p>Rascunho ${indice + 1}</p></div><div class="draft-controls">${botao('editar','Editar',livro.id)}</div></div></article>`).join('');
  return `<section class="my-books-page"><header class="my-books-heading"><h1>Seus livros</h1><div class="tomo-acoes">${botao('novo','Novo livro','','btn-primary')}${botao('tela','Lixeira','lixeira')}</div></header><section class="draft-section" aria-labelledby="drafts-title"><div class="section-header"><h2 class="section-title" id="drafts-title">Rascunhos</h2><span class="library-count">${rascunhos.length} ${rascunhos.length === 1 ? 'rascunho' : 'rascunhos'}</span></div>${rascunhos.length ? `<div class="draft-stack" aria-label="Capas dos rascunhos">${capasRascunho}</div>` : vazio('Seus textos não publicados ficam guardados aqui.')}</section><section class="published-section" aria-labelledby="published-title"><div class="section-header"><h2 class="section-title" id="published-title">Publicados</h2><span class="library-count">${publicados.length} ${publicados.length === 1 ? 'livro' : 'livros'}</span></div>${grade(publicados,'editar')}</section></section>`;
}
async function perfil(perfilAtual = estado.usuario) {
  const proprio = perfilAtual.id === estado.usuario.id;
  const foto = imagem(perfilAtual.foto_url);
  const livros = await dados.listarLivrosDoAutor(perfilAtual.id);
  const seguindo = proprio ? false : await dados.verificarSeguindo(perfilAtual.id);
  return `<section class="own-profile"><header class="own-profile-heading"><div class="own-profile-avatar">${foto ? `<img src="${foto}" alt="">` : icone('perfil')}</div><div class="own-profile-identity"><h1>${seguro(perfilAtual.nome_usuario)}</h1><p class="own-profile-handle">@${seguro(perfilAtual.nome_usuario)}</p>${perfilAtual.bio ? `<p class="own-profile-bio">${seguro(perfilAtual.bio)}</p>` : ''}</div>${proprio ? botao('editar-perfil','Editar perfil','','btn-secondary own-profile-edit') : botao(seguindo?'deixar':'seguir',seguindo?'Deixar de seguir':'Seguir',perfilAtual.id)}</header><section class="own-profile-publications" aria-labelledby="profile-books-title"><h2 class="section-title" id="profile-books-title">Publicados</h2>${grade(livros)}</section></section>`;
}
async function pesquisa(termo='') {
  const r=termo ? await dados.buscarLivrosEPerfis(termo) : {livros:[],perfis:[]};
  const recentes=termo ? [] : await dados.listarBuscasRecentes();
  const historico = recentes.length ? `<section class="search-history">
    <header class="search-history-heading">
      <h2>Buscas recentes</h2>
      ${botao('limpar-busca', 'Limpar histórico', '', 'search-clear-button')}
    </header>
    <div class="search-history-list">
      ${recentes.map(item => botao('buscar', `${icone('pesquisa')}<span>${seguro(item.termo)}</span>`, item.termo, 'search-history-item')).join('')}
    </div>
  </section>` : '';
  const aba = estado.abaPesquisa === 'autores' ? 'autores' : 'livros';
  const resultados = termo ? `<section class="search-results">
    <div class="search-tabs" role="tablist" aria-label="Tipo de resultado">
      <button type="button" id="aba-livros" role="tab" aria-controls="painel-livros" aria-selected="${aba === 'livros'}" tabindex="${aba === 'livros' ? '0' : '-1'}" data-acao="aba-pesquisa" data-id="livros">Livros (${r.livros.length})</button>
      <button type="button" id="aba-autores" role="tab" aria-controls="painel-autores" aria-selected="${aba === 'autores'}" tabindex="${aba === 'autores' ? '0' : '-1'}" data-acao="aba-pesquisa" data-id="autores">Autores (${r.perfis.length})</button>
    </div>
    <div class="search-tabpanel" id="painel-livros" role="tabpanel" aria-labelledby="aba-livros" tabindex="0"${aba === 'livros' ? '' : ' hidden'}>
      <h2>Livros</h2>${grade(r.livros)}
    </div>
    <div class="search-tabpanel" id="painel-autores" role="tabpanel" aria-labelledby="aba-autores" tabindex="0"${aba === 'autores' ? '' : ' hidden'}>
      <h2>Autores</h2><div class="tomo-acoes">${r.perfis.map(item => botao('autor', '@' + seguro(item.nome_usuario), item.id)).join('') || vazio('Nenhum autor encontrado.')}</div>
    </div>
  </section>` : '';
  return `<section class="search-page">
    <h1 class="section-title">Pesquisa</h1>
    <form data-form="pesquisa" class="search-field">
      <label class="tomo-sr" for="pesquisa">Buscar livros e autores</label>
      ${icone('pesquisa')}
      <input id="pesquisa" name="termo" value="${seguro(termo)}" placeholder="Buscar livros e autores" required>
      <button type="submit" class="btn-primary search-submit">Buscar</button>
    </form>
    ${historico}${resultados}
  </section>`;
}

function acessibilidade() {
  const rotulos = { padrao: 'Padrão', grande: 'Grande', 'extra-grande': 'Extra grande' };
  return `<section class="accessibility-page">
    <header class="accessibility-heading">
      <p class="reading-eyebrow">Preferências de leitura</p>
      <h1 class="section-title">Acessibilidade</h1>
      <p>Adapte o tamanho do texto e o tema para ler com mais conforto. A escolha do tamanho fica salva neste navegador.</p>
    </header>
    <section class="accessibility-card" aria-labelledby="font-size-title">
      <h2 id="font-size-title">Tamanho do texto</h2>
      <p>O ajuste aumenta o texto da interface sem alterar o conteúdo dos livros.</p>
      <div class="accessibility-size-options" role="group" aria-label="Escolher tamanho do texto">
        ${tamanhosFonte.map(tamanho => `<button type="button" class="btn-secondary" data-acao="tamanho-fonte" data-id="${tamanho}" aria-pressed="${estado.tamanhoFonte === tamanho}">${rotulos[tamanho]}</button>`).join('')}
      </div>
      <p class="accessibility-status" id="accessibility-font-status" role="status">Tamanho atual: ${rotulos[estado.tamanhoFonte]}.</p>
    </section>
    <section class="accessibility-card" aria-labelledby="theme-title">
      <h2 id="theme-title">Tema e leitura</h2>
      <p>Alterne entre os temas claro e escuro pelo controle no cabeçalho.</p>
      ${botaoTema('btn-secondary accessibility-theme-toggle')}
      <ul class="accessibility-practices">
        <li>Use Tab e Shift+Tab para percorrer os controles; o foco é destacado na tela.</li>
        <li>Na pesquisa, use as setas do teclado para alternar entre as abas de livros e autores.</li>
        <li>O carrossel da página inicial é manual e pode ser controlado por botões, sem avanço automático.</li>
      </ul>
    </section>
  </section>`;
}

function contato(emDialogo=false) {
  return `<section class="contact-page">
    ${emDialogo ? botao('fechar-dialogo', 'Fechar', '', 'btn-secondary contact-close') : ''}
    <header class="contact-heading">
      <p class="reading-eyebrow">Fale com o Tomo</p>
      <h1 class="section-title"${emDialogo ? ' id="contact-dialog-title"' : ''}>Contato</h1>
      <p>Envie uma pergunta ou sugestão. Ao preparar a mensagem, o Tomo abre seu aplicativo de e-mail para você revisar e enviar.</p>
    </header>
    <form class="contact-form" data-form="contato">
      <label for="contact-name">Nome</label>
      <input id="contact-name" name="nome" class="form-input" required maxlength="80" autocomplete="name">
      <label for="contact-email">Seu e-mail</label>
      <input id="contact-email" name="email" class="form-input" type="email" required maxlength="254" autocomplete="email">
      <label for="contact-subject">Assunto</label>
      <input id="contact-subject" name="assunto" class="form-input" required maxlength="120">
      <label for="contact-message">Mensagem</label>
      <textarea id="contact-message" name="mensagem" class="form-textarea" required maxlength="3000" rows="6"></textarea>
      <p class="contact-delivery-note">Destino: ${EMAIL_CONTATO}. O Tomo não envia nem armazena a mensagem; ela só será enviada quando você confirmar no aplicativo de e-mail.</p>
      <p class="contact-status" id="contact-status" role="status" aria-live="polite" hidden></p>
      <button type="submit" class="btn-primary">Preparar e-mail</button>
    </form>
  </section>`;
}
async function notificacoes() {
  const lista=await dados.listarNotificacoes();
  const tipo={novo_seguidor:'Novo seguidor',seguir_mutuo:'Nova amizade',nova_conta_pendente:'Nova conta pendente'};
  return `<section><h1 class="section-title">Notificações</h1>${lista.map(n=>`<p class="tomo-notificacao">${seguro(tipo[n.tipo] || 'Notificação')} ${n.lida?'':botao('notificacao','Marcar como lida',n.id)}</p>`).join('') || vazio('Nenhuma notificação.')}</section>`;
}
async function admin() {
  if (estado.usuario.papel!=='admin') return vazio('Área de administração.');
  const lista = await dados.listarContasPendentes();
  return `<section class="admin-approvals">
    <h1 class="section-title">Aprovações de conta</h1>
    ${lista.map(p => `<article class="admin-pending-account"><span>@${seguro(p.nome_usuario)}</span><div class="admin-pending-actions">${botao('aprovar', 'Aprovar', p.id, 'btn-primary')}${botao('bloquear', 'Recusar', p.id, 'btn-secondary')}</div></article>`).join('') || vazio('Não há contas aguardando aprovação.')}
  </section>`;
}
async function lixeira() {
  const livros=await dados.listarLixeira();
  return `<section><h1 class="section-title">Lixeira</h1>${livros.map(l=>`<div class="tomo-acoes"><strong>${seguro(l.titulo)}</strong>${botao('restaurar','Restaurar',l.id)}${botao('excluir','Excluir definitivamente',l.id,'btn-danger')}</div>`).join('') || vazio('A lixeira está vazia.')}</section>`;
}

// COLINHA EDITOR: um livro é composto por páginas de até 1.500 caracteres.
async function abrirEditor(id) {
  const livro = await dados.obterLivroPorId(id);
  if (!livro || livro.autor_id !== estado.usuario.id) throw Error('Apenas o autor pode editar este livro.');
  const paginas = await dados.obterPaginasDoLivro(id);
  estado.edicao = { livro, textos: paginas.map(p => p.texto), indice: 0, alterado: false };
  if (!estado.edicao.textos.length) estado.edicao.textos.push('');
  await mostrar('editor', true);
}
function editor() {
  const {livro,textos,indice,alterado}=estado.edicao;
  return `<section class="book-editor"><header class="section-header"><h1 class="section-title">${seguro(livro.titulo)}</h1>${botao('tela','Voltar','livros')}</header>
  <form data-form="editor" id="editor"><div class="book-editor-layout"><aside class="tomo-form"><label>Título<input required class="form-input" name="titulo" value="${seguro(livro.titulo)}"></label><label>Descrição<textarea class="form-textarea" name="descricao" rows="4">${seguro(livro.descricao)}</textarea></label><label>URL da capa<input type="url" class="form-input" name="capa_url" value="${seguro(livro.capa_url)}"></label><label>URL do fundo da leitura<input type="url" class="form-input" name="fundo_url" value="${seguro(livro.fundo_url)}"></label><label>Quem pode ler<select name="visibilidade" class="form-select">${[['privado','Só eu'],['amigos','Amigos'],['publico','Todos aprovados']].map(([value,label])=>`<option value="${value}" ${livro.visibilidade===value?'selected':''}>${label}</option>`).join('')}</select></label></aside>
  <div class="editor-writing"><div class="tomo-acoes">${botao('pagina-editar','← Anterior','-1','btn-secondary',indice===0)}<span>Página ${indice+1} de ${textos.length}</span>${botao('pagina-editar','Próxima →','1','btn-secondary',indice===textos.length-1)}${botao('adicionar-pagina','Adicionar página')}${botao('remover-pagina','Remover página','','btn-secondary',textos.length===1)}</div><label class="tomo-sr" for="texto-pagina">Texto da página</label><textarea id="texto-pagina" class="form-textarea" name="texto" rows="17" maxlength="1500">${seguro(textos[indice])}</textarea><p id="contador">${textos[indice].length} / 1.500 caracteres</p></div></div>
  <div class="tomo-acoes"><button type="submit" class="btn-primary">Salvar</button>${botao('publicar',livro.situacao==='lancado'?'Voltar para rascunho':'Publicar', '', 'btn-secondary')}${botao('remover-livro',livro.situacao==='lancado'?'Mover para lixeira':'Excluir rascunho','','btn-danger')}<span id="estado-salvo" role="status">${alterado?'Alterações pendentes':'Salvo'}</span></div></form></section>`;
}
function guardarFormulario() {
  const ed = estado.edicao;
  const form = raiz.querySelector('#editor');
  if (!ed || !form) return;
  const f = new FormData(form);
  for (const campo of ['titulo','descricao','capa_url','fundo_url','visibilidade']) ed.livro[campo] = String(f.get(campo));
  ed.textos[ed.indice] = String(f.get('texto'));
}
async function salvarEditor(situacao) {
  guardarFormulario();
  const ed = estado.edicao;
  const f = raiz.querySelector('#editor');
  if (!f?.reportValidity()) return false;
  if (ed.salvando) { await ed.salvando; if (!situacao && !ed.alterado) return true; }
  if (ed.textos.some(t=>t.length>1500)) throw Error('Cada página pode ter até 1.500 caracteres.');
  const {id,titulo,descricao,capa_url,fundo_url,visibilidade}=ed.livro;
  if (!titulo.trim()) throw Error('Dê um título ao livro.');
  const textos = ed.textos.map((texto,i)=>({numero:i+1,texto}));
  const revisao = ed.revisao || 0;
  const destino = situacao || ed.livro.situacao;
  ed.salvando = (async()=>{
    if (!await dados.salvarEdicao(id, {titulo, descricao, capa_url, fundo_url, visibilidade, situacao:destino}, textos)) throw Error('Não foi possível salvar o livro.');
    ed.livro.situacao=destino;
    ed.alterado=(ed.revisao || 0)!==revisao;
    if (estado.edicao===ed) {
      const status=raiz.querySelector('#estado-salvo');
      if (status) status.textContent=ed.alterado?'Alterações pendentes':'Salvo';
    }
  })();
  try { await ed.salvando; return true; } finally { ed.salvando=null; }
}
function marcaEdicao() {
  if (!estado.edicao) return;
  estado.edicao.alterado=true;
  estado.edicao.revisao=(estado.edicao.revisao || 0)+1;
  raiz.querySelector('#estado-salvo').textContent='Alterações pendentes';
}
async function paginasDe(livro) {
  return dados.obterPaginasDoLivro(livro.id);
}
async function abrirLeitor(id) {
  const livro=await dados.obterLivroPorId(id);
  if (!livro) throw Error('Livro indisponível para esta conta.');
  const paginas=await paginasDe(livro);
  if (!paginas.length) throw Error('Este livro ainda não tem páginas.');
  const numero=Math.min(paginas.length,Math.max(1,await dados.obterProgressoLeitura(id)));
  estado.leitura={livro,paginas,numero};
  await mostrar('leitor',true);
  await dados.salvarProgressoLeitura(id,numero);
}
function leitor() {
  const {livro,paginas,numero} = estado.leitura;
  const fundo=imagem(livro.fundo_url)?.replaceAll('&#39;', '%27');
  const salvando=Boolean(estado.leitura.salvando);
  return `<div class="reader-view tomo-leitor"><header class="section-header">${botao('tela','← Fechar leitor','inicio')}<h1 class="section-title">${seguro(livro.titulo)}</h1></header><div class="reader-container"><div class="reader-book-page"${fundo ? ` style="background-image:url('${fundo.replace(/'/g,'%27')}')"`:''}><div class="reader-text">${seguro(paginas[numero-1].texto)}</div></div><nav class="reader-toolbar" aria-label="Páginas do livro">${botao('virar','Anterior','-1','btn-secondary',numero<=1||salvando)}<span class="reader-page-indicator">Página ${numero} de ${paginas.length}</span>${botao('virar','Próxima','1','btn-secondary',numero>=paginas.length||salvando)}</nav></div></div>`;
}
async function detalhes(id) {
  const livro=await dados.obterLivroPorId(id);
  if (!livro) throw Error('Livro indisponível para esta conta.');
  const salvo=await dados.verificarLivroSalvo(id);
  const corpo=`<div class="book-details-heading"><div class="tomo-detalhe-capa">${capa(livro)}</div><div><h2>${seguro(livro.titulo)}</h2>${autor(livro)}<p>${seguro(livro.descricao)}</p></div></div><div class="tomo-acoes">${botao('ler','Ler livro',id,'btn-primary')}${botao('salvar-livro',salvo?'Remover da estante':'Salvar na estante',id)}${livro.autor_id===estado.usuario.id?botao('editar','Editar',id):''}</div>`;
  abrirDialogo('Detalhes do livro',corpo);
}
function abrirDialogo(titulo,corpo,classe='') {
  fecharDialogo();
  const cabecalho = classe ? '' : `<div class="section-header"><h2 class="section-title">${seguro(titulo)}</h2>${botao('fechar-dialogo','Fechar')}</div>`;
  const rotuloAcessivel = classe === 'contact-dialog' ? ' aria-labelledby="contact-dialog-title"' : '';
  sobreposicao.insertAdjacentHTML('beforeend',`<dialog class="book-details-dialog tomo-dialog ${seguro(classe)}"${rotuloAcessivel}>${cabecalho}${corpo}</dialog>`);
  sobreposicao.querySelector('dialog').showModal();
}
function fecharDialogo() {
  const d=sobreposicao.querySelector('dialog');
  if (d) { d.close(); d.remove(); }
}
function editarPerfil() {
  const p=estado.usuario;
  const foto=imagem(p.foto_url);
  estado.fotoPerfilUpload = null;
  estado.fotoPerfilLendo = false;
  estado.fotoPerfilRemovida = false;
  const inicial = seguro((p.nome_usuario || '?').slice(0, 1).toUpperCase());
  abrirDialogo('Editar perfil', `<button type="button" class="profile-edit-close" data-acao="fechar-dialogo" aria-label="Fechar edição do perfil">×</button>
    <form class="profile-edit-form" data-form="perfil">
      <h2>Editar perfil</h2>
      <div class="profile-photo-edit">
        <button type="button" class="profile-photo-button" data-acao="selecionar-foto" aria-label="Alterar foto do perfil">
          <span class="profile-photo-preview">${foto ? `<img src="${foto}" alt="">` : inicial}</span>
          <span class="profile-camera" aria-hidden="true">${icone('camera')}</span>
        </button>
        <div class="profile-photo-actions">
          <button type="button" data-acao="selecionar-foto" aria-controls="profile-photo-file">Alterar foto</button>
          <button type="button" data-acao="remover-foto-perfil">Remover foto</button>
        </div>
      </div>
      <label class="tomo-sr" for="profile-photo-file">Selecionar foto de perfil. PNG, JPG, WebP ou GIF; até 1 MB.</label>
      <input id="profile-photo-file" class="tomo-sr" name="foto_arquivo" type="file" accept="image/png,image/jpeg,image/webp,image/gif">
      <label class="form-label" for="profile-username">Nome de usuário</label>
      <input id="profile-username" class="form-input" name="nome_usuario" required maxlength="80" value="${seguro(p.nome_usuario)}">
      <label class="form-label" for="profile-bio">Biografia</label>
      <textarea id="profile-bio" class="form-textarea" name="bio" rows="4">${seguro(p.bio || '')}</textarea>
      <p data-mensagem role="status" hidden></p>
      <div class="dialog-actions"><button type="button" class="btn-secondary" data-acao="fechar-dialogo">Cancelar</button><button type="submit" class="btn-primary">Salvar perfil</button></div>
    </form>`, 'profile-edit-dialog');
}
function animarRolagem() {
  observador?.disconnect();
  if (reduzido.matches || !('IntersectionObserver' in window)) return;
  observador=new IntersectionObserver(itens=>itens.forEach(item=>{ item.target.dataset.scrollVisible=String(item.isIntersecting); }),{threshold:.12});
  raiz.querySelectorAll('.home-intro,.featured-cover,.reading-details,.reading-empty,.home-shelf,.library-grid article').forEach(el=>observador.observe(el));
}
const telas={inicio,biblioteca,livros:meusLivros,perfil,pesquisa,notificacoes,admin,lixeira,editor,leitor,autor:()=>perfil(estado.autor),acessibilidade,contato};
async function mostrar(nome, interno=false) {
  if (!estado.usuario) return telaLogin();
  if (estado.usuario.status!=='aprovado') {
    raiz.innerHTML=`<main class="tomo-pendente"><h1 class="section-title">${estado.usuario.status==='bloqueado'?'Conta bloqueada':'Aguardando aprovação'}</h1><p>Entre novamente após a aprovação pelo administrador.</p>${botao('sair','Sair da conta')}</main>`;
    return;
  }
  if (nome!==estado.tela && estado.tela==='editor' && estado.edicao?.alterado && !interno) {
    if (!await salvarEditor()) return;
  }
  fecharDialogo();
  const anterior=estado.tela;
  estado.tela=nome;
  const atual=++versao;
  const html=await telas[nome]();
  if (atual!==versao) return;
  raiz.innerHTML=estrutura(html);
  animarRolagem();
  if (anterior!==nome) window.scrollTo(0,0);
}
async function buscar(termo) {
  const limpo=termo.trim();
  estado.tela='pesquisa';
  estado.abaPesquisa='livros';
  const atual=++versao;
  const html=await pesquisa(limpo);
  if (limpo) await dados.adicionarBuscaRecente(limpo,'livro');
  if (atual===versao) raiz.innerHTML=estrutura(html);
}
const acoes={
  tela: id=>mostrar(id),
  estante:async()=>{await mostrar('inicio');const alvo=raiz.querySelector('#minha-estante');alvo?.scrollIntoView({behavior:reduzido.matches?'auto':'smooth'});alvo?.focus({preventScroll:true});},
  tema:(_,btn)=>mudarTema(btn),
  'tamanho-fonte': id=>{
    if(!tamanhosFonte.includes(id))throw Error('Escolha um tamanho de texto válido.');
    estado.tamanhoFonte=id;
    localStorage.setItem('tomo_tamanho_fonte',id);
    aplicarTamanhoFonte();
    raiz.querySelectorAll('[data-acao="tamanho-fonte"]').forEach(opcao=>opcao.setAttribute('aria-pressed',String(opcao.dataset.id===id)));
    const status=raiz.querySelector('#accessibility-font-status');
    const rotulos={padrao:'Padrão',grande:'Grande','extra-grande':'Extra grande'};
    if(status)status.textContent=`Tamanho atual: ${rotulos[id]}.`;
  },
  'abrir-contato':()=>abrirDialogo('Contato', contato(true), 'contact-dialog'),
  carrossel: id=>{
    const slides=[...raiz.querySelectorAll('[data-carousel-slide]')];
    if(!slides.length)return;
    const atual=Number(estado.indiceCarrossel)||0;
    const indice=id==='anterior'?(atual-1+slides.length)%slides.length:
      id==='proximo'?(atual+1)%slides.length:Number(id);
    if(!Number.isInteger(indice)||indice<0||indice>=slides.length)throw Error('Slide do carrossel inválido.');
    estado.indiceCarrossel=indice;
    slides.forEach((slide,i)=>{slide.hidden=i!==indice;});
    raiz.querySelectorAll('[data-acao="carrossel"][data-slide]').forEach(botaoSlide=>{
      botaoSlide.setAttribute('aria-pressed',String(Number(botaoSlide.dataset.slide)===indice));
    });
    const status=raiz.querySelector('[data-carousel-status]');
    if(status)status.textContent=`${indice+1} de ${slides.length}`;
  },
  'aba-pesquisa': id=>{
    if(!['livros','autores'].includes(id))throw Error('Aba de pesquisa inválida.');
    raiz.querySelectorAll('[role="tab"][data-acao="aba-pesquisa"]').forEach(aba=>{
      const ativa=aba.dataset.id===id;
      aba.setAttribute('aria-selected',String(ativa));
      aba.tabIndex=ativa?0:-1;
    });
    raiz.querySelectorAll('[role="tabpanel"][id^="painel-"]').forEach(painel=>{
      painel.hidden=painel.id!==`painel-${id}`;
    });
    estado.abaPesquisa=id;
  },
  'menu-conta':(_,btn)=>{
    const menu=btn.parentElement.querySelector('.profile-menu-options');
    const aberto=menu.hidden;
    menu.hidden=!aberto;
    btn.setAttribute('aria-expanded',String(aberto));
    btn.setAttribute('aria-label',aberto?'Fechar menu da conta':'Abrir menu da conta');
  },
  'alternar-auth':()=>{estado.cadastro=!estado.cadastro;telaLogin();},
  senha:(_,btn)=>{const campo=raiz.querySelector('#auth-password');const oculto=campo.type==='password';campo.type=oculto?'text':'password';btn.textContent=oculto?'Ocultar':'Mostrar';btn.setAttribute('aria-pressed',String(oculto));},
  recuperar:()=>erro('A recuperação por e-mail não está configurada no servidor local.'),
  sair:async()=>{await dados.sairConta();estado.usuario=null;estado.cadastro=false;estado.tela='inicio';fecharDialogo();telaLogin();},
  'remover-foto-perfil':()=>{
    estado.fotoPerfilUpload=null;
    estado.fotoPerfilRemovida=true;
    const campo=sobreposicao.querySelector('#profile-photo-file');
    if(campo)campo.value='';
    atualizarPreviaFoto();
  },
  'selecionar-foto':()=>sobreposicao.querySelector('#profile-photo-file')?.click(),
  novo:async()=>{const l=await dados.criarLivro({titulo:'Sem título'});await abrirEditor(l.id);},
  editar:abrirEditor,
  detalhes,
  ler:abrirLeitor,
  'fechar-dialogo':fecharDialogo,
  'salvar-livro':async id=>{
    const salvo=await dados.alternarSalvarParaLer(id);
    if(estado.tela==='biblioteca'&&!sobreposicao.querySelector('dialog[open]')){
      await mostrar('biblioteca',true);
      informar(salvo?'Livro salvo na sua estante.':'Livro removido da sua estante.');
    }else await detalhes(id);
  },
  virar:async delta=>{
    const l=estado.leitura;
    if(!l||l.salvando)return;
    const prox=l.numero+Number(delta);
    if(prox<1||prox>l.paginas.length)return;
    l.numero=prox;
    l.salvando=true;
    await mostrar('leitor',true);
    window.scrollTo(0,0);
    try { await dados.salvarProgressoLeitura(l.livro.id,prox); }
    finally {
      if(estado.leitura===l){
        l.salvando=false;
        if(estado.tela==='leitor')await mostrar('leitor',true);
      }
    }
  },
  'pagina-editar':async delta=>{guardarFormulario();estado.edicao.indice+=Number(delta);await mostrar('editor',true);},
  'adicionar-pagina':async()=>{guardarFormulario();const e=estado.edicao;e.textos.splice(e.indice+1,0,'');e.indice++;marcaEdicao();await mostrar('editor',true);raiz.querySelector('#texto-pagina')?.focus();},
  'remover-pagina':async()=>{guardarFormulario();const e=estado.edicao;if(e.textos.length>1&&confirm('Remover esta página?')){e.textos.splice(e.indice,1);e.indice=Math.min(e.indice,e.textos.length-1);marcaEdicao();await mostrar('editor',true);}},
  publicar:async()=>{const l=estado.edicao.livro;const destino=l.situacao==='lancado'?'rascunho':'lancado';if(confirm(destino==='lancado'?'Publicar com a visibilidade escolhida?':'Voltar para rascunho?')&&await salvarEditor(destino)){estado.edicao=null;await mostrar('livros',true);}},
  'remover-livro':async()=>{const l=estado.edicao.livro;if(!confirm('Remover este livro?'))return;const ok=l.situacao==='lancado'?await dados.moverParaLixeira(l.id):await dados.excluirRascunhosDefinitivamente([l.id]);if(!ok)throw Error('Não foi possível remover o livro.');estado.edicao=null;await mostrar('livros',true);},
  restaurar:async id=>{await dados.restaurarDaLixeira(id);await mostrar('lixeira');},
  excluir:async id=>{if(confirm('Excluir este livro definitivamente?')){await dados.excluirDaLixeiraDefinitivamente([id]);await mostrar('lixeira');}},
  buscar,
  'limpar-busca':async()=>{await dados.limparBuscasRecentes();await mostrar('pesquisa');},
  autor:async id=>{estado.autor=await dados.obterPerfilPorId(id);if(estado.autor)await mostrar('autor');},
  seguir:async id=>{await dados.seguirUsuario(id);await mostrar('autor');},
  deixar:async id=>{await dados.deixarDeSeguir(id);await mostrar('autor');},
  'editar-perfil':editarPerfil,
  notificacao:async id=>{await dados.marcarNotificacaoComoLida(id);await mostrar('notificacoes');},
  aprovar:async id=>{await dados.atualizarStatusConta(id,'aprovado');await mostrar('admin');},
  bloquear:async id=>{await dados.atualizarStatusConta(id,'bloqueado');await mostrar('admin');},
  ocultar:async id=>{if(!await dados.moderarOcultarLivro(id,true))throw Error('O livro não pôde ser ocultado.');await mostrar('admin');},
  reexibir:async id=>{if(!await dados.moderarOcultarLivro(id,false))throw Error('O livro não pôde ser reexibido.');await mostrar('admin');},
};
document.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-acao]');
  if (!btn || btn.disabled) return;
  const acao=acoes[btn.dataset.acao];
  if (!acao) return;
  btn.disabled=true;
  try { await acao(btn.dataset.id,btn); } catch(e) { erro(e.message); }
  finally { if(btn.isConnected)btn.disabled=false; }
});
document.addEventListener('click',e=>{
  const menu=raiz.querySelector('.profile-menu-options');
  if(!menu||menu.hidden||e.target.closest('.profile-menu'))return;
  menu.hidden=true;
  const botaoMenu=raiz.querySelector('[data-acao="menu-conta"]');
  botaoMenu?.setAttribute('aria-expanded','false');
  botaoMenu?.setAttribute('aria-label','Abrir menu da conta');
});
document.addEventListener('keydown',e=>{
  const aba=e.target.closest?.('[role="tab"][data-acao="aba-pesquisa"]');
  if(aba&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
    const abas=[...raiz.querySelectorAll('[role="tab"][data-acao="aba-pesquisa"]')];
    const atual=abas.indexOf(aba);
    const proxima=e.key==='Home'?0:e.key==='End'?abas.length-1:(atual+(e.key==='ArrowRight'?1:-1)+abas.length)%abas.length;
    e.preventDefault();
    abas[proxima]?.focus();
    abas[proxima]?.click();
    return;
  }
  if(e.key!=='Escape')return;
  const menu=raiz.querySelector('.profile-menu-options');
  if(!menu||menu.hidden)return;
  menu.hidden=true;
  const botaoMenu=raiz.querySelector('[data-acao="menu-conta"]');
  botaoMenu?.setAttribute('aria-expanded','false');
  botaoMenu?.setAttribute('aria-label','Abrir menu da conta');
  botaoMenu?.focus();
});
document.addEventListener('change', async e => {
  const campo=e.target;
  if(campo.id!=='profile-photo-file')return;
  const arquivo=campo.files?.[0];
  if(!arquivo){
    estado.fotoPerfilUpload=null;
    if(!estado.fotoPerfilRemovida)atualizarPreviaFoto(estado.usuario?.foto_url);
    return;
  }
  const tiposPermitidos=['image/png','image/jpeg','image/webp','image/gif'];
  if(!tiposPermitidos.includes(arquivo.type)){
    campo.value='';
    estado.fotoPerfilUpload=null;
    if(!estado.fotoPerfilRemovida)atualizarPreviaFoto(estado.usuario?.foto_url);
    erro('Escolha uma imagem PNG, JPG, WebP ou GIF.');
    return;
  }
  if(arquivo.size===0||arquivo.size>1024*1024){
    campo.value='';
    estado.fotoPerfilUpload=null;
    if(!estado.fotoPerfilRemovida)atualizarPreviaFoto(estado.usuario?.foto_url);
    erro('A imagem deve ter até 1 MB.');
    return;
  }
  estado.fotoPerfilLendo=true;
  campo.disabled=true;
  const botaoRemover=sobreposicao.querySelector('[data-acao="remover-foto-perfil"]');
  if(botaoRemover)botaoRemover.disabled=true;
  try{
    estado.fotoPerfilUpload=await lerArquivoComoDataUrl(arquivo);
    estado.fotoPerfilRemovida=false;
    atualizarPreviaFoto(estado.fotoPerfilUpload);
  }catch(e){
    campo.value='';
    estado.fotoPerfilUpload=null;
    if(!estado.fotoPerfilRemovida)atualizarPreviaFoto(estado.usuario?.foto_url);
    erro(e.message);
  }finally{
    estado.fotoPerfilLendo=false;
    if(campo.isConnected)campo.disabled=false;
    if(botaoRemover?.isConnected)botaoRemover.disabled=false;
  }
});
document.addEventListener('submit',async e=>{
  const form=e.target;
  if(!form.dataset.form)return;
  e.preventDefault();
  if(form.dataset.pendente)return;
  form.dataset.pendente='true';
  const f=new FormData(form);
  const submit=form.querySelector('[type=submit]') || form.querySelector('button:not([type=button])');
  if(submit)submit.disabled=true;
  try {
    if(form.dataset.form==='auth'){
      await enviarLogin(f);
    } else if(form.dataset.form==='editor') {
      if(await salvarEditor()){
        estado.edicao=null;
        await mostrar('livros',true);
      }
    }
    else if(form.dataset.form==='pesquisa') await buscar(f.get('termo'));
    else if(form.dataset.form==='contato'){
      const nome=String(f.get('nome')).trim();
      const email=String(f.get('email')).trim();
      const assunto=String(f.get('assunto')).trim();
      const mensagem=String(f.get('mensagem')).trim();
      const corpo=`Nome: ${nome}\nE-mail: ${email}\n\n${mensagem}`;
      const status=form.querySelector('#contact-status');
      if(status){
        status.hidden=false;
        status.textContent=`Seu aplicativo de e-mail foi solicitado. Revise e envie a mensagem para ${EMAIL_CONTATO}; o Tomo não a envia automaticamente.`;
      }
      window.location.href=`mailto:${EMAIL_CONTATO}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
    }
    else if(form.dataset.form==='perfil'){
      if(estado.fotoPerfilLendo)throw Error('Aguarde a imagem terminar de carregar.');
      const foto_url=estado.fotoPerfilRemovida?'':estado.fotoPerfilUpload ?? estado.usuario.foto_url ?? '';
      const p=await dados.atualizarMeuPerfil({
        nome_usuario:f.get('nome_usuario'),
        bio:f.get('bio'),
        foto_url,
      });
      if(!p)throw Error('Não foi possível atualizar o perfil.');
      estado.usuario=p;
      estado.fotoPerfilUpload=null;
      estado.fotoPerfilRemovida=false;
      await mostrar('perfil');
    }
  } catch(e){erro(e.message);}
  finally{delete form.dataset.pendente;if(submit)submit.disabled=false;}
});
raiz.addEventListener('input',e=>{
  if(e.target.form?.id!=='editor')return;
  marcaEdicao();
  if(e.target.id==='texto-pagina')raiz.querySelector('#contador').textContent=`${e.target.value.length} / 1.500 caracteres`;
});
raiz.addEventListener('paste',e=>{
  const campo=e.target;
  if(campo.id!=='texto-pagina')return;
  const texto=campo.value.slice(0,campo.selectionStart)+e.clipboardData.getData('text')+campo.value.slice(campo.selectionEnd);
  if(texto.length<=1500)return;
  e.preventDefault();
  guardarFormulario();
  const partes=[];
  let restante=texto;
  while(restante.length>1500){
    const espaco=restante.lastIndexOf(' ',1499);
    const fim=espaco>0?espaco+1:1500;
    partes.push(restante.slice(0,fim));restante=restante.slice(fim);
  }
  partes.push(restante);
  const ed=estado.edicao;
  ed.textos.splice(ed.indice,1,...partes);
  marcaEdicao();void mostrar('editor',true);
});
window.addEventListener('beforeunload',e=>{if(estado.edicao?.alterado){e.preventDefault();e.returnValue='';}});
setInterval(()=>{if(estado.tela==='editor' && estado.edicao?.alterado)void salvarEditor().catch(e=>erro(e.message));},30000);
setInterval(()=>{if(estado.usuario?.status==='aprovado')void dados.registrarSinalSessao().catch(()=>{});},60000);
aplicarTema();
aplicarTamanhoFonte();
dados.obterPerfilAtual().then(usuario=>{estado.usuario=usuario;return usuario ? mostrar('inicio') : telaLogin(true);}).catch(e=>{telaLogin();erro(e.message);});
