// RED stub: the real jobs land with the GREEN commit.
export const hardDeleteExpired = async (_env: Env, _now: Date, _limits?: { batch: number; batches: number }): Promise<number> => 0;
export const purgeTombstones = async (_env: Env, _now: Date): Promise<number> => 0;
export const deleteInactive = async (_env: Env, _now: Date): Promise<number> => 0;
export const purgeEphemera = async (_env: Env, _now: Date): Promise<number> => 0;
