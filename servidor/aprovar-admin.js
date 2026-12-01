import { conectarBanco } from './banco.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw Error('Use npm run admin -- email-da-conta');
const banco = conectarBanco();
try {
  // COLINHA ADMIN: use o e-mail exato de uma conta já cadastrada.
  // A promoção também aprova o perfil para liberar o painel administrativo.
  const { rows } = await banco.query(
    `update public.perfis p set papel = 'admin', status = 'aprovado'
     from auth.users u where u.id = p.id and u.email = $1 returning p.nome_usuario`,
    [email],
  );
  if (!rows.length) throw Error('Cadastre essa conta no site antes de promovê-la.');
  console.log('Administrador aprovado:', rows[0].nome_usuario);
} finally {
  await banco.end();
}
