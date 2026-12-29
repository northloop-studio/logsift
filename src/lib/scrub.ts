// Written fresh for LogSift. Replaces common secret shapes with a fixed
// marker before storage, so a key pasted into a log line is not kept.
export const SCRUB_MARKER = '[scrubbed]';

const PATTERNS: RegExp[] = [
  /Bearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\b(?:sk|rk)-live-[A-Za-z0-9]{8,}\b/g,
  /\bghp_[A-Za-z0-9]{20,}\b/g,
  /([?&](?:password|passwd|secret|token|api[_-]?key)=)[^&\s"']+/gi,
  /\b(password|passwd|secret)\s*[:=]\s*\S+/gi,
];

export function scrubText(input: string): string {
  let out = input;
  for (const pattern of PATTERNS) {
    out = out.replace(pattern, (match, group1?: string) => {
      if (typeof group1 === 'string' && match.toLowerCase().includes('=')) {
        return group1 + SCRUB_MARKER;
      }
      if (typeof group1 === 'string' && /[:=]/.test(match)) {
        return group1 + ': ' + SCRUB_MARKER;
      }
      return SCRUB_MARKER;
    });
  }
  return out;
}

export function scrubFields(
  fields: Record<string, string | number | boolean>,
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(fields)) {
    out[key] = typeof value === 'string' ? scrubText(value) : value;
  }
  return out;
}
