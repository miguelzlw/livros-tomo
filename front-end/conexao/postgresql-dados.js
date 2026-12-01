'use strict';

/*
 * COLINHA CONEXÃO: cada função abaixo envia seus argumentos como um array JSON
 * para /api/<nome>. O servidor e o site usam a mesma origem; o cookie HttpOnly
 * da sessão segue automaticamente. Para adicionar uma ação, sincronize a lista
 * com a chave correspondente em servidor/operacoes.js.
 */
function operacaoLocal(nome) {
  return async (...args) => {
    const resposta = await fetch('/api/' + nome, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(args),
    });
    let dados;
    try { dados = await resposta.json(); }
    catch { throw Error('Abra o Tomo com o servidor local indicado no guia.'); }
    if (!resposta.ok) throw Error(dados.erro || 'Falha ao acessar o banco local.');
    return dados;
  };
}

const dadosTomo = Object.fromEntries([
  'cadastrarConta', 'entrarConta', 'sairConta', 'obterPerfilAtual', 'obterPerfilPorId',
  'atualizarMeuPerfil', 'listarContasPendentes', 'atualizarStatusConta',
  'listarLivrosModeracao', 'moderarOcultarLivro', 'criarLivro', 'salvarEdicao',
  'obterLivroPorId', 'listarMeusLivros', 'listarMeusRascunhos', 'listarFeed',
  'listarLivrosDoAutor', 'obterPaginasDoLivro', 'moverParaLixeira', 'restaurarDaLixeira',
  'listarLixeira', 'excluirRascunhosDefinitivamente', 'excluirDaLixeiraDefinitivamente',
  'salvarProgressoLeitura', 'obterProgressoLeitura', 'listarContinuarLendo', 'verificarLivroSalvo',
  'alternarSalvarParaLer', 'listarSalvosParaLer', 'seguirUsuario', 'deixarDeSeguir',
  'verificarSeguindo', 'listarNotificacoes', 'marcarNotificacaoComoLida', 'buscarLivrosEPerfis',
  'listarBuscasRecentes', 'adicionarBuscaRecente', 'limparBuscasRecentes', 'registrarSinalSessao',
  'listarAtividadeUsuarios',
].map(nome => [nome, operacaoLocal(nome)]));
