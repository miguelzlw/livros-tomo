import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { conectarBanco, comoUsuario } from './banco.js';
import { cadastrar, entrar, sair, usuarioDaSessao } from './autenticacao.js';
import { operacoes } from './operacoes.js';

const raiz = fileURLToPath(new URL('../front-end/', import.meta.url));
const base = resolve(raiz) + sep;
const tipos = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};
const pool = conectarBanco();

// Toda resposta da API, inclusive erros, tem JSON e o tipo de conteúdo correto.
function json(res, codigo, dados) {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(dados));
}
async function lerArgumentos(req) {
  const partes = [];
  let bytes = 0;
  for await (const parte of req) {
    bytes += parte.length;
    if (bytes > 2 * 1024 * 1024) throw Object.assign(Error('Pedido muito grande.'), { status: 413 });
    partes.push(parte);
  }
  let dados;
  try { dados = JSON.parse(Buffer.concat(partes).toString('utf8')); }
  catch { throw Object.assign(Error('JSON inválido.'), { status: 400 }); }
  if (!Array.isArray(dados)) throw Object.assign(Error('Formato de pedido inválido.'), { status: 400 });
  return dados;
}

async function api(req, res, acao) {
  if (req.method !== 'POST') return json(res, 405, { erro: 'Use POST.' });
  // O navegador chama a API na mesma origem e usa apenas JSON.
  if (req.headers['sec-fetch-site'] === 'cross-site' ||
      (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`)) {
    return json(res, 403, { erro: 'Origem inválida.' });
  }
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    return json(res, 415, { erro: 'Envie application/json.' });
  }
  const args = await lerArgumentos(req);
  // Autenticação fica separada das operações comuns; novas ações de dados
  // devem ser incluídas em operacoes.js e chamadas pelo mesmo nome no front-end.
  if (acao === 'cadastrarConta') return json(res, 200, await cadastrar(pool, req, res, args));
  if (acao === 'entrarConta') return json(res, 200, await entrar(pool, req, res, args));
  if (acao === 'sairConta') return json(res, 200, await sair(pool, req, res));
  const usuario = await usuarioDaSessao(pool, req);
  if (acao === 'obterPerfilAtual') return json(res, 200, usuario);
  if (!Object.hasOwn(operacoes, acao)) return json(res, 404, { erro: 'Operação desconhecida.' });
  if (!usuario) return json(res, 401, { erro: 'Sua sessão terminou. Entre novamente.' });
  if (usuario.status !== 'aprovado') return json(res, 403, { erro: 'A conta precisa estar aprovada.' });
  const dados = await comoUsuario(pool, usuario.id, db => operacoes[acao](db, usuario.id, ...args));
  return json(res, 200, dados);
}

async function estatico(req, res, rota) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { erro: 'Método inválido.' });
  const caminho = decodeURIComponent(rota === '/' ? '/index.html' : rota);
  const arquivo = resolve(base, '.' + caminho);
  const tipo = tipos[extname(arquivo)];
  if (!arquivo.startsWith(base) || !tipo || caminho.split('/').some(parte => parte.startsWith('.'))) {
    return json(res, 404, { erro: 'Arquivo não encontrado.' });
  }
  const info = await stat(arquivo).catch(() => null);
  if (!info?.isFile()) return json(res, 404, { erro: 'Arquivo não encontrado.' });
  res.writeHead(200, { 'Content-Type': tipo, 'Content-Length': info.size });
  if (req.method === 'HEAD') return res.end();
  await pipeline(createReadStream(arquivo), res);
}

try {
  const { rows: [estado] } = await pool.query("select to_regclass('auth.sessoes_login') as instalado");
  if (!estado.instalado) throw Error('Execute npm run banco antes de iniciar.');
} catch (error) {
  console.error('Falha ao abrir o PostgreSQL:', error.code || error.message);
  await pool.end();
  process.exit(1);
}

const servidor = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) await api(req, res, url.pathname.slice(5));
    else await estatico(req, res, url.pathname);
  } catch (erro) {
    if (res.headersSent) return res.destroy();
    const mensagens = {
      '23505': 'Já existe um registro com esses dados.',
      '23514': 'Os dados não atendem às regras do banco.',
      '22P02': 'Identificador ou formato inválido.',
      '42501': 'Você não tem permissão para isso.',
    };
    const mensagem = mensagens[erro.code] || (erro.code === 'P0001' || erro.status ? erro.message : null);
    if (!mensagem) console.error('Erro ao atender requisição:', erro.code || erro.name);
    json(res, erro.status || (erro.code === '42501' ? 403 : mensagem ? 400 : 500),
      { erro: mensagem || 'Não foi possível concluir esta operação.' });
  }
});

// PORT é a porta do site/API; DATABASE_URL usa a porta independente do PostgreSQL.
const porta = Number(process.env.PORT || 3000);
servidor.listen(porta, '127.0.0.1', () => console.log(`Tomo com PostgreSQL em http://localhost:${porta}`));
