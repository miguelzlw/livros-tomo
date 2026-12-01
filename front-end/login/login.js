/*
 * COLINHA LOGIN: comece pelo objeto LOGIN para mudar títulos e visibilidade.
 * A função telaLogin monta os campos; enviarLogin envia os valores para a API.
 * Posição/tamanho ficam em login.css, cores em tema/cores-do-site.css e o
 * desenho animado do mascote em personagem/macaco.js + personagem/macaco.css.
 */
const LOGIN = {
  mostrarBotaoTema: true,   // Troque true por false para esconder o ícone de tema só no login.
  mostrarRecuperacao: true, // Troque por false para esconder “Esqueceu a senha?”.
  mostrarMacaco: true,      // Troque por false para tirar o macaco e centralizar o formulário.
  tituloEntrada: 'Entrar no Tomo',
  tituloCadastro: 'Criar sua conta',
};

// COLINHA LOGIN: títulos, campos e posição dos elementos vêm deste bloco.
function telaLogin(abrir = false) {
  const cadastro = estado.cadastro;
  raiz.innerHTML = `<div class="auth-shell" data-tema="${estado.tema}" data-abertura="false" data-mascote="${LOGIN.mostrarMacaco}">
    <a class="skip-link" href="#auth-main">Pular para o conteúdo</a>
    <div id="login-screen" class="auth-screen">${LOGIN.mostrarBotaoTema ? botaoTema('auth-theme-toggle') : ''}
      <main class="auth-main" id="auth-main" tabindex="-1">
        ${LOGIN.mostrarMacaco ? `<div class="auth-illustration" aria-hidden="true">${mascoteLogin()}</div>` : ''}
        <section class="auth-form-content" aria-labelledby="auth-title">
          <span class="auth-brand">${marca('auth-brand-word')}</span>
          <h1 id="auth-title">${seguro(cadastro ? LOGIN.tituloCadastro : LOGIN.tituloEntrada)}</h1>
          <details class="auth-accessibility">
            <summary>Preferências de acessibilidade</summary>
            <div class="auth-font-options" role="group" aria-label="Tamanho do texto">
              <button type="button" data-acao="tamanho-fonte" data-id="padrao" aria-pressed="${estado.tamanhoFonte === 'padrao'}">Padrão</button>
              <button type="button" data-acao="tamanho-fonte" data-id="grande" aria-pressed="${estado.tamanhoFonte === 'grande'}">Grande</button>
              <button type="button" data-acao="tamanho-fonte" data-id="extra-grande" aria-pressed="${estado.tamanhoFonte === 'extra-grande'}">Extra grande</button>
            </div>
          </details>
          <form class="auth-form" data-form="auth">
            ${cadastro ? '<label class="auth-field">Nome de usuário<input name="usuario" autocomplete="username" required placeholder="Seu nome no Tomo"></label>' : ''}
            <label class="auth-field">${cadastro ? 'E-mail' : 'E-mail ou nome de usuário'}<input name="email" type="${cadastro ? 'email' : 'text'}" autocomplete="${cadastro ? 'email' : 'username'}" required placeholder="${cadastro ? 'voce@exemplo.com' : 'Seu e-mail ou usuário'}"></label>
            <div class="auth-field"><label for="auth-password">Senha</label><div class="auth-password-wrap"><input id="auth-password" name="senha" type="password" autocomplete="${cadastro ? 'new-password' : 'current-password'}" required minlength="6" placeholder="Sua senha">${botao('senha','Mostrar','','auth-password-toggle')}</div></div>
            ${!cadastro && LOGIN.mostrarRecuperacao ? botao('recuperar','Esqueceu a senha?','','auth-recovery') : ''}
            <p class="auth-message auth-message-error" role="status" data-mensagem hidden></p>
            <button type="submit" class="auth-submit">${cadastro ? 'Criar conta' : 'Entrar'} <span aria-hidden="true">→</span></button>
          </form>
          <p class="auth-switch">${cadastro ? 'Já tem uma conta?' : 'Ainda não tem conta?'} ${botao('alternar-auth',cadastro ? 'Entrar' : 'Criar conta')}</p>
          <p class="auth-contact"><button type="button" data-acao="abrir-contato">Contato</button></p>
        </section>
      </main>
    </div>
  </div>`;
  if (abrir && !reduzido.matches) animarMarca();
}
async function enviarLogin(f) {
      const cadastro=estado.cadastro;
      const r=cadastro?await dados.cadastrarConta(f.get('email'),f.get('senha'),f.get('usuario')):await dados.entrarConta(f.get('email'),f.get('senha'));
      if(!r.sucesso || !r.perfil){erro(r.mensagem || 'Não foi possível entrar.');return;}
      estado.usuario=r.perfil;estado.cadastro=false;await mostrar('inicio');
      if (r.perfil.status === 'aprovado') void dados.registrarSinalSessao().catch(() => {});
}
