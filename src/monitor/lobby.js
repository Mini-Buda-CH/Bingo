// Lobby de la sala: lo comparten el monitor (con mandos) y el proyector (sin botones)

import { MAX_JUGADORES, SEGUNDOS } from '../partida/partida.js';
import { esc, colorJugador, logo, icono, pintar, esqueleto, region } from '../comun/html.js';

export function ajustes(estado) {
  const modos = [
    ['manual', 'Manual'],
    ['auto', 'Automático'],
  ];

  const botonesModo = modos.map(([valor, texto]) => {
    const activo = estado.modo === valor;

    return `<button class="opcion" data-accion="modo" data-valor="${valor}" aria-pressed="${activo}">${texto}</button>`;
  });

  const botonesTiempo = SEGUNDOS.map((segundos) => {
    const activo = estado.segundos === segundos;

    return `<button class="opcion" data-accion="segundos" data-valor="${segundos}" aria-pressed="${activo}">${segundos} s</button>`;
  });

  const tiempo = estado.modo === 'auto' ? `<div class="grupo" role="group" aria-label="Segundos por bola">${botonesTiempo.join('')}</div>` : '';

  return `
    <div class="ajustes">
      <div class="grupo" role="group" aria-label="Extracción">${botonesModo.join('')}</div>
      ${tiempo}
    </div>
  `;
}

function listaJugadores(estado) {
  if (estado.jugadores.length === 0) {
    return '<p class="tenue">Esperando jugadores.</p>';
  }

  const filas = estado.jugadores.map((jugador) => {
    const clase = jugador.conectado ? '' : 'desconectado';
    const cartones = jugador.cartones.length;

    return `
      <li class="${clase}" ${colorJugador(jugador.color)}>
        <span class="ficha-color"></span>
        <span class="nombre" title="${esc(jugador.nombre)}">${esc(jugador.nombre)}</span>
        <span class="cuenta" title="${cartones} cartones">${cartones}</span>
      </li>
    `;
  });

  return `<ul class="jugadores">${filas.join('')}</ul>`;
}

export function montarLobby(raiz, ctx) {
  const { estado, soloVer } = ctx;
  const cartones = estado.jugadores.reduce((suma, jugador) => suma + jugador.cartones.length, 0);
  const barra = soloVer ? '' : `<button class="fantasma" data-accion="abrirProyector">${icono('proyector')}Proyector</button><button class="fantasma" data-accion="salir">${icono('salir')}Salir</button>`;

  esqueleto(raiz, `lobby-${soloVer}`, `
    <main class="monitor lobby ${soloVer ? 'solo-ver' : ''}">
      <header class="barra">${logo()}<div class="mandos">${barra}</div></header>
      <section class="lobby-sala">
        <h1 class="titulo">Bingo</h1>
        <p class="cuerpo">Escanea el código o entra con la clave de sala.</p>
        <div class="lobby-codigo">
          <div class="qr" data-region="qr"></div>
          <p class="clave" data-region="clave"></p>
        </div>
      </section>
      <section class="lobby-panel">
        <h2 class="subtitulo" data-region="titulo"></h2>
        <div class="lista-lobby" data-region="jugadores"></div>
        <div data-region="ajustes"></div>
        <div class="acciones" data-region="iniciar"></div>
      </section>
    </main>
  `);

  pintar(region(raiz, 'qr'), ctx.qr);
  pintar(region(raiz, 'clave'), `<span>${esc(estado.codigo)}</span><small>${esc(ctx.urlUnirse)}</small>`);
  pintar(region(raiz, 'titulo'), `Jugadores ${estado.jugadores.length}/${MAX_JUGADORES} <small>${cartones} cartones</small>`);
  pintar(region(raiz, 'jugadores'), listaJugadores(estado));

  if (soloVer) {
    pintar(region(raiz, 'iniciar'), '<p class="tenue">El anfitrión iniciará la partida.</p>');
    return;
  }

  const vacio = estado.jugadores.length === 0;

  pintar(region(raiz, 'ajustes'), ajustes(estado));
  pintar(region(raiz, 'iniciar'), `
    <button class="primario grande" data-accion="iniciar" ${vacio ? 'disabled' : ''}>Iniciar partida</button>
    <p class="tenue">${vacio ? 'Necesitas al menos un jugador.' : 'Al iniciar se cierran los cartones.'}</p>
  `);
}
