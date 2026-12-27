// Avisos, cumpleaños, calendario y copia de seguridad.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { abrirTodo, telefonoNuevo } from './preparar.mjs';

const { addDays, todayKey } = await import('../src/utils/dates.js');
const { calcularAvisos, momento } = await import('../src/notifications/plan.js');
const cumple = await import('../src/utils/cumple.js');
const { semanasDelMes, sumarMeses, tituloMes } = await import('../src/utils/calendario.js');
const { buscar } = await import('../src/storage/search.js');
const hoy = todayKey();
const ana = {
  id: 'ana', name: 'Ana', role: 'novia', day: 14, month: 3, year: 2001, notes: 'Flores',
  notifyTime: '09:00', daysBefore: [0, 10],
};

test('varios avisos: 4:30 y 4:40 suenan los dos; lo ya pasado no', () => {
  const tasks = [{ id: 'p', text: 'Perro', date: '2026-12-10', reminderTimes: ['16:30', '16:40'] }];
  const plan = (hora) => calcularAvisos({ tasks, people: [], desde: momento('2026-12-10', hora) });
  assert.deepEqual(plan('16:00').map((a) => a.cuando), [momento('2026-12-10', '16:30'), momento('2026-12-10', '16:40')]);
  assert.equal(plan('16:30').length, 1);
  assert.equal(plan('16:40').length, 0);
});

test('posponer, hecho y pendientes que ya no deben sonar', async () => {
  telefonoNuevo();
  const { tasks } = await abrirTodo();
  const [{ id }] = await tasks.addTask(hoy, 'Perro');
  await tasks.addTask(null, 'Sin fecha');
  const despues = Date.now() + 600000;
  await tasks.snoozeTask(id, despues);
  await tasks.snoozeTask(id, despues); // tocar dos veces no duplica
  await tasks.snoozeTask('no-existe', despues);
  const lista = await tasks.getTasksPorAvisar(hoy, Date.now());
  assert.deepEqual(lista.map((t) => [t.id, t.snoozeAt]), [[id, despues]]);
  assert.deepEqual(calcularAvisos({ tasks: lista, people: [], desde: Date.now() }).map((a) => a.cuando), [despues]);
  // pospuesto después de medianoche: el día ya pasó, pero igual debe sonar
  assert.equal((await tasks.getTasksPorAvisar(addDays(hoy, 1), Date.now())).length, 1);

  await tasks.completeTask(id);
  await tasks.completeTask(id);
  assert.equal((await tasks.getTasks(hoy))[0].done, true);
  assert.deepEqual(await tasks.getTasksPorAvisar(hoy, 0), []);
});

test('quitar los avisos o mover el pendiente cancela lo pospuesto', async () => {
  telefonoNuevo();
  const { tasks } = await abrirTodo();
  const [{ id }] = await tasks.addTask(hoy, 'Perro');
  const pospuesto = async () => (await tasks.getTasksPorAvisar(hoy, 0))[0].snoozeAt;
  await tasks.snoozeTask(id, 5);
  await tasks.updateTask(hoy, id, { text: 'Perro', reminderTimes: [] });
  assert.equal(await pospuesto(), null);
  await tasks.snoozeTask(id, 5);
  await tasks.moveTask(hoy, id, addDays(hoy, 1));
  assert.equal(await pospuesto(), null);
});

test('cumpleaños: próxima fecha, edad y 29 de febrero', () => {
  assert.equal(cumple.proximoCumple(ana, '2026-03-14'), '2026-03-14');
  assert.equal(cumple.proximoCumple(ana, '2026-03-15'), '2027-03-14');
  assert.equal(cumple.edadEn(ana, '2027-03-14'), 26);
  assert.equal(cumple.textoFalta(ana, '2026-03-04'), 'Faltan 10 días');
  assert.equal(cumple.proximoCumple({ day: 29, month: 2 }, '2027-01-01'), '2027-02-28');
  assert.equal(cumple.proximoCumple({ day: 29, month: 2 }, '2028-01-01'), '2028-02-29');
  const soloMes = { day: null, month: 3, year: null };
  assert.equal(cumple.textoFalta(soloMes, '2026-03-20'), 'Este mes');
  assert.equal(cumple.proximoCumple(soloMes, '2026-04-01'), '2027-03-01');
  assert.equal(cumple.proximoCumple({ day: null, month: null }), null);
});

test('cumpleaños: validar la fecha', () => {
  const error = (day, month, year) => cumple.errorDeFecha({ day, month, year }, 2026);
  for (const f of [[null, null, null], [null, 3, null], [29, 2, null], [29, 2, 2000], [null, null, 1990]]) {
    assert.equal(error(...f), null);
  }
  for (const f of [[5, null, null], [31, 4, null], [0, 1, null], [29, 2, 2001], [1, 1, 2027], [1, 1, 12]]) {
    assert.ok(error(...f), f.join());
  }
});

test('cumpleaños: avisa los días elegidos, también cruzando de año', () => {
  const plan = (persona, dia) =>
    calcularAvisos({ tasks: [], people: [persona], desde: momento(dia, '12:00') });
  const [diez, elDia, otroAnio] = plan(ana, '2026-01-01');
  assert.equal(diez.cuando, momento('2026-03-04', '09:00'));
  assert.equal(diez.titulo, '🎂 En 10 días cumple años Ana (novia)');
  assert.equal(diez.cuerpo, '14 de marzo · Cumple 25 · Flores');
  assert.equal(elDia.cuando, momento('2026-03-14', '09:00'));
  assert.equal(otroAnio.cuando, momento('2027-03-04', '09:00'));
  const enero = { ...ana, day: 5, month: 1 };
  assert.equal(plan(enero, '2026-12-20')[0].cuando, momento('2026-12-26', '09:00'));
  assert.equal(plan(enero, '2026-12-20')[0].cuerpo, '5 de enero · Cumple 26 · Flores');
  assert.match(plan({ ...ana, day: null }, '2026-02-25')[0].titulo, /Este mes cumple años Ana/);
  assert.deepEqual(plan({ ...ana, day: null, month: null }, '2026-01-01'), []);
});

test('personas: guardar, editar, borrar y buscar', async () => {
  const { real } = telefonoNuevo();
  const { people } = await abrirTodo();
  await people.savePerson(ana);
  assert.deepEqual(await people.getPerson('ana'), ana);
  const luis = { ...ana, id: 'luis', name: 'Luis', role: '', day: null, month: null, year: null, notes: '', daysBefore: [] };
  await people.savePerson(luis);
  await people.savePerson({ ...ana, daysBefore: [3] });
  const lista = await people.getPeople();
  assert.deepEqual(lista, [{ ...ana, daysBefore: [3] }, luis]);
  const ver = (t) => buscar(t, { tasks: [], notes: [], people: lista }).map((r) => r.titulo);
  assert.deepEqual([ver('NOVIA'), ver('marzo'), ver('luis')], [['Ana'], ['Ana'], ['Luis']]);
  await people.deletePerson('ana');
  assert.equal(await people.getPerson('ana'), null);
  assert.equal(real.prepare('SELECT COUNT(*) AS n FROM people_reminders').get().n, 0);
});

test('calendario: semanas de lunes a domingo y puntos por día', async () => {
  const semanas = semanasDelMes('2026-12'); // el 1 de diciembre de 2026 es martes
  assert.deepEqual(semanas[0].slice(0, 3), [null, '2026-12-01', '2026-12-02']);
  assert.ok(semanas.every((s) => s.length === 7));
  assert.equal(semanas.flat().filter(Boolean).length, 31);
  assert.equal(sumarMeses('2026-12', 1), '2027-01');
  assert.equal(sumarMeses('2026-01', -1), '2025-12');
  assert.equal(tituloMes('2026-12'), 'Diciembre 2026');

  telefonoNuevo();
  const { tasks } = await abrirTodo();
  await tasks.addTask(hoy, 'A');
  const [{ id }] = await tasks.addTask(hoy, 'B');
  await tasks.toggleTask(hoy, id);
  assert.deepEqual(await tasks.getMarcas(hoy, hoy), { [hoy]: { total: 2, faltan: 1 } });
});

test('copia: todo llega a otro teléfono, sin duplicar ni pisar nada', async () => {
  telefonoNuevo();
  let app = await abrirTodo();
  const [{ id }] = await app.tasks.addTask(hoy, "Perro 'ñ' 🐶");
  await app.tasks.updateTask(hoy, id, { reminderTimes: ['16:30', '16:40'] });
  await app.tasks.addTask(null, 'Libro');
  await app.notes.saveNote({ id: 'n', title: 'Súper', body: 'pan' });
  await app.people.savePerson(ana);
  const texto = JSON.stringify(await app.respaldo.exportar());
  const antes = [await app.tasks.getAllTasks(), await app.people.getPeople()];

  telefonoNuevo();
  app = await abrirTodo();
  assert.deepEqual(await app.respaldo.importar(texto), { pendientes: 2, notas: 1, personas: 1 });
  assert.deepEqual([await app.tasks.getAllTasks(), await app.people.getPeople()], antes);

  // Cambio algo e importo otra vez: se respeta lo que hay en el teléfono
  await app.tasks.updateTask(hoy, id, { text: 'Cambiado', reminderTimes: ['20:00'] });
  assert.deepEqual(await app.respaldo.importar(texto), { pendientes: 0, notas: 0, personas: 0 });
  assert.deepEqual((await app.tasks.getTasks(hoy))[0].reminderTimes, ['20:00']);
});

test('copia: rechaza archivos ajenos y salta filas dañadas', async () => {
  telefonoNuevo();
  const { respaldo, tasks } = await abrirTodo();
  for (const malo of ['hola', '{}', 'null', '{"app":"recordatorios"}']) {
    await assert.rejects(respaldo.importar(malo), /no es una copia/);
  }
  const copia = await respaldo.exportar();
  await assert.rejects(respaldo.importar(JSON.stringify({ ...copia, formato: 99 })), /más nueva/);
  const fila = { id: 'a', date: hoy, text: 'Bien', done: 0, position: 1, created_at: 1 };
  copia.tasks = [fila, { ...fila, id: 'b', date: 'ayer' }, { id: 'c' }, null];
  copia.reminders = [{ task_id: 'a', time: '25:00' }, { task_id: 'zzz', time: '10:00' }];
  assert.equal((await respaldo.importar(JSON.stringify(copia))).pendientes, 1);
  assert.deepEqual(await tasks.getTasks(hoy), [{ id: 'a', text: 'Bien', done: false }]);
});
