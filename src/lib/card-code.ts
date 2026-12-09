/** Activation code an admin may still see: generated, not used, and not expired. */
export function liveActivationCode(
  c: {
    manager_code_at?: string | null;
    activation_code?: string | null;
    activated_at?: string | null;
    code_expires_at?: string | null;
  },
  now: number = Date.now()
): string | null {
  if (!c.manager_code_at || !c.activation_code || c.activated_at) return null;
  // Every code generated today gets an expiry; an old one saved without it is treated as expired.
  if (!c.code_expires_at || new Date(c.code_expires_at).getTime() <= now) return null;
  return c.activation_code;
}
