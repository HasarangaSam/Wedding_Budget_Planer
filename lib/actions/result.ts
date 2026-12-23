/** What every Server Action returns: never throws to the user. */
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
