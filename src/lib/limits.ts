// RED stub: signatures only, wrong on purpose.
export const windowStart = (_now: Date, _unit: 'hour' | 'day'): string => '';
export const hit = async (_db: D1Database, _key: string, _window: string, _max: number): Promise<boolean> => false;
export const count = async (_db: D1Database, _key: string, _window: string): Promise<number> => -1;
export const burst = async (_limiter: RateLimit, _key: string): Promise<boolean> => false;
export const counterKey = async (_secret: string, _kind: string, _raw: string): Promise<string> => '';
