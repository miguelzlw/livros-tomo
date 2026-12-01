# Tudo do macaco

- `macaco-recorte.webp` é a imagem do macaco e dos livros. Para mudar o pelo no login, troque essa imagem por uma versão recolorida de **900 × 675** com o mesmo enquadramento. Isso mantém o SVG de olhos e página alinhado.
- `macaco.js` coloca a imagem, os olhos desenhados em SVG, as folhas e os papéis. Na lista `folhas`, `tempo` e `atraso` estão em segundos. `tamanho`, `x` e `y` ajustam cada objeto.
- `macaco.css` contém `mascotOrbit` para a órbita, `mascotBlink` para a piscada e `mascotTurnPage` para a página virando. Procure `.mascot-character` para o tamanho do conjunto.
- `estudio-3d/` reúne o modelo, o visualizador, o CSS, a biblioteca Three.js e o GLB. Abra `../macaco-3d.html` para testar. Para mudar a cor inicial do pelo 3D, edite o material `fur` em `modelo-3d.js`.

O macaco do login é uma imagem com movimento em camadas. O estúdio usa um modelo tridimensional separado.
