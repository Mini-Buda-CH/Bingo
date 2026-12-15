// Cartón de 90 bolas: 3 filas, 9 columnas, 15 números. Funciones puras.

export const FILAS = 3;

export const COLUMNAS = 9;

export const POR_FILA = 5;

export const TOTAL = 15;

export const MAX_NUMERO = 90;

// Rango de cada columna: la primera tiene 9 valores y la última 11
export const RANGOS = [
  [1, 9],
  [10, 19],
  [20, 29],
  [30, 39],
  [40, 49],
  [50, 59],
  [60, 69],
  [70, 79],
  [80, 90],
];

function sortear(lista, cantidad, azar) {
  const copia = [...lista];

  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));

    [copia[i], copia[j]] = [copia[j], copia[i]];
  }

  return copia.slice(0, cantidad);
}

// Cuántos números lleva cada columna: de 1 a 3, suman 15
function repartirColumnas(azar) {
  const cuantos = Array(COLUMNAS).fill(1);
  let faltan = TOTAL - COLUMNAS;

  while (faltan > 0) {
    const columna = Math.floor(azar() * COLUMNAS);

    if (cuantos[columna] < FILAS) {
      cuantos[columna]++;
      faltan--;
    }
  }

  return cuantos;
}

// Qué filas ocupa cada columna, con 5 números por fila
function repartirFilas(cuantos, azar) {
  while (true) {
    const ocupadas = cuantos.map((cantidad) => sortear([0, 1, 2], cantidad, azar).sort());
    const porFila = [0, 1, 2].map((fila) => ocupadas.filter((filas) => filas.includes(fila)).length);

    if (porFila.every((cantidad) => cantidad === POR_FILA)) {
      return ocupadas;
    }
  }
}

export function generarCarton(azar = Math.random) {
  const filas = Array.from({ length: FILAS }, () => Array(COLUMNAS).fill(null));
  const cuantos = repartirColumnas(azar);
  const ocupadas = repartirFilas(cuantos, azar);

  for (let columna = 0; columna < COLUMNAS; columna++) {
    const [minimo, maximo] = RANGOS[columna];
    const posibles = Array.from({ length: maximo - minimo + 1 }, (_, i) => minimo + i);
    const valores = sortear(posibles, cuantos[columna], azar).sort((a, b) => a - b);

    ocupadas[columna].forEach((fila, i) => {
      filas[fila][columna] = valores[i];
    });
  }

  const id = Math.floor(azar() * 0xfffff).toString(16).toUpperCase().padStart(5, '0');

  return { id: `C-${id}`, filas };
}

export function numerosDe(carton) {
  return carton.filas.flat().filter((numero) => numero !== null);
}

// Textos de por qué un cartón no es válido
export const INVALIDO = {
  forma: 'El cartón no tiene 3 filas de 9 casillas',
  rango: 'Hay un número fuera del 1 al 90 o de su columna',
  repetido: 'Hay un número repetido',
  fila: 'Cada fila lleva 5 números',
  columna: 'Cada columna lleva de 1 a 3 números',
  orden: 'Los números de cada columna van de menor a mayor',
};

export function validarCarton(filas) {
  const forma = Array.isArray(filas) && filas.length === FILAS && filas.every((fila) => Array.isArray(fila) && fila.length === COLUMNAS);

  if (!forma) {
    return INVALIDO.forma;
  }

  const numeros = filas.flat().filter((numero) => numero !== null);

  for (let columna = 0; columna < COLUMNAS; columna++) {
    const [minimo, maximo] = RANGOS[columna];
    const valores = filas.map((fila) => fila[columna]).filter((numero) => numero !== null);

    if (valores.some((numero) => !Number.isInteger(numero) || numero < minimo || numero > maximo)) {
      return INVALIDO.rango;
    }

    if (valores.length < 1 || valores.length > FILAS) {
      return INVALIDO.columna;
    }

    if (valores.some((numero, i) => i > 0 && numero <= valores[i - 1])) {
      return new Set(valores).size < valores.length ? INVALIDO.repetido : INVALIDO.orden;
    }
  }

  if (new Set(numeros).size !== numeros.length) {
    return INVALIDO.repetido;
  }

  if (filas.some((fila) => fila.filter((numero) => numero !== null).length !== POR_FILA)) {
    return INVALIDO.fila;
  }

  return null;
}

// Números que faltan para línea (la fila más cercana) y para bingo
export function faltan(carton, salidas) {
  const salio = new Set(salidas);
  const porFila = carton.filas.map((fila) => fila.filter((numero) => numero !== null && !salio.has(numero)).length);

  return {
    linea: Math.min(...porFila),
    bingo: porFila.reduce((suma, cantidad) => suma + cantidad, 0),
  };
}

export function tieneLinea(carton, salidas) {
  return faltan(carton, salidas).linea === 0;
}

export function tieneBingo(carton, salidas) {
  return faltan(carton, salidas).bingo === 0;
}
