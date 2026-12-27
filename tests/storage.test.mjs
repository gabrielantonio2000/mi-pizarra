import assert from 'node:assert/strict';
import { test } from 'node:test';

import { abrirApp, abrirTodo, telefonoNuevo } from './preparar.mjs';

const { addDays, todayKey } = await import('../src/utils/dates.js');
const { buscar } = await import('../src/storage/search.js');
const hoy = todayKey();
const ayer = addDays(hoy, -1);
const manana = addDays(hoy, 1);
const textos = (lista) => lista.map((t) => t.text);

const ANTIGUOS = {
  [ayer]: [{ id: 'a1', text: 'Comprar pan', done: true }],
  [hoy]: [
    { id: 'h1', text: "Texto con 'comillas' y ñ 🐶", done: false, reminderTime: '18:00' },
    { id: 'h2', text: 'Segundo', done: true },
  ],
  [manana]: [{ id: 'm1', text: 'Mañana', done: false }],
};

// Cómo quedan los pendientes antiguos en la app nueva: una hora -> lista de horas
const nuevos = (dia) =>
  ANTIGUOS[dia].map(({ reminderTime, ...t }) => (reminderTime ? { ...t, reminderTimes: [reminderTime] } : t));

test('traspaso: los pendientes de la 1.1 llegan iguales y en orden', async () => {
  const { antiguo } = telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  for (const dia of [ayer, hoy, manana]) {
    assert.deepEqual(await app.getTasks(dia), nuevos(dia));
  }
  assert.ok(antiguo.has('mi-pizarra:tasks'), 'los datos viejos se conservan');
});

test('traspaso: al reabrir no se duplica ni revive lo borrado', async () => {
  telefonoNuevo(ANTIGUOS);
  await (await abrirApp()).deleteTask(hoy, 'h2');
  assert.deepEqual(textos(await (await abrirApp()).getTasks(hoy)), [ANTIGUOS[hoy][0].text]);
});

test('traspaso: si falla a la mitad no queda nada a medias y se reintenta', async () => {
  const telefono = telefonoNuevo({ [hoy]: [ANTIGUOS[hoy][0], { id: 'x', done: false }] });
  const app = await abrirApp();
  await assert.rejects(app.getTasks(hoy)); // falta el texto
  assert.equal(telefono.real.prepare('SELECT COUNT(*) AS n FROM sqlite_master').get().n, 0);
  telefono.antiguo.set('mi-pizarra:tasks', JSON.stringify(ANTIGUOS));
  assert.deepEqual(await app.getTasks(hoy), nuevos(hoy));
});

test('traspaso: ids repetidos, datos ilegibles e instalación nueva', async () => {
  telefonoNuevo({ [hoy]: [{ id: 'r', text: 'A' }], [manana]: [{ id: 'r', text: 'B' }] });
  let app = await abrirApp();
  assert.deepEqual(textos(await app.getTasks(hoy)), ['A']);
  assert.deepEqual(textos(await app.getTasks(manana)), ['B']);

  telefonoNuevo('{esto no es JSON');
  app = await abrirApp();
  assert.deepEqual(await app.getTasks(hoy), []);

  telefonoNuevo();
  app = await abrirApp();
  assert.deepEqual(textos(await app.addTask(hoy, '  Nuevo  ')), ['Nuevo']);
  assert.deepEqual(textos(await app.addTask(hoy, '   ')), ['Nuevo']);
});

test('editar: texto y recordatorio', async () => {
  telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  await app.updateTask(hoy, 'h1', { text: ' Otro ', reminderTimes: ['19:30', '08:00', '19:30'] });
  assert.deepEqual(await app.findTask(hoy, 'h1'), {
    id: 'h1', text: 'Otro', done: false, reminderTimes: ['08:00', '19:30'],
  });
  await app.updateTask(hoy, 'h1', { text: '  ', reminderTimes: [] });
  assert.deepEqual(await app.findTask(hoy, 'h1'), { id: 'h1', text: 'Otro', done: false });
});

test('mover: queda al final del otro día y conserva su recordatorio', async () => {
  telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  await app.moveTask(hoy, 'h1', manana);
  assert.deepEqual(textos(await app.getTasks(hoy)), ['Segundo']);
  assert.deepEqual(await app.getTasks(manana), [nuevos(manana)[0], nuevos(hoy)[0]]);
});

test('borrar un pendiente borra también sus avisos', async () => {
  const { real } = telefonoNuevo(ANTIGUOS);
  await (await abrirApp()).deleteTask(hoy, 'h1');
  assert.equal(real.prepare('SELECT COUNT(*) AS n FROM reminders').get().n, 0);
});

test('los días pasados no se pueden cambiar', async () => {
  telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  await assert.rejects(app.addTask(ayer, 'x'));
  await assert.rejects(app.toggleTask(ayer, 'a1'));
  await assert.rejects(app.deleteTask(ayer, 'a1'));
  await assert.rejects(app.moveTask(hoy, 'h1', ayer));
  assert.deepEqual(await app.getTasks(ayer), nuevos(ayer));
});

test('muchos cambios a la vez (app + widget) no se pierden', async () => {
  telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  const nombres = Array.from({ length: 20 }, (_, i) => `T${i}`);
  await Promise.all([...nombres.map((t) => app.addTask(hoy, t)), app.toggleTask(hoy, 'h1')]);
  const lista = await app.getTasks(hoy);
  assert.deepEqual(textos(lista).slice(2), nombres);
  assert.equal(lista[0].done, true);
});

test('sin fecha: agregar, poner fecha y quitarla', async () => {
  telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  const [{ id }] = await app.addTask(null, 'Leer un libro');
  assert.deepEqual(textos(await app.getTasks(hoy)), textos(ANTIGUOS[hoy]));
  assert.equal((await app.toggleTask(null, id))[0].done, true);

  await app.moveTask(null, id, hoy);
  assert.deepEqual(await app.getTasks(null), []);
  await app.updateTask(hoy, id, { reminderTimes: ['20:00'] });
  await app.moveTask(hoy, id, null);
  // sin día no puede haber recordatorio
  assert.deepEqual(await app.getTasks(null), [{ id, text: 'Leer un libro', done: true }]);
  assert.deepEqual(await app.deleteTask(null, id), []);
});

test('libreta: crear, editar, ordenar y borrar', async () => {
  telefonoNuevo();
  const { notes } = await abrirTodo();
  await notes.saveNote({ id: 'n1', title: ' Súper ', body: 'pan\nleche' });
  await notes.saveNote({ id: 'n2', title: '', body: 'Idea' });
  await new Promise((listo) => setTimeout(listo, 5));
  await notes.saveNote({ id: 'n1', title: 'Súper', body: 'pan' });
  const lista = await notes.getNotes();
  assert.deepEqual(lista.map((n) => n.id), ['n1', 'n2']);
  assert.equal((await notes.getNote('n1')).body, 'pan');
  await notes.deleteNote('n1');
  assert.equal(await notes.getNote('n1'), null);
});

test('actualizar desde la base versión 1 conserva los pendientes y agrega la libreta', async () => {
  const { real } = telefonoNuevo(ANTIGUOS);
  await (await abrirApp()).getTasks(hoy);
  real.exec(
    'DROP TABLE notes; DROP TABLE snoozes; DROP TABLE people_reminders; DROP TABLE people; PRAGMA user_version = 1'
  );
  const { tasks, notes } = await abrirTodo();
  assert.deepEqual(await tasks.getTasks(hoy), nuevos(hoy));
  assert.deepEqual(await notes.getNotes(), []);
});

test('buscar: sin importar tildes, mayúsculas ni orden', async () => {
  telefonoNuevo({ [hoy]: [{ id: 'p', text: 'Darle de comer al PERRO', done: false }] });
  const { tasks, notes } = await abrirTodo();
  await tasks.addTask(null, 'Baño del perro');
  await notes.saveNote({ id: 'n', title: 'Ideas', body: 'cumpleaños de Ángel' });
  const datos = { tasks: await tasks.getAllTasks(), notes: await notes.getNotes() };
  const ver = (texto) => buscar(texto, datos).map((r) => r.titulo);
  assert.deepEqual(ver('perro'), ['Baño del perro', 'Darle de comer al PERRO']);
  assert.deepEqual(ver('perro comer '), ['Darle de comer al PERRO']);
  assert.deepEqual(ver('BANO'), ['Baño del perro']);
  assert.deepEqual(ver('angel'), ['Ideas']);
  assert.deepEqual(ver('   '), []);
  assert.deepEqual(ver('gato'), []);
});

test('cada cambio guardado avisa una vez; uno fallido no avisa', async () => {
  telefonoNuevo(ANTIGUOS);
  const { tasks, db } = await abrirTodo();
  let avisos = 0;
  const parar = db.alCambiar(() => avisos++);
  await tasks.toggleTask(hoy, 'h1');
  await assert.rejects(db.escribir(async () => { throw new Error('x'); }));
  assert.equal(avisos, 1);
  parar();
  await tasks.toggleTask(hoy, 'h1');
  assert.equal(avisos, 1);
});

test('todos los pendientes incluyen su día y su recordatorio', async () => {
  telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  const todos = await app.getAllTasks();
  assert.deepEqual(todos.map((t) => t.date), [manana, hoy, hoy, ayer]);
  assert.deepEqual(todos[1].reminderTimes, ['18:00']);
});
