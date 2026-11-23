/**
 * Company hosts: every company has its own, <company>.app.erp.voltrus.id.
 * A person types the company name ("acme"), its host, or a full URL; a local
 * server (localhost, an IP, the Android emulator's 10.0.2.2) is reached over
 * plain http for development.
 */
export const COMPANY_DOMAIN = 'app.erp.voltrus.id';

const LOCAL = /^(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/;

/** The origin (scheme + host) for what the person typed, or null when it cannot be a host. */
export function companyOrigin(input: string): string | null {
  let value = input.trim().toLowerCase();
  if (value === '') return null;
  let scheme: 'http' | 'https' | null = null;
  const explicit = /^(https?):\/\//.exec(value);
  if (explicit) {
    scheme = explicit[1] as 'http' | 'https';
    value = value.slice(explicit[0].length);
  }
  value = value.split(/[/?#]/)[0] ?? '';
  if (!/^[a-z0-9.-]+(:\d+)?$/.test(value)) return null;
  if (!value.includes('.') && !value.startsWith('localhost')) value = `${value}.${COMPANY_DOMAIN}`;
  if (value.startsWith('.') || value.includes('..')) return null;
  const local = LOCAL.test(value);
  return `${scheme ?? (local ? 'http' : 'https')}://${value}`;
}

/** The short company label shown in the app: "acme" for acme.app.erp.voltrus.id, else the host. */
export function companyLabel(origin: string): string {
  const host = origin.replace(/^https?:\/\//, '');
  if (host === COMPANY_DOMAIN) return 'voltrus';
  return host.endsWith(`.${COMPANY_DOMAIN}`) ? host.slice(0, -(COMPANY_DOMAIN.length + 1)) : host;
}
