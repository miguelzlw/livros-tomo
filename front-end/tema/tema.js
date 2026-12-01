/*
 * COLINHA TEMA: esta tela não define cores; ela escolhe o atributo data-tema
 * que ativa as paletas em cores-do-site.css. A preferência fica no navegador.
 * Para trocar os desenhos do botão, edite os SVGs abaixo, não o CSS da paleta.
 */
const iconesTema = {
  claro: '<svg class="theme-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5a8.6 8.6 0 1 0 12 12Z"/></svg>',
  escuro: '<svg class="theme-toggle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>',
};

function aplicarTema() {
  document.documentElement.dataset.tema = estado.tema;
  document.documentElement.style.colorScheme = estado.tema === 'escuro' ? 'dark' : 'light';
}
function mudarTema(btn) {
  estado.tema = estado.tema === 'claro' ? 'escuro' : 'claro';
  localStorage.setItem('tomo_tema', estado.tema);
  aplicarTema();
  const auth = raiz.querySelector('.auth-shell');
  if (auth) auth.dataset.tema = estado.tema;
  btn.innerHTML = iconesTema[estado.tema];
  btn.setAttribute('aria-label', estado.tema === 'claro' ? 'Ativar tema escuro' : 'Ativar tema claro');
}
const botaoTema = classe => `<button type="button" class="${classe}" data-acao="tema" aria-label="Ativar tema ${estado.tema === 'claro' ? 'escuro' : 'claro'}" title="Alternar tema">${iconesTema[estado.tema]}</button>`;

