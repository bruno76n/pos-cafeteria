import { create } from 'zustand';
import { rangoInicial, type EleccionRango } from '@/componentes/SelectorRango';
import { SIN_FILTROS, type FiltrosVentas } from '@/dominio/historial';

interface EstadoFiltros {
  /** Rango y filtros de Ventas: se conservan al abrir una venta (/ventas/:id) y al volver. */
  rango: EleccionRango;
  filtros: FiltrosVentas;
  rangoDevoluciones: EleccionRango;
  cambiarRango: (rango: EleccionRango) => void;
  cambiarFiltros: (cambios: Partial<FiltrosVentas>) => void;
  quitarFiltros: () => void;
  cambiarRangoDevoluciones: (rango: EleccionRango) => void;
}

/** Filtros de Ventas y Devoluciones en memoria (al recargar vuelven a Hoy, sin filtros). */
export const useFiltrosVentas = create<EstadoFiltros>((set) => ({
  rango: rangoInicial(),
  filtros: SIN_FILTROS,
  rangoDevoluciones: rangoInicial(),
  cambiarRango: (rango) => set({ rango }),
  cambiarFiltros: (cambios) => set((s) => ({ filtros: { ...s.filtros, ...cambios } })),
  quitarFiltros: () => set({ filtros: SIN_FILTROS }),
  cambiarRangoDevoluciones: (rangoDevoluciones) => set({ rangoDevoluciones }),
}));
