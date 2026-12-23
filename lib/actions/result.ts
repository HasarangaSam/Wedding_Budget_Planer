/** What every Server Action returns: never throws to the user. `fields` holds per-field messages for forms. */
export type ActionResult<T = undefined, F = never> =
  | { ok: true; data: T }
  | { ok: false; error: string; fields?: [F] extends [never] ? undefined : F };
