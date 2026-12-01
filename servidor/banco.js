import pg from 'pg';
const { Pool } = pg;

// COLINHA BANCO: DATABASE_URL vem de servidor/.env; o pool reutiliza conexões
// para a API não abrir uma conexão nova com o PostgreSQL a cada requisição.
export function conectarBanco() {
  if (!process.env.DATABASE_URL) throw new Error('Preencha DATABASE_URL no arquivo servidor/.env.');
  return new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
}

// As operações do site rodam dentro de uma transação com o papel restrito
// tomo_usuario. O ID fica local à transação para as políticas RLS identificarem
// o dono dos dados; erro causa rollback e a conexão sempre volta ao pool.
export async function comoUsuario(pool, uid, operacao) {
  const cliente = await pool.connect();
  try {
    await cliente.query('begin');
    await cliente.query('set local role tomo_usuario');
    await cliente.query("select set_config('tomo.usuario_id', $1, true)", [uid]);
    const resultado = await operacao(cliente);
    await cliente.query('commit');
    return resultado;
  } catch (erro) {
    await cliente.query('rollback');
    throw erro;
  } finally {
    cliente.release();
  }
}
