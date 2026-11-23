import type { Lang } from '@/i18n';

const RP = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const NUMBER: Record<Lang, Intl.NumberFormat> = {
  en: new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }),
  id: new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }),
};

/** Rupiah the console's way: Rp 1.500.000, whole rupiah, id-ID grouping in both languages. */
export function fmtRp(value: number): string {
  const rounded = Math.round(value);
  return rounded < 0 ? `-Rp ${RP.format(-rounded)}` : `Rp ${RP.format(rounded)}`;
}

/** Large amounts shortened for tiles: Rp 1,2 M (miliar) / Rp 350 jt. */
export function fmtRpShort(value: number, lang: Lang): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  const one = (n: number) => NUMBER[lang].format(Math.round(n * 10) / 10);
  if (abs >= 1e12) return `${sign}Rp ${one(abs / 1e12)} ${lang === 'id' ? 'T' : 'T'}`;
  if (abs >= 1e9) return `${sign}Rp ${one(abs / 1e9)} ${lang === 'id' ? 'M' : 'B'}`;
  if (abs >= 1e6) return `${sign}Rp ${one(abs / 1e6)} ${lang === 'id' ? 'jt' : 'M'}`;
  return fmtRp(value);
}

export function fmtNumber(value: number, lang: Lang): string {
  return NUMBER[lang].format(value);
}

export function relativeAge(iso: string | null | undefined, lang: Lang, now: number = Date.now()): string {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return iso;
  const minutes = Math.max(0, Math.floor((now - then) / 60_000));
  if (minutes < 1) return lang === 'id' ? 'baru saja' : 'just now';
  if (minutes < 60) return lang === 'id' ? `${minutes} mnt lalu` : `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return lang === 'id' ? `${hours} jam lalu` : `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return lang === 'id' ? `${days} hari lalu` : `${days} d ago`;
}

export function fmtDate(iso: string, lang: Lang): string {
  const date = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
