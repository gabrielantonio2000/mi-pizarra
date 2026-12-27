import assert from 'node:assert/strict';
import { test } from 'node:test';

import { abrirApp, telefonoNuevo } from './preparar.mjs';

const { addDays, todayKey } = await import('../src/utils/dates.js');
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

test('traspaso: los pendientes de la 1.1 llegan iguales y en orden', async () => {
  const { antiguo } = telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  for (const dia of [ayer, hoy, manana]) {
    assert.deepEqual(await app.getTasks(dia), ANTIGUOS[dia]);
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
  assert.deepEqual(await app.getTasks(hoy), ANTIGUOS[hoy]);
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
  await app.updateTask(hoy, 'h1', { text: ' Otro ', reminderTime: '19:30' });
  assert.deepEqual(await app.findTask(hoy, 'h1'), {
    id: 'h1', text: 'Otro', done: false, reminderTime: '19:30',
  });
  await app.updateTask(hoy, 'h1', { text: '  ', reminderTime: null });
  assert.deepEqual(await app.findTask(hoy, 'h1'), { id: 'h1', text: 'Otro', done: false });
});

test('mover: queda al final del otro día y conserva su recordatorio', async () => {
  telefonoNuevo(ANTIGUOS);
  const app = await abrirApp();
  await app.moveTask(hoy, 'h1', manana);
  assert.deepEqual(textos(await app.getTasks(hoy)), ['Segundo']);
  assert.deepEqual(await app.getTasks(manana), [ANTIGUOS[manana][0], ANTIGUOS[hoy][0]]);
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
  assert.deepEqual(await app.getTasks(ayer), ANTIGUOS[ayer]);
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
