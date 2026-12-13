// Reglas de la partida. Funciones puras: el anfitrión es el único que las aplica.

import { generarCarton, tieneLinea, tieneBingo, MAX_NUMERO } from '../carton/carton.js';

export const MIN_JUGADORES = 1;

export const MAX_JUGADORES = 20;

export const MAX_CARTONES = 4;

export const SEGUNDOS = [3, 5, 8, 12];

export const VENTANA_MS = 5000;

export const PUNTOS = {
  linea: 20,
  bingo: 80,
};

// Colores de jugador: el valor real vive en tokens.css
export const COLORES = ['verde', 'cielo', 'naranja', 'rojo', 'rosa', 'lila', 'amarillo', 'blanco'];

// Textos de error que ve el jugador o el anfitrión
export const ERRORES = {
  llena: 'La sala está llena',
  empezada: 'La partida ya empezó. Espera la siguiente',
  pocos: 'Se necesita al menos un jugador',
  cartones: `Puedes llevar de 1 a ${MAX_CARTONES} cartones`,
  comprobando: 'Se está comprobando una reclamación',
  sinBolas: 'Ya salieron las 90 bolas',
  segundos: 'Tiempo no válido',
  premio: 'Ese premio ya se adjudicó',
  falsa: 'Aún no está completo según las bolas cantadas',
  yaReclamado: 'Tu reclamación ya está en la lista',
  fase: 'Eso no se puede hacer ahora',
  desconocido: 'Acción desconocida',
};

export function crearPartida(codigo) {
  return {
    codigo,
    fase: 'lobby',
    numero: 0,
    jugadores: [],
    bombo: [],
    salidas: [],
    modo: 'manual',
    segundos: 5,
    pausado: false,
    siguienteEn: null,
    premio: 'linea',
    ventana: null,
    adjudicados: { linea: [], bingo: [] },
    anuncio: null,
  };
}

export function buscarJugador(estado, id) {
  return estado.jugadores.find((jugador) => jugador.id === id);
}

function limpiarTexto(valor, maximo) {
  return String(valor ?? '').trim().slice(0, maximo);
}

function barajar(lista, azar = Math.random) {
  const copia = [...lista];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));

    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia;
}

function nuevosCartones(cantidad) {
  return Array.from({ length: cantidad }, () => generarCarton());
}

function programar(estado, ahora) {
  const corre = estado.fase === 'jugando' && estado.modo === 'auto' && !estado.pausado && !estado.ventana && estado.bombo.length > 0;

  estado.siguienteEn = corre ? ahora + estado.segundos * 1000 : null;
}

// Primer color libre si el pedido ya lo tiene otro; con más de 8 jugadores se repiten
function colorLibre(estado, id, pedido) {
  const ocupados = estado.jugadores
    .filter((jugador) => jugador.id !== id)
    .map((jugador) => jugador.color);

  if (COLORES.includes(pedido) && !ocupados.includes(pedido)) {
    return pedido;
  }

  return COLORES.find((color) => !ocupados.includes(color)) ?? (COLORES.includes(pedido) ? pedido : COLORES[0]);
}

const COMPLETO = {
  linea: tieneLinea,
  bingo: tieneBingo,
};

function unir(estado, accion) {
  const existente = buscarJugador(estado, accion.id);
  const nombre = limpiarTexto(accion.nombre, 20) || 'Jugador';

  if (existente) {
    existente.conectado = true;
    existente.nombre = nombre;
    return null;
  }

  if (estado.fase !== 'lobby') {
    return ERRORES.empezada;
  }

  if (estado.jugadores.length >= MAX_JUGADORES) {
    return ERRORES.llena;
  }

  estado.jugadores.push({
    id: accion.id,
    nombre,
    color: colorLibre(estado, accion.id, accion.color),
    conectado: true,
    cartones: nuevosCartones(1),
    puntos: 0,
  });

  return null;
}

function reclamar(estado, jugador, premio, ahora) {
  if (estado.fase !== 'jugando') {
    return ERRORES.fase;
  }

  if (premio !== estado.premio) {
    return ERRORES.premio;
  }

  // Se comprueba contra el registro, nunca contra las marcas
  const ganadores = jugador.cartones.filter((carton) => COMPLETO[premio](carton, estado.salidas));

  if (ganadores.length === 0) {
    return ERRORES.falsa;
  }

  if (!estado.ventana) {
    estado.ventana = {
      premio,
      cierraEn: ahora + VENTANA_MS,
      ganadores: [],
    };
    estado.siguienteEn = null;
  }

  const nuevos = ganadores.filter((carton) => !estado.ventana.ganadores.some((ganador) => ganador.carton === carton.id));

  if (nuevos.length === 0) {
    return ERRORES.yaReclamado;
  }

  for (const carton of nuevos) {
    estado.ventana.ganadores.push({ jugador: jugador.id, carton: carton.id });
  }

  return null;
}

// Reparte el premio por cartón ganador y cierra la adjudicación
function cerrarVentana(estado, ahora) {
  const { premio, ganadores } = estado.ventana;
  const parte = PUNTOS[premio] / ganadores.length;

  for (const ganador of ganadores) {
    const jugador = buscarJugador(estado, ganador.jugador);

    if (jugador) {
      jugador.puntos += parte;
    }
  }

  estado.adjudicados[premio] = ganadores.map((ganador) => ({ ...ganador, puntos: parte }));
  estado.anuncio = { premio, bola: estado.salidas.length };
  estado.ventana = null;

  if (premio === 'linea') {
    estado.premio = 'bingo';
    programar(estado, ahora);
    return;
  }

  estado.fase = 'fin';
  estado.siguienteEn = null;
}

function iniciar(estado, ahora) {
  if (estado.fase !== 'lobby') {
    return ERRORES.fase;
  }

  if (estado.jugadores.length < MIN_JUGADORES) {
    return ERRORES.pocos;
  }

  const numeros = Array.from({ length: MAX_NUMERO }, (_, i) => i + 1);

  estado.fase = 'jugando';
  estado.numero += 1;
  estado.bombo = barajar(numeros);
  estado.salidas = [];
  estado.premio = 'linea';
  estado.ventana = null;
  estado.adjudicados = { linea: [], bingo: [] };
  estado.anuncio = null;
  estado.pausado = false;
  programar(estado, ahora);

  return null;
}

function sacar(estado, ahora) {
  if (estado.fase !== 'jugando') {
    return ERRORES.fase;
  }

  if (estado.ventana) {
    return ERRORES.comprobando;
  }

  if (estado.bombo.length === 0) {
    return ERRORES.sinBolas;
  }

  estado.salidas.push(estado.bombo.pop());
  programar(estado, ahora);

  return null;
}

function configurar(estado, accion, ahora) {
  if (accion.modo !== undefined) {
    estado.modo = accion.modo === 'auto' ? 'auto' : 'manual';
  }

  if (accion.segundos !== undefined) {
    if (!SEGUNDOS.includes(accion.segundos)) {
      return ERRORES.segundos;
    }

    estado.segundos = accion.segundos;
  }

  if (accion.pausado !== undefined) {
    estado.pausado = Boolean(accion.pausado);
  }

  programar(estado, ahora);

  return null;
}

function nuevaPartida(estado) {
  if (estado.fase !== 'fin') {
    return ERRORES.fase;
  }

  estado.jugadores = estado.jugadores.filter((jugador) => jugador.conectado);

  for (const jugador of estado.jugadores) {
    jugador.cartones = nuevosCartones(jugador.cartones.length);
  }

  estado.fase = 'lobby';
  estado.bombo = [];
  estado.salidas = [];
  estado.premio = 'linea';
  estado.ventana = null;
  estado.adjudicados = { linea: [], bingo: [] };
  estado.anuncio = null;
  estado.siguienteEn = null;

  return null;
}

function accionDeJugador(estado, accion, ahora) {
  const jugador = buscarJugador(estado, accion.id);

  if (!jugador) {
    return ERRORES.fase;
  }

  if (accion.tipo === 'reclamar') {
    return reclamar(estado, jugador, accion.premio, ahora);
  }

  if (accion.tipo === 'color') {
    jugador.color = colorLibre(estado, jugador.id, accion.color);
    return null;
  }

  if (estado.fase !== 'lobby') {
    return ERRORES.fase;
  }

  if (accion.tipo === 'cartones') {
    const cantidad = Number(accion.cantidad);

    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > MAX_CARTONES) {
      return ERRORES.cartones;
    }

    const conservar = jugador.cartones.slice(0, cantidad);

    jugador.cartones = conservar.concat(nuevosCartones(cantidad - conservar.length));
    return null;
  }

  jugador.cartones = nuevosCartones(jugador.cartones.length);

  return null;
}

// Aplica una acción sobre una copia. Devuelve { estado, error }.
export function aplicar(anterior, accion, ahora = Date.now()) {
  const estado = structuredClone(anterior);
  let error = null;

  if (accion.tipo === 'unir') {
    error = unir(estado, accion);
  } else if (accion.tipo === 'salir') {
    const jugador = buscarJugador(estado, accion.id);

    if (jugador && estado.fase === 'lobby') {
      estado.jugadores = estado.jugadores.filter((otro) => otro.id !== accion.id);
    } else if (jugador) {
      jugador.conectado = false;
    }
  } else if (['reclamar', 'color', 'cartones', 'otrosCartones'].includes(accion.tipo)) {
    error = accionDeJugador(estado, accion, ahora);
  } else if (accion.tipo === 'iniciar') {
    error = iniciar(estado, ahora);
  } else if (accion.tipo === 'sacar') {
    error = sacar(estado, ahora);
  } else if (accion.tipo === 'configurar') {
    error = configurar(estado, accion, ahora);
  } else if (accion.tipo === 'cerrarVentana') {
    error = estado.ventana ? null : ERRORES.fase;

    if (!error) {
      cerrarVentana(estado, ahora);
    }
  } else if (accion.tipo === 'nuevaPartida') {
    error = nuevaPartida(estado);
  } else {
    error = ERRORES.desconocido;
  }

  return error ? { estado: anterior, error } : { estado, error: null };
}
