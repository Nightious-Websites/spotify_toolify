// Open-redirect guard (T-02-15): `next` is attacker-controlled, so only an internal /finder or /admin path passes.
const OK = /^\/(finder|admin)([/?#]|$)/;
const BAD = /\/\/|\\|[\u0000-\u001f\u007f]|\/\.\.(\/|$)/;

export const DEFAULT_NEXT = '/finder';

export const safeNext = (raw: string | null | undefined): string =>
  raw && raw.length <= 200 && OK.test(raw) && !BAD.test(raw) ? raw : DEFAULT_NEXT;
