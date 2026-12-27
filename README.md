# 🟩 Recordatorios: Mi Pizarra

App de pendientes **por día** para Android, con estilo de pizarra escolar (fondo verde, letra de tiza y marco de madera) y un **widget** para la pantalla de inicio.

Hecha con React Native + Expo. Pensada para un Samsung Galaxy S24 Ultra, pero funciona en cualquier Android 7.0 o superior.

## ✨ Funciones

- **Una lista por día**: cada día ("Jueves 10 dic") tiene sus propios pendientes.
- **Navegación** entre días con ◀ ▶ y botón **Hoy**.
- **Agregar** escribiendo directo en la app; se guarda en el día que estás viendo.
- **Marcar como hecho** con ☐ / ☑ (el texto queda tachado).
- **Editar o borrar** tocando el pendiente (ventana con confirmación al borrar).
- **🔔 Avisos con alarma**: pon todas las horas que quieras a un pendiente, por ejemplo "Darle de comer al perro" a las 16:30 y a las 16:40. El aviso trae los botones **Hecho** y **Posponer 10 min**, y los que falten se cancelan solos si marcas el pendiente como hecho o lo borras.
- **📅 Mover a otro día** *(v1.1)*: pasa un pendiente a cualquier día de hoy en adelante; si tiene avisos, se mueven con él.
- **🗓️ Calendario** *(v2.0)*: mira el mes completo, con puntos en los días que tienen pendientes y 🎂 en los cumpleaños.
- **Días pasados de solo lectura**: los pendientes no cumplidos se muestran sin casilla y los cumplidos tachados. Nada pasa automáticamente al día siguiente.
- **Días futuros**: puedes planear desde ya (agregar, editar, marcar y borrar).
- **Widget** con los pendientes de hoy:
  - Marcar como hechos desde el widget.
  - Botón **＋** que abre la app lista para escribir.
  - Tocar la fecha abre la app.
  - Se actualiza al hacer cambios en la app y al cambiar de día.
- **📋 Sin fecha** *(v2.0)*: pendientes que se quedan en la lista hasta que los hagas o les pongas un día.
- **📓 Libreta** *(v2.0)*: notas con título y texto que se guardan solas.
- **🎂 Cumpleaños** *(v2.0)*: personas con el rol que quieras y su fecha completa o solo lo que recuerdes (por ejemplo, el mes). Tú eliges cuántos días antes avisar.
- **🔍 Búsqueda** *(v2.0)*: encuentra pendientes, notas y personas sin importar mayúsculas ni tildes.
- **💾 Copia de seguridad** *(v2.0)*: guarda todo en un archivo y recupéralo en otro teléfono.
- **Sin internet ni cuentas**: todo se guarda en el teléfono.

## 🛠️ Tecnologías

| | |
|---|---|
| [React Native](https://reactnative.dev/) + [Expo](https://expo.dev/) (SDK 58) | Base de la app, en JavaScript |
| [react-native-android-widget](https://github.com/sAleksovski/react-native-android-widget) | Widget de pantalla de inicio |
| [expo-router](https://docs.expo.dev/router/introduction/) | Navegación entre secciones |
| [expo-sqlite](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/) | Base de datos local (SQLite) |
| [@react-native-async-storage/async-storage](https://react-native-async-storage.github.io/async-storage/) | Solo para traspasar los datos de las versiones 1.x |
| [expo-notifications](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/) | Avisos con notificaciones locales |
| [expo-task-manager](https://docs.expo.dev/versions/v58.0.0/sdk/task-manager/) | Botones de los avisos con la app cerrada |
| [expo-file-system](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/), [expo-sharing](https://docs.expo.dev/versions/v58.0.0/sdk/sharing/) y [expo-document-picker](https://docs.expo.dev/versions/v58.0.0/sdk/document-picker/) | Guardar y recuperar la copia de seguridad |
| [@react-native-community/datetimepicker](https://docs.expo.dev/versions/v58.0.0/sdk/date-time-picker/) | Selector nativo de hora |
| [react-native-safe-area-context](https://github.com/AppAndFlow/react-native-safe-area-context) | Respetar las barras del sistema |
| [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) (Google Fonts) | Letra tipo tiza |

> Usa un **development build** (no Expo Go), porque el widget necesita código nativo.

## 📁 Estructura

```
mi-pizarra/
├── index.js                # Registra la app y el manejador del widget
├── app.json                # Configuración de Expo, del widget y del esquema mipizarra://
├── assets/                 # Ícono de la app en PNG; los dibujos originales están en icono-svg/
├── tests/                  # Pruebas de los datos, los avisos y los cálculos de fechas
├── scripts/                # Genera el sonido de la alarma
└── src/
    ├── app/                # Rutas (Expo Router): cada archivo es una pantalla
    │   ├── _layout.js          # Raíz: fuente, notificaciones y widget al día
    │   ├── +native-intent.js   # Traduce el enlace del botón ＋ del widget
    │   ├── (tabs)/             # Menú de abajo: Días, Sin fecha, Libreta y Cumpleaños
    │   ├── nota.js             # Una nota abierta
    │   ├── persona.js          # Crear o editar una persona
    │   ├── ajustes.js          # Copia de seguridad
    │   └── buscar.js           # Búsqueda
    ├── screens/            # Contenido de cada pantalla
    ├── components/         # Piezas reutilizables (lista de pendientes, modal, marco…)
    ├── hooks/
    │   └── useConsulta.js      # Lee de la base y se actualiza con cada cambio
    ├── notifications/
    │   ├── plan.js             # Calcula qué avisos deben sonar y cuándo
    │   ├── reminders.js        # Permisos, sonido y programarlos en Android
    │   └── acciones.js         # Botones Hecho y Posponer
    ├── storage/
    │   ├── db.js               # Abre la base SQLite y crea o actualiza sus tablas (migraciones)
    │   ├── importarAntiguos.js # Traspasa los pendientes de las versiones 1.x
    │   ├── tasks.js            # Pendientes (con y sin fecha)
    │   ├── notes.js            # Notas de la libreta
    │   ├── people.js           # Cumpleaños
    │   ├── respaldo.js         # Copia de seguridad
    │   └── search.js           # Búsqueda
    ├── utils/              # Fechas, calendario, cumpleaños, textos e ids
    ├── widget/             # Widget de la pantalla de inicio
    └── theme.js            # Colores y fuente en un solo lugar
```

Los datos se guardan en el teléfono, en una base SQLite (`recordatorios.db`):

| Tabla | Qué guarda |
|---|---|
| `tasks` | Pendientes: texto, fecha, si está hecho y su orden |
| `reminders` | Avisos de cada pendiente (`HH:MM`) |
| `snoozes` | Avisos pospuestos |
| `notes` | Notas de la libreta: título y texto |
| `people` | Personas: nombre, rol, fecha (día, mes y año opcionales) y notas |
| `people_reminders` | Cuántos días antes avisar de cada cumpleaños |

Para cambiar las tablas, agrega una migración nueva al final de la lista en `src/storage/db.js`; no modifiques las ya publicadas.

Los datos y los avisos tienen pruebas que corren en la PC, sin teléfono (Node 24 o superior):

```bash
npm test
```

## 🔔 Recordatorios

- La primera vez, Android pide permiso para mostrar notificaciones.
- Para que lleguen **a la hora exacta**, permite *Alarmas y recordatorios* para Recordatorios (la app ofrece abrir ese ajuste). Sin ese permiso pueden llegar con unos minutos de retraso.
- Suena como **alarma** durante 30 segundos, y se detiene al descartar la notificación o tocar uno de sus botones. En silencio o vibración puede no oírse. Los cumpleaños usan el sonido normal de notificación.
- El sonido se genera con `node scripts/crear-alarma.mjs`.
- Los pendientes sin fecha no tienen avisos: hace falta un día para saber cuándo sonar.
- Si solo sabes el mes de un cumpleaños, los días de aviso se cuentan desde el día 1.

## 📦 Versiones

| Versión | Novedades |
|---|---|
| **2.0.0** | Varios avisos con alarma y botones, calendario, pendientes sin fecha, libreta, cumpleaños, búsqueda, copia de seguridad, nombre e ícono nuevos |
| **1.1.0** | Recordatorios con notificación y mover pendientes a otro día |
| **1.0.0** | Pendientes por día, estilo pizarra y widget |

## 🚀 Cómo ejecutarla

### Requisitos

- [Node.js](https://nodejs.org/) (LTS o más reciente)
- JDK 17 (por ejemplo [Azul Zulu](https://www.azul.com/downloads/?package=jdk#zulu))
- [Android Studio](https://developer.android.com/studio) con el Android SDK
- Variable de entorno `ANDROID_HOME` apuntando al SDK
- Un teléfono Android con **depuración USB** activada (en Samsung, desactiva antes el *Bloqueador automático*)

### Pasos

```bash
git clone https://github.com/gabrielantonio2000/mi-pizarra.git
cd mi-pizarra
npm install
npx expo run:android
```

Con el teléfono conectado por USB, esto compila la app, la instala y abre Metro: cada cambio en el código aparece en el teléfono en segundos.

### APK final (funciona sin la PC)

```bash
npx expo run:android --variant release
```

Instala una versión que lleva todo el código adentro. El archivo queda en `android/app/build/outputs/apk/release/app-release.apk`.

> Esta versión se firma con la clave de depuración: sirve para uso personal, no para publicar en Google Play.

## 🧩 Agregar el widget

1. Mantén presionado un espacio vacío de la pantalla de inicio.
2. Toca **Widgets** y busca **Recordatorios**.
3. Agrégalo (tamaño recomendado 4×3; se puede redimensionar).

Android actualiza los widgets solo cada 30 minutos como máximo: después de medianoche puede tardar un poco en mostrar la fecha nueva. Abrir la app lo actualiza al instante.

## 🪟 Notas para Windows

Problemas que aparecieron al compilar en Windows y cómo se resolvieron:

- **Rutas con espacios**: instala el SDK en una ruta sin espacios (por ejemplo `C:\Android\Sdk`) y el proyecto también (por ejemplo `C:\dev\mi-pizarra`).
- **Rutas de más de 260 caracteres** (`ninja: error: mkdir ... No such file or directory`): activa `LongPathsEnabled` en Windows y usa una versión de `ninja` 1.12 o superior en `Android\Sdk\cmake\<versión>\bin`.
- **Después de instalar una librería nativa**, regenera la carpeta `android/` antes de compilar:
  ```bash
  npx expo prebuild --clean --platform android
  ```

## 🗺️ Ideas a futuro

- Dibujo a mano con S Pen
- Ordenar pendientes arrastrándolos

## 📄 Licencia

[MIT](LICENSE)
