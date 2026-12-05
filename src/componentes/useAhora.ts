import { useEffect, useState } from 'react';

/** La hora actual (ms), al día cada 30 s: para que "12 min" de las cuentas abiertas avance solo. */
export function useAhora(intervaloMs = 30_000) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => clearInterval(t);
  }, [intervaloMs]);
  return ahora;
}
