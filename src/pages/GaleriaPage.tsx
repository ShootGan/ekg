import { useEffect, useMemo, useRef, useState } from 'react';
import { create } from '../model/ecg';
import type { ECGConfig } from '../model/ecg';
import { mulberry32 } from '../lib/rng';
import { generateCase } from '../lib/generate';
import { PRZYPADKI } from '../data/przypadki';

const MM = (() => {
  const m = Number(new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('mm'));
  return m >= 3 && m <= 12 ? m : 5;
})();
const ROW_MM = 26;
const SEC = 3;

function cssVar(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function Pasek({ cfg, leads, seed }: { cfg: ECGConfig; leads: string[]; seed: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const key = JSON.stringify(cfg) + leads.join() + seed;
  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext('2d');
    if (!cv || !g) return;
    const w = SEC * 25 * MM + 30;
    const h = ROW_MM * MM * leads.length;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * dpr;
    cv.height = h * dpr;
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = cssVar('--paper', '#fffdf9');
    g.fillRect(0, 0, w, h);
    const min = cssVar('--gridMin', '#f0c4bf');
    const maj = cssVar('--gridMaj', '#de918a');
    for (let i = 0; i * MM <= w; i++) {
      g.strokeStyle = i % 5 ? min : maj;
      g.lineWidth = i % 5 ? 0.6 : 1;
      g.beginPath();
      g.moveTo(i * MM + 0.5, 0);
      g.lineTo(i * MM + 0.5, h);
      g.stroke();
    }
    for (let j = 0; j * MM <= h; j++) {
      g.strokeStyle = j % 5 ? min : maj;
      g.lineWidth = j % 5 ? 0.6 : 1;
      g.beginPath();
      g.moveTo(0, j * MM + 0.5);
      g.lineTo(w, j * MM + 0.5);
      g.stroke();
    }
    const gen = create();
    gen.config(cfg);
    const S = gen.scheduler();
    const ctx = { t0: -1.5, rand: mulberry32(seed) };
    gen.schedule(S, ctx, SEC + 1);
    const ink = cssVar('--trace', '#1b1714');
    g.strokeStyle = ink;
    g.fillStyle = ink;
    g.lineWidth = 1.4;
    g.font = '500 13px Georgia, serif';
    leads.forEach((n, r) => {
      const base = r * ROW_MM * MM + ROW_MM * MM * 0.62;
      g.fillText(n, 4, r * ROW_MM * MM + 16);
      g.beginPath();
      for (let x = 0; x <= SEC * 25 * MM; x += 0.5) {
        const y = base - gen.lead(n, x / (25 * MM), S, ctx) * 10 * MM;
        if (x) g.lineTo(30 + x, y);
        else g.moveTo(30 + x, y);
      }
      g.stroke();
    });
  }, [key, cfg, leads, seed]);
  return <canvas ref={ref} className="gal-canvas" />;
}

interface Kafel {
  t: string;
  opis?: string;
  cfg: ECGConfig;
  leads: string[];
}

const ANT = { rhythm: 'sinus' as const, hr: 72, stemi: 'anterior' as const, stAmp: 0.25 };
const SUB = { rhythm: 'sinus' as const, hr: 80, stemi: 'subendocardial' as const, stAmp: 0.3 };

const UNIESIENIA: Kafel[] = [
  { t: 'Poziome', opis: 'zawał, zapalenie osierdzia', cfg: { ...ANT, stShape: 'plaski' }, leads: ['V2', 'V3', 'aVF'] },
  { t: 'Wypukłe do góry (kopuła)', opis: 'typowe dla zawału (fala Pardeego)', cfg: { ...ANT, stShape: 'wypukly' }, leads: ['V2', 'V3', 'aVF'] },
  { t: 'Wklęsłe do góry („uśmiech”)', opis: 'wczesna repolaryzacja, zapalenie osierdzia; bywa też we wczesnym zawale przednim', cfg: { ...ANT, stShape: 'wklesly' }, leads: ['V2', 'V3', 'aVF'] },
  { t: 'Skośne do góry', opis: 'ST wznosi się od punktu J do T', cfg: { ...ANT, stShape: 'narasta' }, leads: ['V2', 'V3', 'aVF'] },
  { t: 'Skośne w dół', opis: 'hiperkaliemia, obraz Brugadów', cfg: { ...ANT, stShape: 'opada' }, leads: ['V2', 'V3', 'aVF'] },
  { t: 'Nagrobek', opis: 'wypukłe ST zlane z T, wyższe niż resztka R', cfg: { ...ANT, stAmp: 0.55, stShape: 'wypukly', qWave: 'anteroseptal' }, leads: ['V2', 'V3', 'aVF'] },
];

const OBNIZENIA: Kafel[] = [
  { t: 'Obniżenie poziome', opis: 'niedokrwienie', cfg: { ...SUB, stShape: 'plaski' }, leads: ['V5', 'II', 'aVR'] },
  { t: 'Obniżenie skośne w dół', opis: 'niedokrwienie (bardziej znaczące)', cfg: { ...SUB, stShape: 'narasta' }, leads: ['V5', 'II', 'aVR'] },
  { t: 'Obniżenie skośne do góry', opis: 'tachykardia, zwykle niespecyficzne', cfg: { ...SUB, stShape: 'opada' }, leads: ['V5', 'II', 'aVR'] },
  { t: 'Obniżenie nieckowate', opis: 'efekt digoksyny („odwrócony ptaszek”)', cfg: { ...SUB, stShape: 'niecka' }, leads: ['V5', 'II', 'aVR'] },
];

const WZORCE: Kafel[] = [
  { t: 'Wczesna repolaryzacja', opis: 'zazębienie J, niskie wklęsłe ST, wysokie T', cfg: { rhythm: 'sinus', hr: 55, er: 0.1, tAmp: 1.3, axis: 70 }, leads: ['V3', 'V4', 'V5'] },
  { t: 'Zapalenie osierdzia', opis: 'rozlane wklęsłe uniesienie, obniżenie PR', cfg: { rhythm: 'sinus', hr: 100, stemi: 'pericarditis' }, leads: ['II', 'V4', 'aVR'] },
  { t: 'STEMI przedni', opis: 'wypukłe uniesienie, zmiany przeciwstawne', cfg: { rhythm: 'sinus', hr: 90, stemi: 'anteroseptal', stAmp: 0.3 }, leads: ['V2', 'V3', 'III'] },
];

const RZADSZE: Kafel[] = [
  { t: 'Załamki T de Wintera', opis: 'obniżony J, ST skośnie w górę w wysokie T', cfg: { rhythm: 'sinus', hr: 88, deWinter: 0.13, axis: 60 }, leads: ['V2', 'V3', 'V4'] },
  { t: 'Wellens typ A', opis: 'T dwufazowe: najpierw dodatnie, potem ujemne', cfg: { rhythm: 'sinus', hr: 68, wellensA: true }, leads: ['V2', 'V3', 'V4'] },
  { t: 'Efekt digoksyny', opis: 'nieckowate obniżenie ST', cfg: { rhythm: 'af', hr: 74, digoxin: true, tAmp: 0.6 }, leads: ['V5', 'V6', 'II'] },
  { t: 'Hipokalcemia', opis: 'długi ST, prawidłowe T', cfg: { rhythm: 'sinus', hr: 76, qtc: 500, hipoCa: true }, leads: ['II', 'V3', 'V5'] },
  { t: 'Hiperkalcemia', opis: 'krótki QT, T tuż po QRS', cfg: { rhythm: 'sinus', hr: 74, qtc: 330 }, leads: ['II', 'V3', 'V5'] },
  { t: 'Tętniak pozawałowy', opis: 'QS z uniesieniem ST i niskim T', cfg: { rhythm: 'sinus', hr: 72, qWave: 'anteroseptal', aneurysm: 'anteroseptal', tAmp: 0.6 }, leads: ['V1', 'V2', 'V3'] },
  { t: 'LBBB + Sgarbossa', opis: 'ST uniesione zgodnie z QRS', cfg: { rhythm: 'sinus', hr: 84, bbb: 'L', stemi: 'lateral', stAmp: 0.3 }, leads: ['I', 'V5', 'V6'] },
  { t: 'LBBB bez zawału', opis: 'dla porównania: ST przeciwne do QRS', cfg: { rhythm: 'sinus', hr: 84, bbb: 'L' }, leads: ['I', 'V5', 'V6'] },
];

const STYM: Kafel[] = [
  { t: 'Stymulacja DDD', opis: 'P, iglica, szeroki QRS', cfg: { rhythm: 'sinus', av: 3, atrialRate: 74, hr: 0, pm: 'DDD' }, leads: ['II', 'V1', 'V5'] },
  { t: 'VVI w migotaniu przedsionków', opis: 'iglice 60/min, własne wąskie QRS hamują', cfg: { rhythm: 'af', hr: 38, pm: 'VVI', pmRate: 60 }, leads: ['II', 'V1', 'V5'] },
  { t: 'Brak przechwycenia', opis: 'co trzecia iglica bez QRS', cfg: { rhythm: 'sinus', av: 3, atrialRate: 78, hr: 0, pm: 'VVI', pmRate: 70, pmFail: 'capture' }, leads: ['II', 'V1', 'V5'] },
  { t: 'Zaburzona detekcja', opis: 'iglice mimo własnych QRS', cfg: { rhythm: 'sinus', hr: 78, pm: 'VVI', pmRate: 60, pmFail: 'sense' }, leads: ['II', 'V1', 'V5'] },
];

const ELEKTRODY: Kafel[] = [
  { t: 'Prawidłowo', opis: 'dla porównania', cfg: { rhythm: 'sinus', hr: 72, axis: 20 }, leads: ['I', 'aVR', 'V1', 'V5'] },
  { t: 'Zamiana RA/LA', opis: 'I ujemne, przedsercowe bez zmian', cfg: { rhythm: 'sinus', hr: 72, axis: 20, swapRL: true }, leads: ['I', 'aVR', 'V1', 'V5'] },
  { t: 'Dekstrokardia', opis: 'I ujemne, R maleje od V1 do V6', cfg: { rhythm: 'sinus', hr: 72, axis: 20, dextro: true }, leads: ['I', 'aVR', 'V1', 'V5'] },
];

const ARYTMIE: Kafel[] = [
  { t: 'Bigeminia', opis: 'co drugie PVC', cfg: { rhythm: 'sinus', hr: 76, pvc: 1, pvcPat: 'bigeminia' }, leads: ['II', 'V1'] },
  { t: 'Trigeminia', opis: 'co trzecie PVC', cfg: { rhythm: 'sinus', hr: 80, pvc: 1, pvcPat: 'trigeminia' }, leads: ['II', 'V1'] },
  { t: 'Pary PVC', opis: 'dwa PVC pod rząd', cfg: { rhythm: 'sinus', hr: 78, pvc: 1, pvcPat: 'pary' }, leads: ['II', 'V1'] },
  { t: 'AIVR', opis: 'szeroki rytm 60–110/min', cfg: { rhythm: 'vt', hr: 82, qrs: 150, aivr: true }, leads: ['II', 'V1'] },
  { t: 'AF + WPW', opis: 'szybko, szeroko, niemiarowo', cfg: { rhythm: 'af', hr: 205, wpw: true, qrs: 150 }, leads: ['II', 'V1'] },
  { t: 'SVT z aberracją', opis: 'miarowy, typowy LBBB', cfg: { rhythm: 'svt', hr: 175, bbb: 'L' }, leads: ['I', 'V1', 'V6'] },
  { t: 'Zatrucie TCA', opis: 'szeroki QRS, R w aVR', cfg: { rhythm: 'sinus', hr: 125, qrs: 130, tca: 0.6 }, leads: ['I', 'aVR', 'V1'] },
  { t: 'Sinusoida', opis: 'skrajna hiperkaliemia', cfg: { rhythm: 'sinus', hr: 44, pAmp: 0.05, qrs: 240, tAmp: 2.2, sinusoida: true }, leads: ['II', 'V2'] },
  { t: 'VF grube', opis: 'duże fale', cfg: { rhythm: 'vf', vfAmp: 1.5 }, leads: ['II', 'V1'] },
  { t: 'VF drobne', opis: 'łatwo pomylić z asystolią', cfg: { rhythm: 'vf', vfAmp: 0.3 }, leads: ['II', 'V1'] },
];

const PRZEROST: Kafel[] = [
  { t: 'Przerost LK ze strain', opis: 'ST opada wypukłością ku górze w ujemne T', cfg: { rhythm: 'sinus', hr: 70, lvh: true, axis: 50 }, leads: ['V5', 'V6', 'V1'] },
  { t: 'Przerost LK bez strain', opis: 'dla porównania', cfg: { rhythm: 'sinus', hr: 70, lvh: true, lvhStrain: false, axis: 50 }, leads: ['V5', 'V6', 'V1'] },
];

function Sekcja({ t, kafle }: { t: string; kafle: Kafel[] }) {
  return (
    <section className="gal-sec">
      <h2>{t}</h2>
      <div className="gal-grid">
        {kafle.map((k) => (
          <figure key={k.t} className="gal-tile">
            <Pasek cfg={k.cfg} leads={k.leads} seed={7} />
            <figcaption>
              <b>{k.t}</b>
              {k.opis ? <span>{k.opis}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function GaleriaPage() {
  const [filtr, setFiltr] = useState('');
  const bank = useMemo(
    () =>
      PRZYPADKI.map((p) => {
        const g = generateCase({ seed: 7, id: p.id });
        return { id: p.id, t: g.key.rozpoznanie, cfg: g.EX.ecg as ECGConfig };
      }),
    []
  );
  const widoczne = bank.filter((b) => !filtr || (b.id + ' ' + b.t).toLowerCase().includes(filtr.toLowerCase()));
  return (
    <div className="gal">
      <h1>Galeria wzorców</h1>
      <p className="muted">Strona robocza do oceny wyglądu zapisów. 25 mm/s, 10 mm/mV, 3 sekundy.</p>
      <Sekcja t="Kształty uniesienia ST" kafle={UNIESIENIA} />
      <Sekcja t="Kształty obniżenia ST" kafle={OBNIZENIA} />
      <Sekcja t="Uniesienia ST w praktyce" kafle={WZORCE} />
      <Sekcja t="Rzadsze wzorce" kafle={RZADSZE} />
      <Sekcja t="Arytmie i zatrucia" kafle={ARYTMIE} />
      <Sekcja t="Stymulator" kafle={STYM} />
      <Sekcja t="Elektrody i położenie serca" kafle={ELEKTRODY} />
      <Sekcja t="Przerost lewej komory" kafle={PRZEROST} />
      <section className="gal-sec">
        <h2>Przypadki z banku ({widoczne.length})</h2>
        <input className="gal-filtr" placeholder="Szukaj: id albo rozpoznanie" value={filtr} onChange={(e) => setFiltr(e.target.value)} />
        <div className="gal-grid">
          {widoczne.map((b) => (
            <figure key={b.id} className="gal-tile">
              <Pasek cfg={b.cfg} leads={['II', 'V2', 'V5']} seed={7} />
              <figcaption>
                <b>{b.id}</b>
                <span>{b.t}</span>
                <a href={'#/quiz?seed=7&id=' + b.id}>otwórz w quizie</a>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
