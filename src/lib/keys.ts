// Written fresh for LogSift. A project key is shown once, and only a
// SHA-256 hash plus a short prefix is kept, so the stored record cannot
// be used to send logs.
export async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function keyPrefix(key: string): string {
  return key.slice(0, 8);
}

export function generateKey(random: () => string): { key: string; prefix: string } {
  const key = 'ls_' + random();
  return { key, prefix: keyPrefix(key) };
}

export async function keyMatches(
  presented: string,
  storedHash: string,
): Promise<boolean> {
  return (await sha256Hex(presented)) === storedHash;
}
