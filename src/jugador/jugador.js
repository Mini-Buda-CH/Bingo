// Vista del jugador en su celular: cartones, última bola y botón de reclamar

import { buscarJugador, MAX_CARTONES, COLORES } from '../partida/partida.js';
import { esc, colorJugador, logo, icono, bola, puntos, pintar, esqueleto, region, NOMBRE_PREMIO } from '../comun/html.js';
import { nombresGanadores } from '../proyector/proyector.js';

// Completo según las marcas del jugador: solo habilita el botón
export function completoPorMarcas(carton, marcas, premio) {
  const marcadas = new Set(marcas);
  const filas = carton.filas.map((fila) => fila.filter((numero) => numero !== null).every((numero) => marcadas.has(numero)));

  return premio === 'linea' ? filas.some(Boolean) : filas.every(Boolean);
}

function casilla(numero, marcas, activo) {
  if (numero === null) {
    return '<span class="hueco" aria-hidden="true"></span>';
  }

  const marcada = marcas.includes(numero);

  return `<button class="casilla ${marcada ? 'marcada' : ''}" data-accion="marcar" data-valor="${numero}" aria-pressed="${marcada}" ${activo ? '' : 'disabled'}>${numero}</button>`;
}

function carton(datos, marcas, activo) {
  const celdas = datos.filas.flat().map((numero) => casilla(numero, marcas, activo));

  return `
    <figure class="carton">
      <figcaption>${esc(datos.id)}</figcaption>
      <div class="carton-rejilla">${celdas.join('')}</div>
    </figure>
  `;
}

function cartones(jugador, ctx) {
  const activo = ctx.estado.fase === 'jugando';
  const lista = jugador.cartones.map((datos) => carton(datos, ctx.marcas[datos.id] ?? [], activo));

  return `<div class="cartones">${lista.join('')}</div>`;
}

function lobby(jugador, estado) {
  const cantidades = Array.from({ length: MAX_CARTONES }, (_, i) => {
    const cantidad = i + 1;
    const activo = jugador.cartones.length === cantidad;

    return `<button class="opcion" data-accion="cartones" data-valor="${cantidad}" aria-pressed="${activo}">${cantidad}</button>`;
  });

  const ocupados = estado.jugadores.filter((otro) => otro.id !== jugador.id).map((otro) => otro.color);
  const libres = COLORES.some((color) => !ocupados.includes(color));
  const muestras = COLORES.map((color) => {
    const activo = jugador.color === color;
    const ocupado = libres && ocupados.includes(color);

    return `<button type="button" class="muestra" data-accion="color" data-valor="${color}" aria-pressed="${activo}" aria-label="Color ${color}${ocupado ? ', ocupado' : ''}" ${ocupado ? 'disabled' : ''} ${colorJugador(color)}></button>`;
  });

  return `
    <div class="tarjeta">
      <p class="etiqueta">Cuántos cartones</p>
      <div class="grupo" role="group" aria-label="Cuántos cartones">${cantidades.join('')}</div>
      <button class="fantasma" data-accion="otrosCartones">${icono('otros')}Otros cartones</button>
      <p class="etiqueta">Color para marcar</p>
      <div class="muestras">${muestras.join('')}</div>
      <p class="tenue">Esperando a que el anfitrión inicie.</p>
    </div>
  `;
}

function cabeza(estado) {
  const ultimas = estado.salidas.slice(-6, -1).reverse().map((numero) => bola(numero, 'bola-mini'));
  const premio = `En juego: ${NOMBRE_PREMIO[estado.premio]}`;

  return `
    <div class="cabeza">
      ${bola(estado.salidas.at(-1), 'bola-media')}
      <div class="cabeza-texto">
        <p class="subtitulo">Bola ${estado.salidas.length}/90</p>
        <p class="tenue">${premio}</p>
        <div class="ultimas" aria-label="Bolas anteriores">${ultimas.join('')}</div>
      </div>
    </div>
  `;
}

function pie(jugador, ctx) {
  const { estado } = ctx;

  if (estado.fase === 'fin') {
    const gano = estado.adjudicados.bingo.some((ganador) => ganador.jugador === jugador.id);
    const quien = nombresGanadores(estado, 'bingo').map(esc).join(', ');
    const texto = gano ? '¡Cantaste bingo!' : `Bingo de ${quien}.`;

    return `<p class="pie-texto">${texto} Tienes ${puntos(jugador.puntos)} puntos.</p>`;
  }

  if (estado.ventana) {
    const mio = estado.ventana.ganadores.some((ganador) => ganador.jugador === jugador.id);
    const texto = mio ? 'Tu reclamación es válida. Cerrando la ventana.' : `Comprobando ${NOMBRE_PREMIO[estado.ventana.premio].toLowerCase()}. ¿También la tienes? Reclama ya.`;
    const listo = jugador.cartones.some((datos) => completoPorMarcas(datos, ctx.marcas[datos.id] ?? [], estado.premio));

    return `
      <p class="pie-texto">${texto}</p>
      ${mio ? '' : `<button class="primario grande" data-accion="reclamar" ${listo ? '' : 'disabled'}>${NOMBRE_PREMIO[estado.premio]}</button>`}
    `;
  }

  const listo = jugador.cartones.some((datos) => completoPorMarcas(datos, ctx.marcas[datos.id] ?? [], estado.premio));
  const meta = estado.premio === 'linea' ? 'completa una fila' : 'completa un cartón';
  const texto = listo ? `¡${NOMBRE_PREMIO[estado.premio]}!` : `${NOMBRE_PREMIO[estado.premio]}: ${meta}`;

  return `<button class="primario grande" data-accion="reclamar" ${listo ? '' : 'disabled'}>${texto}</button>`;
}

export function montarJugador(raiz, ctx) {
  const { estado } = ctx;
  const jugador = buscarJugador(estado, ctx.yo.id);

  if (!jugador) {
    esqueleto(raiz, 'jugador-fuera', `
      <main class="inicio">
        ${logo()}
        <p class="cuerpo">La partida ya empezó. Espera la siguiente.</p>
        <button class="fantasma" data-accion="salir">Salir</button>
      </main>
    `);
    return;
  }

  esqueleto(raiz, 'jugador', `
    <main class="jugador">
      <header class="barra">
        ${logo()}
        <p class="clave-mini" data-region="nombre"></p>
        <button class="fantasma" data-accion="salir" aria-label="Salir">${icono('salir')}</button>
      </header>
      <p class="solo-lector" role="status" aria-atomic="true" data-region="lector"></p>
      <div data-region="arriba"></div>
      <div data-region="cartones"></div>
      <footer class="pie" data-region="pie"></footer>
    </main>
  `);

  // El color puede cambiar en el lobby sin rehacer la vista
  raiz.querySelector('.jugador').setAttribute('style', `--color-ficha: var(--jugador-${jugador.color})`);

  pintar(region(raiz, 'nombre'), `<strong>${esc(jugador.nombre)}</strong>Sala ${esc(estado.codigo)} · ${puntos(jugador.puntos)} puntos`);
  // Aviso para lector de pantalla cuando sale una bola
  const ultima = estado.salidas.at(-1);

  pintar(region(raiz, 'lector'), ultima ? `Salió el ${ultima}` : '');
  pintar(region(raiz, 'arriba'), estado.fase === 'lobby' ? lobby(jugador, estado) : cabeza(estado));
  pintar(region(raiz, 'cartones'), cartones(jugador, ctx));
  pintar(region(raiz, 'pie'), estado.fase === 'lobby' ? '' : pie(jugador, ctx));
}
