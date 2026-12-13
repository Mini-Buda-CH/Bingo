// Panel del anfitrión: extracción, reclamaciones, registro y jugadores

import { buscarJugador, VENTANA_MS } from '../partida/partida.js';
import { faltan } from '../carton/carton.js';
import { esc, colorJugador, logo, icono, bola, barraTiempo, puntos, pintar, esqueleto, region, NOMBRE_PREMIO } from '../comun/html.js';
import { montarLobby, ajustes } from './lobby.js';
import { nombresGanadores } from '../proyector/proyector.js';

function mandos(estado, ahora) {
  if (estado.ventana) {
    const ganadores = estado.ventana.ganadores.map((ganador) => {
      const jugador = buscarJugador(estado, ganador.jugador);

      return `<li ${colorJugador(jugador?.color)}><span class="ficha-color"></span><span class="nombre">${esc(jugador?.nombre)}</span><span class="tenue">${esc(ganador.carton)}</span></li>`;
    });

    return `
      <div class="reclamo">
        <h2 class="subtitulo">Comprobando ${NOMBRE_PREMIO[estado.ventana.premio].toLowerCase()}</h2>
        <p>Cartones válidos. Se aceptan más reclamaciones hasta que se llene la barra.</p>
        ${barraTiempo(estado.ventana.cierraEn, VENTANA_MS, ahora)}
        <ul class="ganadores">${ganadores.join('')}</ul>
      </div>
    `;
  }

  if (estado.fase === 'fin') {
    return '<button class="primario grande" data-accion="nuevaPartida">Otra partida</button>';
  }

  const pausa = estado.modo === 'auto' ? `<button class="fantasma" data-accion="pausa">${icono(estado.pausado ? 'seguir' : 'pausa')}${estado.pausado ? 'Seguir' : 'Pausa'}</button>` : '';
  const sacar = estado.modo === 'manual' ? '<button class="primario grande" data-accion="sacar">Sacar bola <kbd>Espacio</kbd></button>' : '';
  const tiempo = estado.siguienteEn ? barraTiempo(estado.siguienteEn, estado.segundos * 1000, ahora) : '';
  const enPausa = estado.modo === 'auto' && estado.pausado ? '<p class="pastilla">En pausa</p>' : '';

  return `
    ${sacar}
    ${tiempo}
    ${enPausa}
    <div class="fila-mandos">${ajustes(estado)}${pausa}</div>
  `;
}

function registro(estado) {
  if (estado.salidas.length === 0) {
    return '<p class="tenue">Aún no sale ninguna bola.</p>';
  }

  // La más reciente primero para que siempre se vea
  const fichas = estado.salidas.map((numero, i) => `<li><small>${i + 1}</small>${numero}</li>`).reverse();

  return `<ol class="registro" reversed>${fichas.join('')}</ol>`;
}

function avance(estado) {
  const conectados = estado.jugadores.filter((jugador) => jugador.conectado).length;
  const sinSenal = estado.jugadores.length - conectados;

  const filas = estado.jugadores.map((jugador) => {
    const cuentas = jugador.cartones.map((carton) => faltan(carton, estado.salidas));
    const linea = Math.min(...cuentas.map((cuenta) => cuenta.linea));
    const bingo = Math.min(...cuentas.map((cuenta) => cuenta.bingo));
    // Sin señal ocupa el lugar de los faltantes para no tapar el nombre
    const datos = jugador.conectado ? `
        <span class="dato" title="Cartones">${jugador.cartones.length}c</span>
        <span class="dato" title="Faltan para línea">L${linea}</span>
        <span class="dato" title="Faltan para bingo">B${bingo}</span>
      ` : '<span class="etiqueta-roja">Sin señal</span>';

    return `
      <li ${colorJugador(jugador.color)}>
        <span class="ficha-color"></span>
        <span class="nombre" title="${esc(jugador.nombre)}">${esc(jugador.nombre)}</span>
        ${datos}
        <span class="dato puntos" title="Puntos">${puntos(jugador.puntos)}</span>
      </li>
    `;
  });

  const resumen = `<p class="tenue">${conectados} conectados${sinSenal ? `, <span class="etiqueta-roja">${sinSenal} sin señal</span>` : ''}. L y B: números que le faltan a su mejor cartón.</p>`;
  const columnas = estado.jugadores.length > 8 ? 'dos-columnas' : '';

  return `${resumen}<ul class="avance ${columnas}">${filas.join('')}</ul>`;
}

function resultado(estado) {
  const linea = nombresGanadores(estado, 'linea').map(esc).join(', ') || 'Nadie';
  const bingo = nombresGanadores(estado, 'bingo').map(esc).join(', ');

  return `
    <div class="resultado">
      <h2 class="subtitulo">Bingo: ${bingo}</h2>
      <p>Línea: ${linea}. Salieron ${estado.salidas.length} de 90 bolas.</p>
    </div>
  `;
}

export function montarMonitor(raiz, ctx) {
  const { estado } = ctx;

  if (estado.fase === 'lobby') {
    montarLobby(raiz, ctx);
    return;
  }

  esqueleto(raiz, 'monitor-partida', `
    <main class="monitor panel">
      <header class="barra">
        ${logo()}
        <p class="clave-mini" data-region="sala"></p>
        <div class="mandos" data-region="barra"></div>
      </header>
      <section class="tarjeta panel-bola">
        <div class="panel-actual" data-region="actual"></div>
        <div class="panel-mandos" data-region="mandos"></div>
      </section>
      <section class="tarjeta panel-registro">
        <h2 class="subtitulo" data-region="titulo-registro"></h2>
        <div class="desliza" data-region="registro"></div>
      </section>
      <section class="tarjeta panel-jugadores">
        <h2 class="subtitulo">Jugadores</h2>
        <div class="desliza" data-region="avance"></div>
      </section>
    </main>
  `);

  const actual = estado.salidas.at(-1);
  const premio = estado.fase === 'fin' ? 'Partida terminada' : `En juego: ${NOMBRE_PREMIO[estado.premio]}`;
  const voz = ctx.voz ? 'voz' : 'silencio';

  pintar(region(raiz, 'sala'), `Sala <strong>${esc(estado.codigo)}</strong> · Partida ${estado.numero}`);
  pintar(region(raiz, 'barra'), `
    <button class="fantasma" data-accion="voz" aria-pressed="${ctx.voz}">${icono(voz)}Voz</button>
    <button class="fantasma" data-accion="abrirProyector">${icono('proyector')}Proyector</button>
    <button class="fantasma" data-accion="salir">${icono('salir')}Salir</button>
  `);
  pintar(region(raiz, 'actual'), `
    ${bola(actual, 'bola-grande')}
    <div>
      <p class="subtitulo">Bola ${estado.salidas.length} de 90</p>
      <p class="tenue">${premio}</p>
    </div>
  `);
  pintar(region(raiz, 'mandos'), estado.fase === 'fin' ? resultado(estado) + mandos(estado, ctx.ahora) : mandos(estado, ctx.ahora));
  pintar(region(raiz, 'titulo-registro'), `Registro ${estado.salidas.length}/90`);
  pintar(region(raiz, 'registro'), registro(estado));
  pintar(region(raiz, 'avance'), avance(estado));
}
