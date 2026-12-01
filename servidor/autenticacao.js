import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);
const dadosInvalidos = { sucesso: false, mensagem: 'Confira o usuário ou e-mail e a senha.' };
const duracao = 7 * 24 * 60 * 60;
const hashToken = token => createHash('sha256').update(token).digest('hex');

// COLINHA AUTENTICAÇÃO: o navegador só guarda o token aleatório no cookie
// HttpOnly; no banco fica o SHA-256 do token, nunca o token que pode ser usado.
function obterToken(req) {
  for (const parte of (req.headers.cookie || '').split(';')) {
    const [chave, valor] = parte.trim().split('=');
    if (chave === 'tomo_sessao' && /^[a-f0-9]{64}$/.test(valor || '')) return valor;
  }
  return null;
}

function cookie(res, valor, maxAge) {
  res.setHeader('Set-Cookie', `tomo_sessao=${valor}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}`);
}

// Ao entrar ou sair, invalida a sessão anterior deste navegador, se existir.
async function encerrar(pool, req) {
  const token = obterToken(req);
  if (token) await pool.query('delete from auth.sessoes_login where token_hash = $1', [hashToken(token)]);
}

async function abrirSessao(pool, req, res, uid) {
  await encerrar(pool, req);
  const token = randomBytes(32).toString('hex');
  await pool.query("insert into auth.sessoes_login values ($1,$2,now() + interval '7 days')", [hashToken(token), uid]);
  cookie(res, token, duracao);
  return (await pool.query('select * from public.perfis where id = $1', [uid])).rows[0];
}

// Procura uma sessão ainda válida e devolve o perfil que as rotas vão autorizar.
export async function usuarioDaSessao(pool, req) {
  const token = obterToken(req);
  if (!token) return null;
  const { rows } = await pool.query(
    `select p.* from auth.sessoes_login s join public.perfis p on p.id = s.usuario_id
     where s.token_hash = $1 and s.expira_em > now()`, [hashToken(token)],
  );
  return rows[0] || null;
}

// Cadastro: valida os campos, deriva o hash da senha e insere a conta.
// O trigger do esquema cria o perfil pendente; abrirSessao devolve esse perfil.
export async function cadastrar(pool, req, res, [email, senha, nome]) {
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 254 ||
      typeof senha !== 'string' || senha.length < 6 || senha.length > 256 ||
      typeof nome !== 'string' || !nome.trim() || nome.trim().length > 80 || nome.includes('@')) {
    return { sucesso: false, mensagem: 'Informe um e-mail válido, um usuário sem @ e uma senha com 6 a 256 caracteres.' };
  }
  const salt = randomBytes(16).toString('hex');
  const hash = (await derivar(senha, salt, 64)).toString('hex');
  try {
    const { rows: [conta] } = await pool.query(
      'insert into auth.users (email,raw_user_meta_data,salt,senha_hash) values ($1,$2,$3,$4) returning id',
      [email.trim().toLowerCase(), { nome_usuario: nome.trim().toLowerCase() }, salt, hash],
    );
    return { sucesso: true, perfil: await abrirSessao(pool, req, res, conta.id) };
  } catch (erro) {
    if (erro.code === '23505') return { sucesso: false, mensagem: 'Este e-mail ou nome de usuário já está cadastrado.' };
    throw erro;
  }
}

// Entrada aceita e-mail ou nome de usuário. Scrypt e comparação em tempo
// constante evitam armazenar senha em texto e reduzem diferenças de resposta.
export async function entrar(pool, req, res, [identificador, senha]) {
  if (typeof identificador !== 'string' || typeof senha !== 'string' || senha.length > 256 || identificador.length > 254) return dadosInvalidos;
  const login = identificador.trim().toLowerCase();
  const { rows: [conta] } = await pool.query(
    `select u.id,u.salt,u.senha_hash from auth.users u join public.perfis p on p.id = u.id
     where (case when $2 then u.email else p.nome_usuario end) = $1`, [login, login.includes('@')],
  );
  const candidato = await derivar(senha, conta?.salt || 'tomo-login-sem-conta', 64);
  const existente = Buffer.from(conta?.senha_hash || '0'.repeat(128), 'hex');
  if (!timingSafeEqual(candidato, existente) || !conta) return dadosInvalidos;
  return { sucesso: true, perfil: await abrirSessao(pool, req, res, conta.id) };
}

// Sair invalida a sessão no banco e apaga o cookie no navegador.
export async function sair(pool, req, res) {
  await encerrar(pool, req);
  cookie(res, '', 0);
  return true;
}
