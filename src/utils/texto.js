// Utilidades de texto.

// Deja un texto listo para comparar: sin mayúsculas ni tildes.
//   "Cumpleaños de ÁNA" -> "cumpleanos de ana"
export function normalizar(texto) {
  return texto
    .normalize('NFD') // separa la letra de su tilde: "á" -> "a" + "´"
    .replace(/[\u0300-\u036f]/g, '') // y quita las tildes
    .toLowerCase();
}

// ¿El texto contiene TODAS las palabras buscadas, en cualquier orden?
export function coincide(texto, busqueda) {
  const donde = normalizar(texto);
  return normalizar(busqueda)
    .split(/\s+/)
    .every((palabra) => donde.includes(palabra));
}
