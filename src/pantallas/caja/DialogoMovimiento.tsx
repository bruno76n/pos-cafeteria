import { useState } from 'react';
import { BloqueColor } from '@/componentes/BloqueColor';
import { Boton } from '@/componentes/Boton';
import { Campo } from '@/componentes/Campo';
import { CampoDinero } from '@/componentes/CampoDinero';
import { Hoja } from '@/componentes/Hoja';
import { useConfig } from '@/datos/consultas';
import { registrarMovimiento } from '@/datos/escrituras';
import type { Movimiento, Turno } from '@/dominio/tipos';
import { useAutorizar } from '@/estado/autorizacion';

const TITULOS: Record<Movimiento['tipo'], string> = {
  entrada: 'Registrar entrada',
  retiro: 'Registrar retiro',
  gasto: 'Registrar gasto',
};

const AYUDAS: Record<Movimiento['tipo'], string> = {
  entrada: 'Efectivo que entra a la caja sin ser venta. Suma a lo que debe haber en caja.',
  retiro: 'Efectivo que sale de la caja y no es un pago. Resta de lo que debe haber en caja.',
  gasto: 'Algo que se pagó con el efectivo de la caja. Resta de lo que debe haber en caja.',
};

const EJEMPLOS: Record<Movimiento['tipo'], string> = {
  entrada: 'Cambio para caja, fondo adicional…',
  retiro: 'El dueño se lleva efectivo…',
  gasto: 'Bolsa de hielo, leche…',
};

type ErrorMovimiento = { campo: 'monto' | 'concepto' | null; texto: string };

/** Entrada, retiro o gasto (con categoría). Requiere registrarGastos o autorización. */
export function DialogoMovimiento({
  turno,
  tipo,
  alCerrar,
}: {
  turno: Turno;
  tipo: Movimiento['tipo'];
  alCerrar: () => void;
}) {
  const config = useConfig();
  const autorizar = useAutorizar();
  const categorias = config?.gastos.categorias ?? [];
  // Sin elegir, la primera (la configuración puede llegar después de abrir el diálogo).
  const [elegida, setCategoria] = useState<string | null>(null);
  const categoria = elegida ?? categorias[0] ?? '';
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState<number | null>(null);
  const [error, setError] = useState<ErrorMovimiento | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    if (!monto) return setError({ campo: 'monto', texto: 'Escribe el monto.' });
    if (tipo === 'gasto' && !concepto.trim()) {
      return setError({ campo: 'concepto', texto: 'Escribe el concepto del gasto.' });
    }
    setError(null);
    const permitido = await autorizar('registrarGastos');
    if (!permitido) return;
    setGuardando(true);
    try {
      await registrarMovimiento({
        turno,
        tipo,
        categoria: tipo === 'gasto' ? categoria || null : null,
        concepto,
        monto,
        usuario: permitido.usuario,
      });
      alCerrar();
    } catch (e) {
      setError({ campo: null, texto: (e as Error).message });
      setGuardando(false);
    }
  }

  const errorDe = (campo: ErrorMovimiento['campo']) => (error?.campo === campo ? error.texto : null);

  return (
    <Hoja
      titulo={TITULOS[tipo]}
      centrada
      ancho="max-w-lg"
      alCerrar={alCerrar}
      pie={
        <Boton variante="primario" tamano="grande" className="w-full" disabled={guardando} onClick={guardar}>
          {TITULOS[tipo]}
        </Boton>
      }
    >
      <div className="flex flex-col gap-5">
        <p className="text-secundario">{AYUDAS[tipo]}</p>
        <CampoDinero etiqueta="Monto" valor={monto} alCambiar={setMonto} error={errorDe('monto')} />
        {tipo === 'gasto' && categorias.length > 0 && (
          <fieldset className="flex flex-col">
            <legend className="mb-2.5 text-etiqueta font-bold text-secundario">Categoría</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {categorias.map((c) => (
                <BloqueColor
                  key={c}
                  forma="opcion"
                  titulo={c}
                  elegido={categoria === c}
                  // El anillo del elegido no se ve en el bloque neutro (su sombra de borde lo tapa): se
                  // dibuja con ring, que se suma a la sombra.
                  className={categoria === c ? 'ring-3 ring-tinta ring-inset' : ''}
                  onClick={() => setCategoria(c)}
                />
              ))}
            </div>
          </fieldset>
        )}
        <Campo
          etiqueta={tipo === 'gasto' ? 'Concepto' : 'Concepto (opcional)'}
          placeholder={EJEMPLOS[tipo]}
          value={concepto}
          maxLength={80}
          onChange={(e) => setConcepto(e.target.value)}
          error={errorDe('concepto')}
        />
        {/* El error del campo se ve debajo de él; aquí se anuncia (y se ve si no es de un campo). */}
        {error && (
          <p className={error.campo ? 'sr-only' : 'text-error'} role="alert">
            {error.texto}
          </p>
        )}
      </div>
    </Hoja>
  );
}
