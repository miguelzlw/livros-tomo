import { readFile } from 'node:fs/promises';
import { conectarBanco } from './banco.js';

const banco = conectarBanco();
try {
  // COLINHA INSTALAÇÃO: não reaplica o SQL sobre um esquema já instalado.
  // Se encontrar só parte de um esquema, para para evitar misturar bancos.
  const { rows: [estado] } = await banco.query("select to_regclass('auth.sessoes_login') as instalado, to_regclass('public.perfis') as perfis, to_regnamespace('auth') as auth");
  if (estado.instalado) {
    console.log('O esquema local do Tomo já está instalado.');
  } else if (estado.perfis || estado.auth) {
    throw Error('Este banco já tem um esquema de autenticação ou perfis. Use um banco novo dedicado ao Tomo.');
  } else {
    // O esquema central fica na raiz do projeto; este script só o aplica
    // depois de confirmar que o banco dedicado está vazio.
    await banco.query(await readFile(new URL('../esquema.sql', import.meta.url), 'utf8'));
    console.log('Esquema do Tomo instalado.');
  }
} finally {
  await banco.end();
}
