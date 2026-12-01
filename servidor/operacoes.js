/*
 * COLINHA OPERAÇÕES: cada chave deste objeto vira uma ação /api/<chave>.
 * A API passa primeiro o db (papel tomo_usuario) e o uid da sessão; os valores
 * restantes são os argumentos enviados pela tela. Mantenha nomes sincronizados
 * com a lista em front-end/conexao/postgresql-dados.js.
 *
 * Os blocos abaixo cobrem perfil/moderação, livros/páginas, leitura/estante,
 * seguidores/notificações e pesquisa/atividade. As regras de acesso continuam
 * no PostgreSQL (RLS); consultas de escrita usam parâmetros $1, $2 etc.
 */
const livroComAutor = 'l.*, to_jsonb(p) as autor';
const juntarAutor = 'left join public.perfis p on p.id = l.autor_id';
const publicados = "l.situacao = 'lancado' and not l.lixeira";
const um = resultado => resultado.rows[0] ?? null;

export const operacoes = {
  async obterPerfilPorId(db, _uid, id) {
    return um(await db.query('select * from public.perfis where id = $1', [id]));
  },
  async atualizarMeuPerfil(db, uid, campos) {
    const { nome_usuario, bio, foto_url } = campos;
    if (foto_url != null && typeof foto_url !== 'string') {
      throw Object.assign(Error('A foto do perfil deve ser um endereço ou uma imagem carregada.'), { status: 400 });
    }
    const foto = (foto_url || '').trim();
    const urlFotoValida = /^https?:\/\/\S+$/i.test(foto);
    // Uploads pequenos ficam em linha e cabem na coluna de texto já existente, sem alterar o esquema.
    const imagemCarregadaValida = foto.length <= 1_400_000 &&
      /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(foto);
    if (foto && !urlFotoValida && !imagemCarregadaValida) {
      throw Object.assign(Error('Use uma imagem PNG, JPG, WebP ou GIF de até 1 MB.'), { status: 400 });
    }
    return um(await db.query(
      `update public.perfis set nome_usuario = lower(trim($2)), bio = $3, foto_url = nullif($4,'')
       where id = $1 and length(trim($2)) between 1 and 80 returning *`,
      [uid, nome_usuario, bio, foto],
    ));
  },
  async listarContasPendentes(db) {
    const { rows } = await db.query("select * from public.perfis where status = 'pendente' order by criado_em desc");
    return rows;
  },
  async atualizarStatusConta(db, _uid, id, status) {
    return um(await db.query('select public.alterar_status_conta($1,$2) as ok', [id, status])).ok;
  },
  async listarLivrosModeracao(db) {
    return (await db.query('select * from public.listar_livros_moderacao()')).rows;
  },
  async moderarOcultarLivro(db, _uid, id, ocultar) {
    return um(await db.query('select public.moderar_livro($1,$2) as ok', [id, ocultar])).ok;
  },
  async criarLivro(db, uid, { titulo }) {
    return um(await db.query('insert into public.livros (autor_id,titulo) values ($1,$2) returning *', [uid, titulo]));
  },
  async salvarEdicao(db, _uid, id, campos, paginas) {
    return um(await db.query('select public.salvar_edicao($1,$2,$3) as ok', [id, campos, JSON.stringify(paginas)])).ok;
  },
  async obterLivroPorId(db, _uid, id) {
    return um(await db.query(`select ${livroComAutor} from public.livros l ${juntarAutor} where l.id = $1`, [id]));
  },
  async listarMeusLivros(db, uid) {
    return meusLivros(db, uid, 'lancado');
  },
  async listarMeusRascunhos(db, uid) {
    return meusLivros(db, uid, 'rascunho');
  },
  async listarFeed(db, uid) {
    return (await db.query(`select ${livroComAutor},
      exists(select 1 from public.salvos s where s.usuario_id = $1 and s.livro_id = l.id) as salvo
      from public.livros l ${juntarAutor}
      where ${publicados} order by l.criado_em desc`, [uid])).rows;
  },
  async listarLivrosDoAutor(db, _uid, id) {
    return (await db.query(`select ${livroComAutor} from public.livros l ${juntarAutor}
      where l.autor_id = $1 and ${publicados} order by l.criado_em desc`, [id])).rows;
  },
  async obterPaginasDoLivro(db, _uid, id) {
    return (await db.query('select * from public.paginas where livro_id = $1 order by numero', [id])).rows;
  },
  async moverParaLixeira(db, _uid, id) {
    return mudarLixeira(db, id, true);
  },
  async restaurarDaLixeira(db, _uid, id) {
    return mudarLixeira(db, id, false);
  },
  async listarLixeira(db, uid) {
    return (await db.query(`select ${livroComAutor} from public.livros l ${juntarAutor}
      where l.autor_id = $1 and l.lixeira order by l.atualizado_em desc`, [uid])).rows;
  },
  async excluirRascunhosDefinitivamente(db, _uid, ids) {
    return (await db.query("delete from public.livros where id = any($1::uuid[]) and situacao = 'rascunho'", [ids])).rowCount > 0;
  },
  async excluirDaLixeiraDefinitivamente(db, _uid, ids) {
    return (await db.query('delete from public.livros where id = any($1::uuid[]) and lixeira', [ids])).rowCount > 0;
  },
  async salvarProgressoLeitura(db, uid, id, numero) {
    await db.query(`insert into public.progresso_leitura (usuario_id,livro_id,pagina_numero) values ($1,$2,$3)
      on conflict (usuario_id,livro_id) do update set pagina_numero=excluded.pagina_numero, atualizado_em=now()`,
    [uid, id, numero]);
    return true;
  },
  async obterProgressoLeitura(db, uid, id) {
    return um(await db.query('select pagina_numero from public.progresso_leitura where usuario_id = $1 and livro_id = $2', [uid, id]))?.pagina_numero ?? 1;
  },
  async listarContinuarLendo(db, uid) {
    return (await db.query(`select r.*,
      (select count(*)::int from public.paginas pg where pg.livro_id = r.livro_id) as total_paginas,
      to_jsonb(l) || jsonb_build_object('autor',to_jsonb(p)) as livro
      from public.progresso_leitura r join public.livros l on l.id = r.livro_id ${juntarAutor}
      where r.usuario_id = $1 and not l.lixeira order by r.atualizado_em desc`, [uid])).rows;
  },
  async verificarLivroSalvo(db, uid, id) {
    return Boolean(um(await db.query('select 1 from public.salvos where usuario_id = $1 and livro_id = $2', [uid, id])));
  },
  async alternarSalvarParaLer(db, uid, id) {
    await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [uid + ':' + id]);
    const removido = await db.query('delete from public.salvos where usuario_id = $1 and livro_id = $2', [uid, id]);
    if (removido.rowCount) return false;
    await db.query('insert into public.salvos (usuario_id,livro_id) values ($1,$2)', [uid, id]);
    return true;
  },
  async listarSalvosParaLer(db, uid) {
    return (await db.query(`select ${livroComAutor} from public.salvos s join public.livros l on l.id = s.livro_id
      ${juntarAutor} where s.usuario_id = $1 and not l.lixeira order by s.criado_em desc`, [uid])).rows;
  },
  async seguirUsuario(db, uid, id) {
    await db.query('insert into public.seguidores (seguidor_id,seguido_id) values ($1,$2) on conflict do nothing', [uid, id]);
    return true;
  },
  async deixarDeSeguir(db, uid, id) {
    await db.query('delete from public.seguidores where seguidor_id = $1 and seguido_id = $2', [uid, id]);
    return true;
  },
  async verificarSeguindo(db, uid, id) {
    return Boolean(um(await db.query('select 1 from public.seguidores where seguidor_id = $1 and seguido_id = $2', [uid, id])));
  },
  async listarNotificacoes(db, uid) {
    return (await db.query('select * from public.notificacoes where usuario_id = $1 order by criado_em desc', [uid])).rows;
  },
  async marcarNotificacaoComoLida(db, uid, id) {
    await db.query('update public.notificacoes set lida = true where usuario_id = $1 and id = $2', [uid, id]);
    return true;
  },
  async buscarLivrosEPerfis(db, _uid, termo) {
    const encontrados = await db.query(`select ${livroComAutor} from public.livros l ${juntarAutor}
      where ${publicados} and strpos(lower(l.titulo), lower($1)) > 0 order by l.criado_em desc`, [termo]);
    const perfis = await db.query("select * from public.perfis where status = 'aprovado' and strpos(lower(nome_usuario), lower($1)) > 0", [termo]);
    return { livros: encontrados.rows, perfis: perfis.rows };
  },
  async listarBuscasRecentes(db, uid) {
    return (await db.query('select * from public.buscas_recentes where usuario_id = $1 order by criado_em desc limit 10', [uid])).rows;
  },
  async adicionarBuscaRecente(db, uid, termo, tipo) {
    await db.query('insert into public.buscas_recentes (usuario_id,termo,tipo) values ($1,$2,$3)', [uid, termo, tipo]);
    return true;
  },
  async limparBuscasRecentes(db, uid) {
    await db.query('delete from public.buscas_recentes where usuario_id = $1', [uid]);
    return true;
  },
  async registrarSinalSessao(db) {
    await db.query('select public.registrar_atividade()');
    return true;
  },
  async listarAtividadeUsuarios(db) {
    return (await db.query('select * from public.sessoes order by ultimo_sinal desc')).rows;
  },
};

async function meusLivros(db, uid, situacao) {
  return (await db.query(`select ${livroComAutor} from public.livros l ${juntarAutor}
    where l.autor_id = $1 and l.situacao = $2 and not l.lixeira order by l.atualizado_em desc`, [uid, situacao])).rows;
}

async function mudarLixeira(db, id, estado) {
  return (await db.query('update public.livros set lixeira = $2 where id = $1', [id, estado])).rowCount === 1;
}
