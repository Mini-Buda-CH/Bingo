// Ayudas para armar HTML de las vistas

import { COLORES } from '../partida/partida.js';

export function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function colorJugador(color) {
  const nombre = COLORES.includes(color) ? color : 'blanco';

  return `style="--color-ficha: var(--jugador-${nombre})"`;
}

export function logo(clase = '') {
  return `<img class="logo ${clase}" src="assets/logo/logo-blanco.png" alt="Mini Buda" />`;
}

// Puntos con un decimal solo cuando hace falta
export function puntos(valor) {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(1);
}

export const NOMBRE_PREMIO = {
  linea: 'Línea',
  bingo: 'Bingo',
};

// Iconos en trazo, sin emojis
const TRAZOS = {
  pausa: '<path d="M8 5v14M16 5v14"/>',
  seguir: '<path d="M7 5l12 7-12 7z"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  proyector: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  voz: '<path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  silencio: '<path d="M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6"/>',
  otros: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
};

export function icono(nombre) {
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;
}

// Barra de tiempo del modo automático y de la ventana de reclamación
export function barraTiempo(hasta, total, ahora) {
  if (!hasta) {
    return '';
  }

  const pasado = Math.max(0, total - (hasta - ahora));

  return `<div class="tiempo" aria-hidden="true"><span style="animation-duration: ${total}ms; animation-delay: -${pasado}ms"></span></div>`;
}

// Bola con su número; el tamaño lo da la clase
export function bola(numero, clase = '') {
  if (!numero) {
    return `<span class="bola vacia ${clase}" aria-hidden="true"></span>`;
  }

  return `<span class="bola ${clase}">${numero}</span>`;
}

// Solo repinta si el HTML cambió, para no cortar animaciones
const ultimo = new WeakMap();

export function pintar(elemento, html) {
  if (!elemento || ultimo.get(elemento) === html) {
    return;
  }

  ultimo.set(elemento, html);
  elemento.innerHTML = html;
}

// Monta la estructura fija de una vista una sola vez
export function esqueleto(raiz, nombre, html) {
  if (raiz.dataset.vista === nombre) {
    return;
  }

  raiz.dataset.vista = nombre;
  raiz.innerHTML = html;
}

export function region(raiz, clave) {
  return raiz.querySelector(`[data-region="${clave}"]`);
}
