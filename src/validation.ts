export function sanitizeInstagram(value: string): string {
  return value.replace(/^@+/, '').replace(/[^A-Za-z0-9._]/g, '').slice(0, 30);
}

export function validInstagram(value: string): boolean {
  return /^(?!.*\.\.)[A-Za-z0-9_](?:[A-Za-z0-9._]{0,28}[A-Za-z0-9_])?$/.test(value);
}

export function sanitizeName(value: string): string {
  return value.replace(/[^\p{L}\p{M} .'-]/gu, '').replace(/\s+/g, ' ').replace(/^\s+/, '').slice(0, 150);
}

export function validName(value: string): boolean {
  const letters = value.replace(/[^\p{L}\p{M}]/gu, '');
  return letters.length >= 2 && /^['\p{L}][\p{L}\p{M} .'-]*$/u.test(value) && !/\s{2,}/.test(value);
}

export function validEmail(value: string): boolean {
  if (value.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value)) return false;
  const [local, domain] = value.split('@');
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  return domain.split('.').every(label => label.length <= 63 && /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label));
}

export function validPhone(value: string, prefix: string): boolean {
  return /^\d{5,15}$/.test(value) && /^\+\d{1,4}$/.test(prefix) && (prefix.slice(1) + value).length <= 15;
}
