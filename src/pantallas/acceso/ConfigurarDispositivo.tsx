import { Panel } from '@/componentes/Panel';
import { useConfig } from '@/datos/consultas';
import { Marca } from '@/componentes/Marca';
import { PantallaCentrada } from './componentes/PantallaCentrada';
import { FormularioDispositivo } from './FormularioDispositivo';

/** Primera vez en esta tablet: nombre, tipo y prefijo de folio. */
export function ConfigurarDispositivo() {
  const negocio = useConfig()?.negocio.nombre;
  return (
    <PantallaCentrada ancho="max-w-[620px]" className="gap-5">
      <div className="flex items-center justify-center gap-3">
        <Marca nombre={negocio} decorativa />
        <span className="text-producto font-extrabold">{negocio || 'POS Cafetería'}</span>
      </div>
      <Panel>
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1 className="text-seccion font-extrabold">Configura este dispositivo</h1>
            <p className="text-secundario">Así sabremos qué caja registró cada venta.</p>
          </div>
          <FormularioDispositivo actual={null} textoGuardar="Guardar y continuar" />
        </div>
      </Panel>
    </PantallaCentrada>
  );
}
