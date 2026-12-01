/*
 * COLINHA PERSONAGEM: cada objeto em folhas controla uma folha/papel da órbita:
 * papel escolhe a imagem; atraso e tempo mudam o ritmo; tamanho define pixels;
 * x/y definem o ponto de repouso e giro define a rotação. O caminho animado
 * está em macaco.css; o SVG abaixo desenha piscada e página virando sobre a arte.
 */
const folhas = [
  { papel: false, atraso: -1, tempo: 18, tamanho: 54, x: '-36cqw', y: '-12cqw', giro: -30 },
  { papel: true, atraso: -5, tempo: 22, tamanho: 78, x: '32cqw', y: '13cqw', giro: 15 },
  { papel: false, atraso: -8, tempo: 18, tamanho: 66, x: '36cqw', y: '-18cqw', giro: 50 },
  { papel: false, atraso: -12, tempo: 20, tamanho: 44, x: '-23cqw', y: '20cqw', giro: -65 },
  { papel: true, atraso: -16, tempo: 22, tamanho: 66, x: '-34cqw', y: '9cqw', giro: -20 },
  { papel: false, atraso: -15, tempo: 18, tamanho: 50, x: '25cqw', y: '22cqw', giro: 20 },
  { papel: true, atraso: -10, tempo: 24, tamanho: 58, x: '-10cqw', y: '-28cqw', giro: 35 },
];
// Camada SVG sobre a imagem do macaco: preserve os IDs usados pelos recortes.
const movimentoMacaco = `<svg class="mascot-character-motion" viewBox="0 0 900 675" aria-hidden="true">
    <defs>
      
      <clipPath id="mascot-book-interior"><path d="M410 220 H700 V270 L677 277 Q622 289 575 335 Q515 310 440 304 L410 300 Z" /></clipPath>
      
      <radialGradient id="mascot-eye-skin"><stop stop-color="#ffcea0" /><stop offset="1" stop-color="#f6bd8d" /></radialGradient>
      <radialGradient id="mascot-iris"><stop stop-color="#572a15" /><stop offset=".72" stop-color="#301409" /><stop offset="1" stop-color="#1e0b05" /></radialGradient>
      <linearGradient id="mascot-turn-paper" x1="0" x2="1"><stop stop-color="#d7be94" /><stop offset=".42" stop-color="#fff2d4" /><stop offset="1" stop-color="#f5dfba" /></linearGradient>
    </defs>
<g transform="translate(403 195) rotate(-16)">
      <ellipse rx="21" ry="24" fill="url(#mascot-eye-skin)" />
      <g class="mascot-eye-open">
        <ellipse rx="16.5" ry="19" fill="#ffe0b5" />
        <ellipse cx="3" cy="5" rx="13.5" ry="16" fill="url(#mascot-iris)" />
        <ellipse cx="0" cy="-2" rx="3.4" ry="4" fill="#fff9ea" />
      </g>
      <path class="mascot-eye-closed" d="M-15 1 Q0 12 15 1" fill="none" stroke="#713a21" stroke-width="3.5" stroke-linecap="round" />
    </g>
<g transform="translate(508 166) rotate(-16)">
      <ellipse rx="21" ry="24" fill="url(#mascot-eye-skin)" />
      <g class="mascot-eye-open">
        <ellipse rx="16.5" ry="19" fill="#ffe0b5" />
        <ellipse cx="3" cy="5" rx="13.5" ry="16" fill="url(#mascot-iris)" />
        <ellipse cx="0" cy="-2" rx="3.4" ry="4" fill="#fff9ea" />
      </g>
      <path class="mascot-eye-closed" d="M-15 1 Q0 12 15 1" fill="none" stroke="#713a21" stroke-width="3.5" stroke-linecap="round" />
    </g>
    <g clip-path="url(#mascot-book-interior)">
      <path class="mascot-page-turn" fill="url(#mascot-turn-paper)" stroke="#d7bd95" stroke-width=".8" d="M574 333 C602 303 634 281 666 274 C638 275 602 300 574 333 Z" />
    </g>
  </svg>`;
function mascoteLogin() {
  // A imagem principal, o SVG animado e as órbitas formam uma única cena.
  return `<div class="mascot-stage"><div class="mascot-character"><img class="auth-mascot" src="personagem/macaco-recorte.webp" width="900" height="675" alt="">${movimentoMacaco}</div>${folhas.map(folha => `<span class="mascot-orbit ${folha.papel ? 'mascot-orbit-paper' : ''}" style="--atraso:${folha.atraso}s;--tempo:${folha.tempo}s;--tamanho:${folha.tamanho}px;--repouso-x:${folha.x};--repouso-y:${folha.y};--giro:${folha.giro}deg"><img src="personagem/${folha.papel ? 'papel-orbita' : 'folha-orbita'}.webp" width="180" height="180" alt="" draggable="false"></span>`).join('')}</div>`;
}
