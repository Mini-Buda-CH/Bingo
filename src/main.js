// Punto de entrada: une la red, las reglas y las vistas

import QRCode from 'qrcode';

import { aplicar, crearPartida, COLORES } from './partida/partida.js';
import { abrirSala, unirse, nuevoCodigo, codigoValido } from './red/red.js';
import { cantar, hayVoz } from './comun/voz.js';
import { montarInicio } from './inicio/inicio.js';
import { montarMonitor } from './monitor/monitor.js';
import { montarProyector } from './proyector/proyector.js';
import { montarJugador } from './jugador/jugador.js';

const DOCE_HORAS = 12 * 3600 * 1000;

const ACCIONES_JUGADOR = ['reclamar', 'cartones', 'otrosCartones', 'color'];

// Textos que ve el usuario
const TEXTOS = {
  claveMala: 'La clave tiene 5 letras, como aparece en la pantalla',
  sinSala: 'No encuentro esa sala. Revisa la clave',
  conectando: 'Conectando con la sala',
  salirMonitor: 'Si sales se cierra la sala para todos. ¿Salir?',
  noSalio: (numero) => `El ${numero} todavía no sale`,
};

const raiz = document.getElementById('app');

const avisos = document.getElementById('avisos');

// Almacenamiento: si el navegador lo bloquea, el juego sigue sin guardar
function leer(clave, almacen = localStorage) {
  try {
    return JSON.parse(almacen.getItem(clave));
  } catch {
    return null;
  }
}

function guardar(clave, valor, almacen = localStorage) {
  try {
    almacen.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento disponible
  }
}

function borrar(clave, almacen = localStorage) {
  try {
    almacen.removeItem(clave);
  } catch {
    // Sin almacenamiento disponible
  }
}

const yo = leer('bingo.yo') ?? {
  id: crypto.randomUUID(),
  nombre: '',
  color: COLORES[Math.floor(Math.random() * COLORES.length)],
};

const app = {
  pantalla: 'portada',
  rol: 'jugador',
  codigo: '',
  estado: null,
  red: null,
  conexiones: new Map(),
  qr: '',
  desfase: 0,
  temporizador: null,
  voz: leer('bingo.voz') ?? false,
  marcas: {},
};

function ahora() {
  return Date.now() + app.desfase;
}

function avisar(texto) {
  avisos.textContent = texto;
  clearTimeout(avisar.espera);

  avisar.espera = setTimeout(() => {
    avisos.textContent = '';
  }, 3200);
}

function urlUnirse(codigo) {
  return `${location.origin}${location.pathname}?sala=${codigo}`;
}

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

// Marcas del jugador: se guardan por sala y por partida

function cargarMarcas() {
  const guardadas = leer('bingo.marcas');
  const vigentes = guardadas?.codigo === app.codigo && guardadas?.numero === app.estado?.numero;

  app.marcas = vigentes ? guardadas.marcas : {};
}

function guardarMarcas() {
  guardar('bingo.marcas', {
    codigo: app.codigo,
    numero: app.estado.numero,
    marcas: app.marcas,
  });
}

function marcar(numero) {
  const estado = app.estado;

  if (!estado.salidas.includes(numero)) {
    avisar(TEXTOS.noSalio(numero));
    return;
  }

  const jugador = estado.jugadores.find((otro) => otro.id === yo.id);

  for (const carton of jugador?.cartones ?? []) {
    if (!carton.filas.flat().includes(numero)) {
      continue;
    }

    const lista = app.marcas[carton.id] ?? [];

    app.marcas[carton.id] = lista.includes(numero) ? lista.filter((otro) => otro !== numero) : [...lista, numero];
  }

  guardarMarcas();
  pintarTodo();
}

// Monitor: es el anfitrión y el único que aplica las reglas

function programar() {
  clearTimeout(app.temporizador);

  const estado = app.estado;

  if (estado.ventana) {
    const espera = Math.max(0, estado.ventana.cierraEn - Date.now());

    app.temporizador = setTimeout(() => despachar({ tipo: 'cerrarVentana' }), espera);
    return;
  }

  if (estado.siguienteEn) {
    const espera = Math.max(0, estado.siguienteEn - Date.now());

    app.temporizador = setTimeout(() => despachar({ tipo: 'sacar' }), espera);
  }
}

function despachar(accion) {
  const antes = app.estado.salidas.length;
  const { estado, error } = aplicar(app.estado, accion, Date.now());

  if (error) {
    return error;
  }

  app.estado = estado;

  guardar('bingo.monitor', {
    codigo: app.codigo,
    estado,
    guardadoEn: Date.now(),
  });

  app.red?.difundir({ t: 'estado', estado, ahora: Date.now() });

  if (app.voz && estado.salidas.length > antes) {
    cantar(estado.salidas.at(-1));
  }

  programar();
  pintarTodo();

  return null;
}

function alMensajeMonitor(clave, mensaje) {
  if (!mensaje || typeof mensaje !== 'object') {
    return;
  }

  if (mensaje.t === 'hola') {
    const id = String(mensaje.id ?? '').slice(0, 64);

    if (!id) {
      return;
    }

    app.conexiones.set(clave, { id });

    const error = despachar({ tipo: 'unir', id, nombre: mensaje.nombre, color: mensaje.color });

    if (error) {
      app.red.enviar(clave, { t: 'error', texto: error, fatal: true });
      return;
    }

    app.red.enviar(clave, { t: 'estado', estado: app.estado, ahora: Date.now() });
    return;
  }

  const conexion = app.conexiones.get(clave);
  const accion = mensaje.accion;

  if (mensaje.t !== 'accion' || !conexion || !accion || !ACCIONES_JUGADOR.includes(accion.tipo)) {
    return;
  }

  // El id siempre sale de la conexión, nunca del mensaje
  const error = despachar({
    tipo: accion.tipo,
    premio: accion.premio,
    cantidad: accion.cantidad,
    color: accion.color,
    id: conexion.id,
  });

  if (error) {
    app.red.enviar(clave, { t: 'error', texto: error });
  }
}

function alCerrarMonitor(clave) {
  const conexion = app.conexiones.get(clave);

  app.conexiones.delete(clave);

  const sigue = [...app.conexiones.values()].some((otra) => otra.id === conexion?.id);

  if (conexion && !sigue) {
    despachar({ tipo: 'salir', id: conexion.id });
  }
}

function generarQr(codigo) {
  const colores = {
    dark: token('--color-fondo'),
    light: token('--color-texto'),
  };

  QRCode.toString(urlUnirse(codigo), { type: 'svg', margin: 1, color: colores }).then((svg) => {
    app.qr = svg;
    pintarTodo();
  });
}

// Proyector: otra ventana del mismo navegador que solo lee lo que guarda el monitor
function abrirProyector(codigo) {
  app.rol = 'proyector';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.estado = leer('bingo.monitor')?.estado ?? null;

  generarQr(codigo);

  window.addEventListener('storage', (evento) => {
    if (evento.key !== 'bingo.monitor') {
      return;
    }

    app.estado = leer('bingo.monitor')?.estado ?? null;
    pintarTodo();
  });

  const velo = document.createElement('button');

  velo.className = 'velo';
  velo.textContent = 'Toca para pantalla completa';

  velo.addEventListener('click', () => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    velo.remove();
  });

  document.body.append(velo);
  pintarTodo();
}

function crearSala(codigo, estadoGuardado) {
  app.rol = 'monitor';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.estado = estadoGuardado ?? crearPartida(codigo);

  // Tras recargar nadie está conectado hasta que vuelva a saludar
  for (const jugador of app.estado.jugadores) {
    jugador.conectado = false;
  }

  history.replaceState(null, '', `?monitor=${codigo}`);

  // El proyector lee esta copia
  guardar('bingo.monitor', {
    codigo,
    estado: app.estado,
    guardadoEn: Date.now(),
  });

  generarQr(codigo);

  app.red = abrirSala(codigo, {
    alAbrir: () => pintarTodo(),
    alError: avisar,
    alMensaje: alMensajeMonitor,
    alCerrar: alCerrarMonitor,
  });

  programar();
  pintarTodo();
}

// Jugador

function entrar(codigo) {
  app.rol = 'jugador';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.estado = null;

  guardar('bingo.sala', { codigo }, sessionStorage);
  history.replaceState(null, '', `?sala=${codigo}`);

  app.red = unirse(codigo, {
    alAbrir: () => {
      app.red.enviar({ t: 'hola', ...yo });
    },

    alEstado: (estadoRed) => {
      if (estadoRed === 'sin-sala') {
        avisar(TEXTOS.sinSala);
      }
    },

    alMensaje: (mensaje) => {
      if (mensaje?.t === 'estado') {
        app.desfase = mensaje.ahora - Date.now();
        app.estado = mensaje.estado;
        cargarMarcas();
        pintarTodo();
        return;
      }

      if (mensaje?.t === 'error' && mensaje.fatal) {
        salir();
        app.codigo = codigo;
        app.pantalla = 'perfil';
        pintarTodo();
        avisar(mensaje.texto);
        return;
      }

      if (mensaje?.t === 'error') {
        avisar(mensaje.texto);
      }
    },
  });

  pintarTodo();
}

// El monitor aplica la acción; el jugador la envía
function actuar(accion) {
  if (app.rol !== 'monitor') {
    app.red?.enviar({ t: 'accion', accion });
    return;
  }

  const error = despachar(accion);

  if (error) {
    avisar(error);
  }
}

function salir() {
  app.red?.cerrar();
  clearTimeout(app.temporizador);

  if (app.rol === 'monitor') {
    borrar('bingo.monitor');
  }

  borrar('bingo.sala', sessionStorage);
  history.replaceState(null, '', location.pathname);

  app.red = null;
  app.estado = null;
  app.conexiones.clear();
  app.qr = '';
  app.pantalla = 'portada';
  app.rol = 'jugador';
  pintarTodo();
}

function pintarTodo() {
  if (app.pantalla !== 'sala') {
    montarInicio(raiz, {
      pantalla: app.pantalla,
      codigo: app.codigo,
      yo,
    });
    return;
  }

  if (!app.estado) {
    raiz.dataset.vista = 'espera';
    raiz.innerHTML = `<main class="inicio"><p class="cuerpo">${TEXTOS.conectando}.</p></main>`;
    return;
  }

  const ctx = {
    estado: app.estado,
    yo,
    qr: app.qr,
    urlUnirse: urlUnirse(app.codigo),
    ahora: ahora(),
    voz: app.voz,
    marcas: app.marcas,
    soloVer: app.rol === 'proyector',
  };

  if (app.rol === 'jugador') {
    montarJugador(raiz, ctx);
  } else if (app.rol === 'proyector') {
    montarProyector(raiz, ctx);
  } else {
    montarMonitor(raiz, ctx);
  }
}

// Eventos

function alClic(evento) {
  const boton = evento.target.closest('[data-accion]');

  if (!boton || boton.disabled) {
    return;
  }

  const { accion, valor } = boton.dataset;

  if (accion === 'crear') {
    crearSala(nuevoCodigo());
  } else if (accion === 'volver') {
    app.pantalla = 'portada';
    history.replaceState(null, '', location.pathname);
    pintarTodo();
  } else if (accion === 'color') {
    yo.color = valor;
    guardar('bingo.yo', yo);

    if (app.pantalla === 'sala') {
      actuar({ tipo: 'color', color: valor });
    }

    pintarTodo();
  } else if (accion === 'salir') {
    if (app.rol !== 'monitor' || confirm(TEXTOS.salirMonitor)) {
      salir();
    }
  } else if (accion === 'abrirProyector') {
    window.open(`?proyector=${app.codigo}`, 'proyector');
  } else if (accion === 'voz') {
    app.voz = hayVoz() && !app.voz;
    guardar('bingo.voz', app.voz);
    pintarTodo();
  } else if (accion === 'modo') {
    actuar({ tipo: 'configurar', modo: valor });
  } else if (accion === 'segundos') {
    actuar({ tipo: 'configurar', segundos: Number(valor) });
  } else if (accion === 'pausa') {
    actuar({ tipo: 'configurar', pausado: !app.estado.pausado });
  } else if (accion === 'cartones') {
    actuar({ tipo: 'cartones', cantidad: Number(valor) });
  } else if (accion === 'marcar') {
    marcar(Number(valor));
  } else if (accion === 'reclamar') {
    actuar({ tipo: 'reclamar', premio: app.estado.premio });
  } else {
    actuar({ tipo: accion });
  }
}

function alEnviar(evento) {
  const formulario = evento.target.closest('[data-formulario]');

  if (!formulario) {
    return;
  }

  evento.preventDefault();

  if (formulario.dataset.formulario === 'unirse') {
    const codigo = formulario.codigo.value.trim().toUpperCase();

    if (!codigoValido(codigo)) {
      avisar(TEXTOS.claveMala);
      return;
    }

    app.codigo = codigo;
    app.pantalla = 'perfil';
    history.replaceState(null, '', `?sala=${codigo}`);
    pintarTodo();
    return;
  }

  yo.nombre = formulario.nombre.value.trim();
  guardar('bingo.yo', yo);
  entrar(app.codigo);
}

// Barra espaciadora: el monitor saca bola en modo manual
function alTeclear(evento) {
  const libre = evento.target === document.body;
  const manual = app.rol === 'monitor' && app.estado?.fase === 'jugando' && app.estado.modo === 'manual';

  if (evento.code === 'Space' && libre && manual) {
    evento.preventDefault();
    actuar({ tipo: 'sacar' });
  }
}

raiz.addEventListener('click', alClic);
raiz.addEventListener('submit', alEnviar);
document.addEventListener('keydown', alTeclear);

// Arranque: reanuda el monitor o la sala si se recargó la página

function arrancar() {
  const parametros = new URLSearchParams(location.search);
  const monitor = parametros.get('monitor');
  const proyector = parametros.get('proyector');
  const sala = (parametros.get('sala') ?? '').toUpperCase();
  const guardado = leer('bingo.monitor');
  const sesion = leer('bingo.sala', sessionStorage);

  if (codigoValido(proyector ?? '')) {
    abrirProyector(proyector);
    return;
  }

  if (monitor && guardado?.codigo === monitor && Date.now() - guardado.guardadoEn < DOCE_HORAS) {
    crearSala(monitor, guardado.estado);
    return;
  }

  if (codigoValido(sala) && sesion?.codigo === sala) {
    entrar(sala);
    return;
  }

  if (codigoValido(sala)) {
    app.codigo = sala;
    app.pantalla = 'perfil';
  }

  pintarTodo();
}

arrancar();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
