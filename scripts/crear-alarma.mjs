// Crea assets/sonidos/alarma.wav: 30 segundos de "bip-bip-bip" cada vez más fuerte.
// Es un sonido propio, así que no hay problemas de derechos al publicar la app.
//
//   node scripts/crear-alarma.mjs
//
// Si lo cambias, hay que recompilar la app y usar un canal nuevo en reminders.js.

import { writeFileSync } from 'node:fs';

const HZ = 16000; // muestras por segundo
const SEGUNDOS = 30;
const muestras = new Int16Array(HZ * SEGUNDOS);

for (let i = 0; i < muestras.length; i++) {
  const t = i / HZ;
  const enCiclo = t % 1; // cada segundo: tres bips y un silencio
  const bip = Math.floor(enCiclo / 0.2);
  const enBip = enCiclo % 0.2;
  if (bip > 2 || enBip > 0.13) continue;

  const suave = Math.min(1, enBip / 0.008, (0.13 - enBip) / 0.02); // evita chasquidos
  const volumen = Math.min(1, 0.35 + t / 10); // sube durante los primeros segundos
  const tono = bip === 2 ? 1175 : 880;
  const onda =
    Math.sin(2 * Math.PI * tono * t) +
    0.4 * Math.sin(2 * Math.PI * tono * 2 * t) +
    0.2 * Math.sin(2 * Math.PI * tono * 3 * t);
  muestras[i] = Math.round((onda / 1.6) * 0.9 * 32767 * suave * volumen);
}

// Encabezado del formato WAV (mono, 16 bits)
const datos = Buffer.from(muestras.buffer);
const cabecera = Buffer.alloc(44);
cabecera.write('RIFF', 0);
cabecera.writeUInt32LE(36 + datos.length, 4);
cabecera.write('WAVEfmt ', 8);
cabecera.writeUInt32LE(16, 16);
cabecera.writeUInt16LE(1, 20);
cabecera.writeUInt16LE(1, 22);
cabecera.writeUInt32LE(HZ, 24);
cabecera.writeUInt32LE(HZ * 2, 28);
cabecera.writeUInt16LE(2, 32);
cabecera.writeUInt16LE(16, 34);
cabecera.write('data', 36);
cabecera.writeUInt32LE(datos.length, 40);

writeFileSync(new URL('../assets/sonidos/alarma.wav', import.meta.url), Buffer.concat([cabecera, datos]));
