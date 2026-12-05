import { Link, useNavigate } from 'react-router';
import { Panel } from '@/componentes/Panel';
import { Pantalla } from '@/componentes/Pantalla';
import { Tabla } from '@/componentes/Tabla';
import { useCortes } from '@/datos/consultas';
import { formatearDinero } from '@/dominio/dinero';
import { formatearFechaHora } from '@/dominio/fechas';
import type { Turno } from '@/dominio/tipos';
import { Vacio } from '@/componentes/Vacio';
import { textoDiferencia } from '@/dominio/caja';
import { claseTono } from './diferencia';

/** Historial de cortes: cierre, caja, quién abrió y cerró, total vendido y diferencia. Toca uno para verlo. */
export function Cortes() {
  const cortes = useCortes();
  const navegar = useNavigate();
  if (!cortes) return null;
  const ruta = (t: Turno) => `/caja/cortes/${t.id}`;
  return (
    <Pantalla titulo="Cortes de caja" detalle={cortes.length === 1 ? '1 corte' : `${cortes.length} cortes`}>
      <Panel sinRelleno etiqueta="Cortes de caja">
        {cortes.length === 0 ? (
          <Vacio titulo="Todavía no hay cortes de caja.">
            Cada vez que se cierra una caja, su corte aparece aquí.
          </Vacio>
        ) : (
          <Tabla<Turno>
            etiqueta="Cortes de caja"
            filas={cortes}
            clave={(t) => t.id}
            alElegir={(t) => navegar(ruta(t))}
            columnas={[
              {
                titulo: 'Cierre',
                celda: (t) => (
                  // La fila entera se toca; el enlace es para quien navega con lector de pantalla.
                  <Link
                    to={ruta(t)}
                    tabIndex={-1}
                    className="cifras font-bold"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {t.cerradoEn ? formatearFechaHora(t.cerradoEn) : '—'}
                  </Link>
                ),
              },
              { titulo: 'Caja', celda: (t) => t.dispositivoNombre },
              {
                titulo: 'Abrió / cerró',
                celda: (t) => (
                  <span className="text-secundario">
                    {t.abiertoPor.nombre} / {t.cerradoPor?.nombre ?? '—'}
                  </span>
                ),
              },
              {
                titulo: 'Total vendido',
                alinear: 'derecha',
                celda: (t) => formatearDinero(t.resumen?.totalVendido ?? 0),
              },
              {
                titulo: 'Diferencia',
                alinear: 'derecha',
                ancho: 'w-44',
                celda: (t) => {
                  const dif = textoDiferencia(t.resumen?.diferencia ?? 0);
                  return <b className={claseTono(dif.tono)}>{dif.texto}</b>;
                },
              },
            ]}
          />
        )}
      </Panel>
    </Pantalla>
  );
}
