/*
 * COLINHA ANIMAÇÃO: a marca aparece no centro, depois se desloca até o logo
 * do formulário. Os tempos dos passos abaixo devem permanecer em sincronia
 * com o setTimeout final, que remove a camada de abertura.
 */
function animarMarca() {
  const tela = raiz.querySelector('#login-screen');
  const shell = raiz.querySelector('.auth-shell');
  const destino = raiz.querySelector('.auth-brand');
  const capa = document.createElement('div');
  capa.id = 'splash-screen';
  capa.className = 'auth-opening';
  capa.setAttribute('aria-hidden', 'true');
  capa.innerHTML = `<div class="splash-logo-container"><span class="opening-ring"></span>${marca('opening-word')}</div>`;
  shell.prepend(capa);
  shell.dataset.abertura = 'true';
  const marcaInicial = capa.querySelector('.splash-logo-container');
  // Anel e texto entram primeiro; depois o conjunto viaja até a marca do login.
  capa.querySelector('.opening-ring').animate([{ rotate: '0deg' }, { rotate: '360deg', opacity: 0 }], { duration: 820, fill: 'forwards' });
  capa.querySelector('.opening-word').animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { delay: 620, duration: 420, fill: 'forwards' });
  const doMeio = marcaInicial.getBoundingClientRect();
  const ateMarca = destino.getBoundingClientRect();
  marcaInicial.animate([{ transform: 'none' }, { transform: `translate(${ateMarca.left + (ateMarca.width-doMeio.width)/2}px,${ateMarca.top + (ateMarca.height-doMeio.height)/2}px) scale(${ateMarca.width/Math.max(1, doMeio.width)})` }], { delay: 1180, duration: 680, fill: 'forwards', easing: 'cubic-bezier(.22,1,.36,1)' });
  tela.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 1500, duration: 400, fill: 'backwards' });
  // 1180 ms de espera + 680 ms de deslocamento + 60 ms de folga.
  setTimeout(() => { capa.remove(); shell.dataset.abertura = 'false'; }, 1920);
}
