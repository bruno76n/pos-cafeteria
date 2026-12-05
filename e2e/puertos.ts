// Puertos de las pruebas e2e. E2E_DESFASE los corre (p. ej. 10, 20…) para correr varias copias
// del proyecto a la vez (los agentes del rediseño, cada uno en su worktree).
const desfase = Number(process.env.E2E_DESFASE ?? 0);

export const PUERTO_API = 8797 + desfase;
export const PUERTO_APP = 5197 + desfase;
export const PUERTO_PWA = 5198 + desfase;
