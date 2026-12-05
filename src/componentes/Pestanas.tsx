import { SwitchRutas, type EnlaceSwitch } from './Switch';

export type Pestana = EnlaceSwitch;

/** Subsecciones como switch de rutas arriba del contenido. */
export function Pestanas({ pestanas }: { pestanas: Pestana[] }) {
  return (
    <div className="shrink-0 px-4 pt-4">
      <SwitchRutas etiqueta="Subsecciones" enlaces={pestanas} />
    </div>
  );
}
