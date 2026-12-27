// Sección "Sin fecha": pendientes que se quedan en la lista hasta que los hagas,
// los borres o les pongas un día (tocándolos → "Poner fecha").

import Screen from '../components/Screen';
import SectionHeader from '../components/SectionHeader';
import TaskList from '../components/TaskList';

export default function SinFechaScreen() {
  return (
    <Screen>
      <SectionHeader title="Sin fecha" />
      <TaskList dateKey={null} emptyText="Anota aquí lo que no tiene un día exacto" />
    </Screen>
  );
}
