import { useEffect, useState } from 'react';

/** La hora actual (ms), al día cada 30 s: para "12 min" en las cuentas abiertas. */
export function useMinuto(intervaloMs = 30_000) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => clearInterval(t);
  }, [intervaloMs]);
  return ahora;
}
