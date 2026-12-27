// Búsqueda sobre los datos ya leídos. Devuelve una sola lista de resultados:
//   { tipo: 'pendiente', id, titulo, done, date }   (date null = sin fecha)
//   { tipo: 'nota', id, titulo }

import { coincide } from '../utils/texto';

export function buscar(texto, { tasks, notes }) {
  if (!texto.trim()) return [];
  return [
    ...tasks
      .filter((t) => coincide(t.text, texto))
      .map((t) => ({ tipo: 'pendiente', id: t.id, titulo: t.text, done: t.done, date: t.date })),
    ...notes
      .filter((n) => coincide(`${n.title} ${n.body}`, texto))
      .map((n) => ({ tipo: 'nota', id: n.id, titulo: n.title || n.body.trim() })),
  ];
}
