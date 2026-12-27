// Búsqueda sobre los datos ya leídos. Devuelve una sola lista de resultados:
//   { tipo: 'pendiente', id, titulo, done, date }   (date null = sin fecha)
//   { tipo: 'nota', id, titulo }
//   { tipo: 'persona', id, titulo, lugar }

import { textoFecha } from '../utils/cumple';
import { coincide } from '../utils/texto';

export function buscar(texto, { tasks, notes, people = [] }) {
  if (!texto.trim()) return [];
  return [
    ...tasks
      .filter((t) => coincide(t.text, texto))
      .map((t) => ({ tipo: 'pendiente', id: t.id, titulo: t.text, done: t.done, date: t.date })),
    ...notes
      .filter((n) => coincide(`${n.title} ${n.body}`, texto))
      .map((n) => ({ tipo: 'nota', id: n.id, titulo: n.title || n.body.trim() })),
    ...people
      .filter((p) => coincide(`${p.name} ${p.role} ${p.notes} ${textoFecha(p)}`, texto))
      .map((p) => ({
        tipo: 'persona',
        id: p.id,
        titulo: p.name,
        lugar: ['Cumpleaños', p.role, textoFecha(p)].filter(Boolean).join(' · '),
      })),
  ];
}
