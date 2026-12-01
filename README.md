# Tomo

Tomo é um site em português para criar livros, organizar rascunhos, descobrir histórias e acompanhar a leitura. Cada conta tem um perfil e pode decidir se seus livros ficam privados, disponíveis para amigos ou públicos para outros usuários aprovados.

Esta versão usa uma aplicação web em JavaScript sem framework, um servidor Node.js e um banco PostgreSQL local. O servidor entrega a interface e a API pela mesma origem; o navegador não se conecta diretamente ao banco.

## O que o site oferece

- Cadastro e entrada com e-mail ou nome de usuário. Contas novas aguardam aprovação de um administrador.
- Perfil com nome de usuário, biografia e foto de perfil enviada como arquivo.
- Criação e edição de livros, com rascunhos, publicação, capa, fundo de leitura e páginas de até 1.500 caracteres.
- Visibilidade por livro: **Só eu**, **Amigos** (seguir mútuo) ou **Todos aprovados**.
- Bibliotecas, pesquisa de livros e autores, notificações, seguidores e uma estante para livros salvos.
- Pesquisa com abas de resultados para livros e autores.
- Leitor com navegação entre páginas e salvamento do progresso para continuar depois.
- Lixeira para restaurar livros removidos ou excluí-los definitivamente.
- Carrossel manual com cartões explicativos e imagens; inclui controles acessíveis e não avança sozinho.
- Tema claro/escuro, opções de texto maior, atalho para pular ao conteúdo e foco de teclado destacado.
- Formulário de contato que prepara um e-mail para revisão e envio no aplicativo de e-mail do visitante.
- Rodapé com atalhos para contato e acessibilidade, além do mascote ilustrado. A página `front-end/macaco-3d.html` abre uma demonstração separada do modelo 3D.
- Acesso administrativo para aprovar ou recusar contas pendentes.

## Tecnologias

- Node.js 22 ou superior.
- PostgreSQL.
- Driver `pg` para a comunicação entre o servidor e o banco.
- HTML, CSS e JavaScript no navegador, sem etapa de compilação do front-end.

## Executar localmente

### 1. Preparar o PostgreSQL

Crie um banco vazio dedicado ao Tomo, por exemplo `tomo`, usando o pgAdmin ou o `psql`. A conta indicada em `DATABASE_URL` precisa ter permissão para criar o esquema, as funções, as tabelas e os papéis usados pelo projeto.

Copie o modelo de configuração e edite a senha para corresponder ao seu PostgreSQL:

```powershell
Copy-Item .\servidor\.env.example .\servidor\.env
notepad .\servidor\.env
```

O arquivo deve conter `DATABASE_URL`, com uma URL PostgreSQL, e opcionalmente `PORT`:

```dotenv
DATABASE_URL=postgresql://postgres:SUA_SENHA@localhost:5432/tomo
PORT=3000
```

Se a senha tiver caracteres especiais, codifique-os no formato de URL. Não compartilhe nem envie o arquivo `servidor/.env`: ele contém credenciais e é ignorado pelo Git.

### 2. Instalar o esquema e iniciar

No PowerShell, a partir da pasta do projeto:

```powershell
Set-Location .\servidor
npm ci
npm run banco
npm start
```

Abra <http://localhost:3000>. O servidor também aceita outra porta por meio de `PORT`.

`npm run banco` aplica `esquema.sql` uma vez em um banco dedicado. Se encontrar um esquema parcial ou um esquema de autenticação/perfis preexistente, ele para em vez de misturar dados. Para atualizar um banco já utilizado, faça backup e prepare uma migração específica; não apague o banco para contornar esse aviso.

## Criar o primeiro administrador

Cadastre a conta pelo site. Depois, no terminal dentro de `servidor`, promova a conta pelo e-mail usado no cadastro:

```powershell
npm run admin -- pessoa@exemplo.com
```

O comando aprova a conta e concede o papel de administrador. Use-o somente para uma conta de confiança. A conta administrativa pode então aprovar ou recusar novos cadastros na opção **Aprovações** do site.

## Como o projeto está organizado

| Caminho | Responsabilidade |
| --- | --- |
| `front-end/index.html` | Página inicial e ordem de carregamento dos scripts e estilos. |
| `front-end/js/tomo.js` | Controlador da interface: navegação, perfis, biblioteca, editor, leitor, busca e ações. |
| `front-end/conexao/postgresql-dados.js` | Cliente da API; mantém os nomes das operações sincronizados com o servidor. |
| `front-end/inicio/` | Tela inicial, leitura em andamento e estante. |
| `front-end/login/` | Formulários de entrada/cadastro e animação de entrada. |
| `front-end/css/tomo.css` | Estilos gerais, biblioteca, perfil, editor e leitor. |
| `front-end/tema/` | Paletas de cores e alternância de tema. |
| `front-end/personagem/` | Mascote do login e demonstração do modelo 3D. Consulte também `front-end/personagem/LEIA-ME.md`. |
| `servidor/servidor.js` | Servidor HTTP, arquivos estáticos e rotas `/api/<operação>`. |
| `servidor/autenticacao.js` | Cadastro, login, cookies de sessão e logout. |
| `servidor/operacoes.js` | Operações de perfil, livros, leitura, pesquisa, notificações e atividade. |
| `servidor/banco.js` | Pool PostgreSQL e transações com o papel restrito da aplicação. |
| `servidor/instalar-banco.js` | Instalação controlada do esquema. |
| `servidor/aprovar-admin.js` | Promoção de uma conta cadastrada a administrador. |
| `esquema.sql` | Tabelas, funções, gatilhos, regras de acesso e políticas RLS. |
| `entrega/guia-relatorio-projeto-final.docx` | Guia de evidências com análise de contraste e lacuna reservada para a redação original sem IA da Parte C1. |

O front-end envia as operações como pedidos JSON `POST` à mesma origem. Ao adicionar uma operação, mantenha o nome correspondente em `front-end/conexao/postgresql-dados.js` e `servidor/operacoes.js`.

## Dados e privacidade

O esquema organiza dados de autenticação e aplicação em PostgreSQL. Entre as tabelas de aplicação estão perfis, livros, páginas, seguidores, progresso de leitura, livros salvos, notificações, buscas recentes e sessões de atividade.

As permissões também são aplicadas no banco por Row Level Security (RLS), não apenas pela interface. Em geral:

- Rascunhos e livros **Só eu** são visíveis ao autor.
- **Amigos** exige que os dois usuários se sigam.
- **Todos aprovados** permite leitura por contas aprovadas.
- Contas pendentes ou bloqueadas não acessam as áreas da aplicação destinadas a usuários aprovados.

As senhas são armazenadas como hashes derivados com salt. O navegador recebe um cookie `HttpOnly`; o banco guarda o hash do token de sessão.

As opções de tamanho do texto ficam no armazenamento local do navegador. O formulário de contato usa o aplicativo de e-mail padrão e não salva nem envia mensagens pelo servidor.

## Limites desta execução

Esta configuração foi preparada para desenvolvimento local: o servidor escuta em `127.0.0.1` e o exemplo usa HTTP local. Ela não configura hospedagem pública, HTTPS, envio de e-mail pelo servidor nem recuperação de senha. O formulário de contato apenas abre um rascunho no aplicativo de e-mail; a opção de recuperação exibida na entrada informa que esse serviço não está configurado.
