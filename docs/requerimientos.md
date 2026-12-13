# Requerimientos

Basado en [manual-bingo-90.md](manual-bingo-90.md). Solo bingo de 90 bolas con premio de línea y de bingo.

## Roles

| Rol | Dispositivo | Qué hace |
|-----|-------------|----------|
| Monitor | Laptop del anfitrión | Crea la sala, saca las bolas (manual o automático), ve a cada jugador, las reclamaciones y el registro completo. Es el anfitrión: aplica todas las reglas. |
| Proyector | Ventana que abre el monitor, en la TV o proyector | Para el público: QR, clave y jugadores mientras inicia; después la bola actual en grande y el tablero del 1 al 90. Anuncia línea y bingo. Sin botones. |
| Jugador | Celular | Lleva de 1 a 4 cartones, marca los números cantados y reclama Línea o Bingo. |

## Reglas

1. De 1 a 20 jugadores. Se entra con el QR o con la clave de 5 letras.
2. Cada cartón tiene 3 filas y 9 columnas, 15 números distintos, 5 por fila y de 1 a 3 por columna. Columnas: 1-9, 10-19, 20-29, 30-39, 40-49, 50-59, 60-69, 70-79, 80-90.
3. En el lobby cada jugador elige de 1 a 4 cartones y puede pedir otros. Al iniciar se cierran: nadie entra ni cambia cartones.
4. Las bolas salen sin reposición. Manual: el monitor pulsa Sacar bola o la barra espaciadora. Automático: 3, 5, 8 o 12 s por bola, con pausa.
5. El jugador marca a mano y solo puede marcar números que ya salieron. Las marcas son una ayuda; la sala comprueba siempre contra el registro.
6. Línea: los 5 números de una fila del mismo cartón. Bingo: los 15 números del cartón. No valen columnas, diagonales ni números de varios cartones.
7. Al reclamar se detiene la extracción. Si es válida se abre una ventana de 5 s para otras reclamaciones válidas; al cerrarse el premio se reparte por cartón ganador.
8. Una reclamación falsa solo avisa al jugador; la partida sigue sin castigo.
9. Tras la línea se sigue con las mismas bolas hasta el bingo. No hay segunda línea. Quien ganó línea puede ganar bingo.
10. Puntos: línea 20 y bingo 80, repartidos entre cartones ganadores. Un cartón cuenta una vez por premio. Se acumulan en la sesión.
11. Al cerrar el bingo termina la partida. Otra partida limpia marcas, devuelve las 90 bolas y deja elegir cartones de nuevo.
12. Voz opcional en el monitor: lee cada número con la voz del navegador.
13. Si alguien recarga, vuelve con sus cartones y marcas. Si el monitor recarga, la sala se reanuda con la misma clave.

## Fuera de alcance

- Bingo de 75 bolas, figuras, doble línea, acumulados y dinero.
- Cuentas de usuario o salas en servidor.
