// Pantalla para el público: bola actual, tablero del 1 al 90 y anuncios de premio

import { buscarJugador } from '../partida/partida.js';
import { esc, logo, bola, pintar, esqueleto, region, NOMBRE_PREMIO } from '../comun/html.js';
import { montarLobby } from '../monitor/lobby.js';

// Filas por decena; las unidades quedan alineadas en columna
export function tablero(salidas, clase = '') {
  const salio = new Set(salidas);
  const ultima = salidas.at(-1);
  const celdas = [];

  for (let numero = 1; numero <= 90; numero++) {
    const fila = Math.min(Math.floor(numero / 10), 8) + 1;
    const columna = numero === 90 ? 11 : (numero % 10) + 1;
    const estado = numero === ultima ? 'ultima' : salio.has(numero) ? 'salio' : '';

    celdas.push(`<span class="celda ${estado}" style="grid-area: ${fila} / ${columna}">${numero}</span>`);
  }

  return `<div class="tablero ${clase}" role="img" aria-label="${salidas.length} de 90 bolas cantadas">${celdas.join('')}</div>`;
}

export function nombresGanadores(estado, premio) {
  const nombres = estado.adjudicados[premio].map((ganador) => buscarJugador(estado, ganador.jugador)?.nombre ?? 'Jugador');

  return [...new Set(nombres)];
}

// Se anuncia la línea hasta que sale la bola siguiente
function hayAnuncio(estado) {
  return estado.fase !== 'fin' && !estado.ventana && estado.anuncio?.bola === estado.salidas.length;
}

function aviso(estado) {
  const anuncio = estado.anuncio;

  return `
    <div class="anuncio">
      <p class="titulo">${NOMBRE_PREMIO[anuncio.premio]}</p>
      <p class="anuncio-nombres">${nombresGanadores(estado, anuncio.premio).map(esc).join(', ')}</p>
    </div>
  `;
}

function final(estado) {
  const linea = nombresGanadores(estado, 'linea').map(esc).join(', ') || 'Nadie';
  const bingo = nombresGanadores(estado, 'bingo').map(esc).join(', ');

  return `
    <div class="anuncio fin">
      <p class="titulo">Bingo</p>
      <p class="anuncio-nombres">${bingo}</p>
      <p class="tenue">Línea: ${linea}. Salieron ${estado.salidas.length} de 90 bolas.</p>
    </div>
  `;
}

export function montarProyector(raiz, ctx) {
  const { estado } = ctx;

  if (estado.fase === 'lobby') {
    montarLobby(raiz, ctx);
    return;
  }

  esqueleto(raiz, 'proyector', `
    <main class="proyector-vista">
      <header class="barra">${logo()}<p class="clave-mini" data-region="sala"></p></header>
      <section class="proyector-bola" data-region="bola"></section>
      <section class="proyector-tablero" data-region="tablero"></section>
    </main>
  `);

  const actual = estado.salidas.at(-1);
  const premio = estado.fase === 'fin' ? 'Partida terminada' : `En juego: ${NOMBRE_PREMIO[estado.premio]}`;

  pintar(region(raiz, 'sala'), `Sala <strong>${esc(estado.codigo)}</strong>`);
  const comprobando = estado.ventana ? `<p class="pastilla">Comprobando ${NOMBRE_PREMIO[estado.ventana.premio].toLowerCase()}</p>` : '';

  // El anuncio de premio ocupa el lugar de la bola
  const centro = estado.fase === 'fin' ? final(estado) : hayAnuncio(estado) ? aviso(estado) : `
    ${bola(actual, 'bola-gigante')}
    <p class="subtitulo">Bola ${estado.salidas.length} de 90</p>
    <p class="cuerpo">${premio}</p>
    ${comprobando}
  `;

  pintar(region(raiz, 'bola'), centro);
  pintar(region(raiz, 'tablero'), tablero(estado.salidas));
}
