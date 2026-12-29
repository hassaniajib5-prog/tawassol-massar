const PIN_HASH_KEY = 'tawassol_pin_hash_v1';

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`tawassol_salt_${pin.trim()}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback simple hash if subtle crypto is unavailable in insecure HTTP context
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

export function hasPinLock(): boolean {
  try {
    return Boolean(localStorage.getItem(PIN_HASH_KEY));
  } catch {
    return false;
  }
}

export async function setPinLock(pin: string): Promise<void> {
  const hash = await hashPin(pin);
  localStorage.setItem(PIN_HASH_KEY, hash);
}

export function clearPinLock(): void {
  localStorage.removeItem(PIN_HASH_KEY);
}

export async function verifyPinLock(pin: string): Promise<boolean> {
  try {
    const stored = localStorage.getItem(PIN_HASH_KEY);
    if (!stored) return true;
    const hash = await hashPin(pin);
    return hash === stored;
  } catch {
    return false;
  }
}
