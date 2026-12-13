# Bingo

Bingo clásico de 90 bolas multijugador por salas. Una laptop saca las bolas, una pantalla proyectada las muestra en grande y cada celular lleva de 1 a 4 cartones. Funciona entre navegadores con P2P (WebRTC por PeerJS), sin servidor propio.

## Cómo se juega

1. En la laptop: **Crear sala**. Aparece un QR y una clave de 5 letras. **Proyector** abre otra ventana para la TV: muestra el QR, la clave y quién entra; luego la bola en grande y el tablero del 1 al 90. Tócala una vez para pantalla completa.
2. Cada persona escanea el QR (o escribe la clave), pone su nombre y su color, y elige cuántos cartones lleva. Puede pedir otros antes de empezar.
3. El anfitrión elige **Manual** (botón o barra espaciadora) o **Automático** (3, 5, 8 o 12 s por bola, con pausa) e inicia. Los cartones quedan cerrados.
4. Cada jugador marca los números cantados. Al completar una fila se activa **Línea**; tras la línea, al completar el cartón se activa **Bingo**.
5. Al reclamar se detiene la extracción y se abre una ventana de 5 s para otros ganadores. La sala comprueba contra las bolas cantadas, no contra las marcas.
6. Línea vale 20 puntos y bingo 80, repartidos entre cartones ganadores. Los puntos se acumulan en la sesión.

Reglas completas en [docs/requerimientos.md](docs/requerimientos.md) y en el [manual](docs/manual-bingo-90.md).

## Tecnologías

- HTML, CSS y JavaScript con módulos nativos. Sin compilación.
- [PeerJS](https://peerjs.com/) para la conexión P2P y [qrcode](https://www.npmjs.com/package/qrcode) para el QR, cargados desde jsDelivr con el import map de `index.html`.
- Voz opcional con `speechSynthesis` del navegador.
- Pruebas con el corredor nativo de Node (`node --test`).

## Estructura

```
index.html                 página única
manifest.webmanifest       instalación como app
sw.js                      caché sin conexión
assets/logo/               logos e íconos
src/
  main.js                  une red, reglas y vistas
  carton/carton.js         generar y validar cartones (funciones puras)
  partida/partida.js       reglas de la partida (funciones puras)
  red/red.js               conexión P2P
  comun/                   ayudas de HTML y voz
  inicio/                  portada y perfil
  monitor/                 lobby y panel del anfitrión
  proyector/               bola y tablero para el público
  jugador/                 cartones en el celular
  estilos/                 tokens, base y componentes
docs/                      requerimientos, manual, guía de estilo y auditoría
```

## Licencia

MIT. Ver [LICENSE](LICENSE).
