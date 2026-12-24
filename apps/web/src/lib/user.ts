const KEY = "livespace:userId";

/** A random id per browser. No accounts in Round 1. */
export function getUserId(): string {
  try {
    const existing = localStorage.getItem(KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function newRoomId(): string {
  return crypto.randomUUID().slice(0, 8);
}
