// Pantalla para el público: sala de espera, bola actual, tablero del 1 al 90 y anuncios de premio

import { buscarJugador } from '../partida/partida.js';
import { esc, logo, bola, pintar, esqueleto, region, NOMBRE_PREMIO } from '../comun/html.js';
import { listaJugadores } from '../monitor/lobby.js';

// Filas de 10, del 1 al 90
export function tablero(salidas, clase = '') {
  const salio = new Set(salidas);
  const ultima = salidas.at(-1);
  const celdas = [];

  for (let numero = 1; numero <= 90; numero++) {
    const estado = numero === ultima ? 'ultima' : salio.has(numero) ? 'salio' : '';

    celdas.push(`<span class="celda ${estado}">${numero}</span>`);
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

function sala(raiz, ctx) {
  const { estado } = ctx;

  esqueleto(raiz, 'proyector-sala', `
    <main class="proyectar">
      <header class="marca">
        ${logo()}
        <p class="marca-nombre">Bingo</p>
      </header>
      <div class="qr" data-region="qr"></div>
      <section class="proyectar-texto">
        <h1 class="titulo">Siéntate a la mesa</h1>
        <p class="cuerpo">Escanea el código o escribe la clave en tu celular.</p>
        <p class="proyectar-url">${esc(ctx.urlUnirse)}</p>
        <p class="proyectar-clave">${esc(estado.codigo)}</p>
        <div data-region="jugadores"></div>
      </section>
    </main>
  `);

  pintar(region(raiz, 'qr'), ctx.qr);
  pintar(region(raiz, 'jugadores'), listaJugadores(estado));
}

export function montarProyector(raiz, ctx) {
  const { estado } = ctx;

  if (estado.fase === 'lobby') {
    sala(raiz, ctx);
    return;
  }

  esqueleto(raiz, 'proyector', `
    <main class="proyector-vista">
      <header class="marca">
        ${logo()}
        <p class="marca-nombre">Bingo</p>
        <p class="marca-sala" data-region="sala"></p>
      </header>
      <section class="proyector-bola" data-region="bola"></section>
      <section class="proyector-tablero" data-region="tablero"></section>
    </main>
  `);

  const actual = estado.salidas.at(-1);
  const premio = estado.fase === 'fin' ? 'Partida terminada' : `En juego: ${NOMBRE_PREMIO[estado.premio]}`;

  pintar(region(raiz, 'sala'), `Sala ${esc(estado.codigo)}`);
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
