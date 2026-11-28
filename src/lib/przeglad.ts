import { PRZYPADKI } from '../data/przypadki';
import { mulberry32 } from './rng';

export interface Przeglad {
  filtr: string;
  order: string[];
  i: number;
  ok: number;
  bledy: string[];
}

const KEY = 'ekg-quiz-wszystkie';

export const filtrKey = (poziom?: number | null, kat?: string | null) => `${poziom ?? '*'}|${kat ?? '*'}`;

export function pulaIds(poziom?: number | null, kat?: string | null): string[] {
  return PRZYPADKI.filter((p) => (!poziom || p.poziom === poziom) && (!kat || p.kat === kat)).map((p) => p.id);
}

export function wczytaj(poziom?: number | null, kat?: string | null): Przeglad | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null') as Przeglad | null;
    if (!v || v.filtr !== filtrKey(poziom, kat) || !Array.isArray(v.order)) return null;
    const ids = new Set(PRZYPADKI.map((p) => p.id));
    const order = v.order.filter((x) => ids.has(x));
    const nowe = pulaIds(poziom, kat).filter((x) => !order.includes(x));
    return { ...v, order: [...order, ...nowe], i: Math.min(v.i, order.length + nowe.length) };
  } catch {
    return null;
  }
}

export function zapisz(p: Przeglad) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* postęp tylko w tej sesji */
  }
}

export function nowy(seed: number, poziom?: number | null, kat?: string | null): Przeglad {
  const rnd = mulberry32(seed >>> 0);
  const order = pulaIds(poziom, kat);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const p = { filtr: filtrKey(poziom, kat), order, i: 0, ok: 0, bledy: [] };
  zapisz(p);
  return p;
}
