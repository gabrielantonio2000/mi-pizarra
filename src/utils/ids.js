// Crea un id corto y único, por ejemplo "lq2k3x9a"
export function nuevoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
