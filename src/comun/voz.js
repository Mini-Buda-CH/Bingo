// Lee el número con la voz del navegador, si existe

export function hayVoz() {
  return 'speechSynthesis' in window;
}

export function cantar(numero) {
  if (!hayVoz()) {
    return;
  }

  const frase = new SpeechSynthesisUtterance(String(numero));

  frase.lang = 'es-MX';
  frase.rate = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(frase);
}
