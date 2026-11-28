import type { GenerateResult } from './generate';
import type { Kryterium } from './kryteria';
import { mulberry32 } from './rng';

export interface Cecha {
  id: string;
  t: string;
  grupa: string;
  k: Kryterium;
}

export interface CechaQ extends Cecha {
  jest: boolean;
}

const kr = (tags: string[], leads: string[] = []): Kryterium => ({ tags, leads, wizualne: true, nieobecne: false });

// Kolejność katalogu = kolejność systematycznego opisu EKG (tak też układają się pozycje w quizie).
const KATALOG: [string, string, string, string[]][] = [
  ['norma', 'norma', 'Zapis prawidłowy – bez patologii', []],
  ['zatokowy', 'rytm', 'Rytm zatokowy', ['P', 'rytm']],
  ['niemiarSin', 'rytm', 'Niemiarowość zatokowa (oddechowa)', ['rytm', 'pp']],
  ['af', 'rytm', 'Migotanie przedsionków', ['fF', 'rytm']],
  ['flutter', 'rytm', 'Trzepotanie przedsionków', ['fF', 'przew']],
  ['wezlowy', 'rytm', 'Rytm węzłowy (z łącza AV)', ['P', 'rytm']],
  ['svt', 'rytm', 'Częstoskurcz nadkomorowy z wąskimi QRS', ['rytm', 'czest']],
  ['vt', 'rytm', 'Częstoskurcz komorowy', ['QRS', 'mono']],
  ['tdp', 'rytm', 'Torsade de pointes', ['tdp', 'QRS']],
  ['vf', 'rytm', 'Migotanie komór', ['rytm']],
  ['vfDrobne', 'rytm', 'Drobnofalowe migotanie komór (łatwo pomylić z asystolią)', ['rytm']],
  ['aivr', 'rytm', 'Przyspieszony rytm komorowy (AIVR, 50–110/min)', ['QRS', 'rytm']],
  ['afWpw', 'rytm', 'Migotanie przedsionków z preekscytacją (szybko, szeroko, niemiarowo)', ['rytm', 'QRS']],
  ['artefakt', 'rytm', 'Artefakt udający arytmię (własne QRS widoczne w zakłóceniach)', ['art']],
  ['stymV', 'rytm', 'Rytm stymulowany komorowo (iglica przed szerokim QRS)', ['spike', 'QRS']],
  ['stymDDD', 'rytm', 'Stymulacja komór wyzwalana załamkiem P (DDD)', ['spike', 'P']],
  ['brakWych', 'rytm', 'Brak przechwycenia (iglica bez QRS)', ['spike', 'pauza']],
  ['brakDet', 'rytm', 'Zaburzona detekcja (iglice mimo własnych QRS)', ['spike']],
  ['asystolia', 'rytm', 'Brak zespołów QRS (asystolia / zatrzymanie komór)', ['pauza']],
  ['czestNorm', 'czest', 'Częstość komór prawidłowa (60–100/min)', ['czest']],
  ['bradykardia', 'czest', 'Bradykardia (<60/min)', ['czest']],
  ['tachykardia', 'czest', 'Tachykardia (>100/min)', ['czest']],
  ['pvc', 'dod', 'Przedwczesne pobudzenia komorowe', ['pvc']],
  ['bigem', 'dod', 'Bigeminia komorowa (co drugie pobudzenie to PVC)', ['pvc', 'rytm']],
  ['trigem', 'dod', 'Trigeminia komorowa (co trzecie pobudzenie to PVC)', ['pvc', 'rytm']],
  ['paryPvc', 'dod', 'Pary pobudzeń komorowych', ['pvc', 'rytm']],
  ['pac', 'dod', 'Przedwczesne pobudzenia nadkomorowe', ['pac']],
  ['sa', 'sa', 'Pauzy zatokowe (blok SA / zahamowanie zatokowe)', ['pauza', 'pp']],
  ['prNorm', 'av', 'PR prawidłowy (120–200 ms)', ['PR']],
  ['av1', 'av', 'Blok AV I° (PR >200 ms)', ['PR']],
  ['wenck', 'av', 'Blok AV II° Mobitz I (Wenckebach)', ['PR', 'pbez', 'pauza']],
  ['mob2', 'av', 'Blok AV II° Mobitz II', ['pbez', 'P']],
  ['21', 'av', 'Blok AV II° 2:1', ['pbez', 'P']],
  ['av3', 'av', 'Blok AV III° (całkowity)', ['dysoc', 'P']],
  ['WPW', 'av', 'Preekscytacja (WPW) – krótki PR, fala delta', ['delta', 'PR']],
  ['qrsWaski', 'iv', 'QRS wąskie (<120 ms)', ['QRS']],
  ['szerQRS', 'iv', 'Poszerzone QRS (≥120 ms)', ['QRS']],
  ['LBBB', 'iv', 'Blok lewej odnogi (LBBB)', ['bbb', 'QRS']],
  ['RBBB', 'iv', 'Blok prawej odnogi (RBBB)', ['bbb', 'rsr', 'szS']],
  ['iRBBB', 'iv', 'Niepełny blok prawej odnogi', ['rsr']],
  ['LAFB', 'iv', 'Blok przedniej wiązki lewej odnogi (LAFB)', ['os']],
  ['LPFB', 'iv', 'Blok tylnej wiązki lewej odnogi (LPFB)', ['os']],
  ['zamianaRL', 'os', 'Zamiana elektrod RA/LA (ujemne P, QRS i T w I)', ['P', 'QRS', 'T']],
  ['dekstro', 'os', 'Dekstrokardia (ujemne I, R maleje od V1 do V6)', ['P', 'prog']],
  ['osPosr', 'os', 'Oś prawidłowa (od −30° do +90°)', ['os']],
  ['osL', 'os', 'Odchylenie osi w lewo (lewogram)', ['os']],
  ['osP', 'os', 'Odchylenie osi w prawo (prawogram)', ['os']],
  ['pulm', 'P', 'P pulmonale (powiększenie prawego przedsionka)', ['P']],
  ['mitr', 'P', 'P mitrale (powiększenie lewego przedsionka)', ['P']],
  ['pPlaskie', 'P', 'Spłaszczone, ledwo widoczne P', ['P']],
  ['lvh', 'morf', 'Przerost lewej komory', ['wysoki', 'Rwys', 'Sgl']],
  ['rvh', 'morf', 'Przerost prawej komory', ['Rwys', 'os']],
  ['niski', 'morf', 'Niski woltaż QRS', ['niski']],
  ['alternans', 'morf', 'Naprzemienność elektryczna', ['alternans']],
  ['q', 'morf', 'Patologiczne załamki Q / zespoły QS', ['Q']],
  ['tca', 'morf', 'Wysokie końcowe R w aVR z szerokim QRS (zatrucie TCA)', ['Rwys', 'QRS']],
  ['sinusoida', 'morf', 'Obraz sinusoidy – QRS zlany z T (skrajna hiperkaliemia)', ['QRS', 'T']],
  ['s1q3t3', 'morf', 'Obraz S1Q3T3', ['s1q3t3']],
  ['fJ', 'st', 'Fale J (Osborna)', ['J']],
  ['deWinter', 'st', 'Załamki T de Wintera (obniżony J, wysokie T)', ['ST', 'T']],
  ['digoksyna', 'st', 'Efekt digoksyny (nieckowate obniżenie ST)', ['ST']],
  ['tetniak', 'st', 'Utrwalone uniesienie ST z Q (tętniak pozawałowy)', ['ST', 'Q']],
  ['sgarbossa', 'st', 'Dodatnie kryteria Sgarbossy w LBBB', ['ST']],
  ['wczRepol', 'st', 'Wczesna repolaryzacja (zazębienie J, wklęsłe ST)', ['J', 'ST']],
  ['brugada', 'st', 'Obraz Brugadów (V1–V2)', ['ST']],
  ['helmet', 'st', 'Objaw hełmu (spiked helmet)', ['helm']],
  ['stUp', 'st', 'Uniesienie odcinka ST', ['ST']],
  ['stDn', 'st', 'Obniżenie odcinka ST', ['ST']],
  ['perikard', 'st', 'Rozlane uniesienie ST z obniżeniem PR', ['ST', 'PRobn']],
  ['tNeg', 't', 'Ujemne załamki T', ['T']],
  ['szpicz', 't', 'Wysokie, szpiczaste T', ['T']],
  ['hiper', 't', 'Hiperostre T', ['T']],
  ['plaskie', 't', 'Spłaszczone T', ['T']],
  ['U', 't', 'Fale U', ['U']],
  ['tDwuf', 't', 'Dwufazowe T (Wellens typ A)', ['T']],
  ['qtDl', 'qt', 'Wydłużony QT', ['QT']],
  ['qtKr', 'qt', 'Skrócony QT', ['QT']],
  ['stDlugi', 'qt', 'Długi odcinek ST przy prawidłowym T', ['QT', 'ST']],
];

export const CECHY: Cecha[] = KATALOG.map(([id, grupa, t, tags]) => ({ id, grupa, t, k: kr(tags) }));
const BY = new Map(CECHY.map((c) => [c.id, c]));
const ORDER = new Map(CECHY.map((c, i) => [c.id, i]));

// Z czym najczęściej myli się daną cechę – z tych bierzemy fałszywe odpowiedzi.
const MYLI: Record<string, string[]> = {
  norma: ['niemiarSin', 'osL', 'av1', 'iRBBB', 'tNeg', 'pac', 'bradykardia'],
  zatokowy: ['wezlowy', 'af', 'flutter'],
  niemiarSin: ['af', 'pac', 'sa', 'wenck'],
  af: ['zatokowy', 'flutter', 'pac', 'niemiarSin', 'wezlowy', 'afWpw', 'artefakt'],
  flutter: ['af', 'zatokowy', 'svt', '21'],
  wezlowy: ['zatokowy', 'av3', 'svt', 'pPlaskie'],
  svt: ['vt', 'flutter', 'zatokowy', 'af', 'wezlowy'],
  vt: ['svt', 'LBBB', 'szerQRS', 'tdp', 'af', 'aivr', 'afWpw', 'artefakt', 'sinusoida'],
  tdp: ['vt', 'vf', 'af', 'qtDl'],
  vf: ['tdp', 'vt', 'asystolia', 'af'],
  asystolia: ['av3', 'vf', 'bradykardia', 'sa', 'vfDrobne'],
  czestNorm: ['bradykardia', 'tachykardia'],
  bradykardia: ['sa', 'av1', '21', 'wezlowy', 'czestNorm'],
  tachykardia: ['svt', 'flutter', 'af', 'pac', 'czestNorm'],
  pvc: ['pac', 'LBBB', 'vt', 'niemiarSin', 'brakDet', 'bigem', 'paryPvc'],
  pac: ['pvc', 'af', 'niemiarSin', 'sa'],
  sa: ['wenck', 'mob2', '21', 'pac', 'niemiarSin'],
  prNorm: ['av1', 'WPW'],
  av1: ['wenck', 'WPW', 'mob2', 'av3', 'prNorm'],
  wenck: ['mob2', '21', 'av1', 'sa', 'av3'],
  mob2: ['wenck', '21', 'av3', 'sa'],
  '21': ['wenck', 'mob2', 'av3', 'bradykardia'],
  av3: ['21', 'mob2', 'wezlowy', 'wenck', 'brakWych', 'stymDDD'],
  WPW: ['LBBB', 'av1', 'szerQRS', 'q', 'prNorm'],
  qrsWaski: ['szerQRS', 'iRBBB'],
  szerQRS: ['LBBB', 'RBBB', 'WPW', 'iRBBB', 'qrsWaski'],
  LBBB: ['RBBB', 'WPW', 'stUp', 'lvh', 'iRBBB', 'sgarbossa', 'stymV'],
  RBBB: ['LBBB', 'iRBBB', 'rvh', 'brugada'],
  iRBBB: ['RBBB', 'brugada', 'rvh', 'szerQRS'],
  LAFB: ['LPFB', 'osP', 'LBBB', 'q', 'osPosr'],
  LPFB: ['LAFB', 'osL', 'rvh', 'osPosr'],
  osPosr: ['osL', 'osP'],
  osL: ['osP', 'LPFB', 'osPosr'],
  osP: ['osL', 'LAFB', 'osPosr', 'zamianaRL', 'dekstro'],
  pulm: ['mitr', 'pPlaskie', 'rvh'],
  mitr: ['pulm', 'av1', 'lvh'],
  pPlaskie: ['pulm', 'mitr', 'wezlowy'],
  lvh: ['rvh', 'niski', 'LBBB', 'stDn'],
  rvh: ['lvh', 'RBBB', 'osL'],
  niski: ['lvh', 'alternans', 'q'],
  alternans: ['niski', 'pvc', 'lvh'],
  q: ['stUp', 'tNeg', 'LAFB', 'lvh', 'tetniak'],
  s1q3t3: ['RBBB', 'q', 'osL'],
  fJ: ['stUp', 'brugada', 'perikard', 'U', 'wczRepol'],
  brugada: ['RBBB', 'stUp', 'iRBBB', 'perikard'],
  helmet: ['stUp', 'perikard', 'fJ'],
  wczRepol: ['stUp', 'perikard', 'fJ', 'hiper'],
  stymV: ['LBBB', 'vt', 'szerQRS'],
  bigem: ['trigem', 'pac', 'paryPvc'],
  trigem: ['bigem', 'pac', 'paryPvc'],
  paryPvc: ['vt', 'bigem', 'trigem'],
  aivr: ['vt', 'av3', 'wezlowy'],
  afWpw: ['vt', 'af', 'svt'],
  tca: ['RBBB', 'WPW', 'LBBB'],
  artefakt: ['vt', 'af', 'vf'],
  vfDrobne: ['asystolia', 'af'],
  sinusoida: ['vt', 'szpicz', 'aivr'],
  stymDDD: ['stymV', 'av3', 'LBBB'],
  brakWych: ['av3', 'sa', 'mob2'],
  brakDet: ['pvc', 'brakWych', 'stymV'],
  zamianaRL: ['dekstro', 'osP', 'LPFB'],
  dekstro: ['zamianaRL', 'osP', 'niski'],
  deWinter: ['stUp', 'hiper', 'stDn', 'szpicz'],
  digoksyna: ['stDn', 'plaskie', 'qtDl'],
  tetniak: ['stUp', 'q', 'perikard'],
  sgarbossa: ['LBBB', 'stUp', 'stDn'],
  tDwuf: ['tNeg', 'hiper', 'plaskie'],
  qtKr: ['qtDl', 'szpicz'],
  stDlugi: ['qtDl', 'U', 'plaskie'],
  stUp: ['stDn', 'perikard', 'hiper', 'q', 'brugada', 'wczRepol', 'tetniak'],
  stDn: ['stUp', 'tNeg', 'lvh', 'U', 'deWinter', 'digoksyna'],
  perikard: ['stUp', 'stDn', 'fJ', 'hiper', 'wczRepol'],
  tNeg: ['stDn', 'plaskie', 'hiper', 'q', 'tDwuf'],
  szpicz: ['hiper', 'stUp', 'U', 'plaskie'],
  hiper: ['szpicz', 'stUp', 'tNeg', 'deWinter'],
  plaskie: ['tNeg', 'szpicz', 'U'],
  U: ['plaskie', 'qtDl', 'szpicz'],
  qtDl: ['U', 'plaskie', 'bradykardia', 'qtKr', 'stDlugi'],
};

// Ciężkie arytmie jako fałszywa odpowiedź tylko przy szerokim / szybkim rytmie – inaczej to oczywista eliminacja.
const ZLOSLIWE = new Set(['vt', 'tdp', 'vf', 'asystolia']);

export const NORMALNE = new Set(['zatokowy', 'czestNorm', 'prNorm', 'qrsWaski', 'osPosr']);

const RYTM_ID: Record<string, string> = {
  zatokowy: 'zatokowy', af: 'af', flutter: 'flutter', wezlowy: 'wezlowy', svt: 'svt', vt: 'vt', tdp: 'tdp', vf: 'vf',
  asystolia: 'asystolia', zatrzymanie: 'asystolia',
};

export interface CechyZapisu {
  jest: Cecha[];
  niepewne: Set<string>;
}

export function cechyZapisu(g: GenerateResult): CechyZapisu {
  const K = g.key.klucz;
  const e = g.EX.ecg as Record<string, unknown>;
  const jest = new Map<string, string[]>();
  const niepewne = new Set<string>();
  const add = (id: string, leads: string[] = []) => jest.set(id, leads);
  const sec = !!(e.bbb === 'L' || e.bbb === 'R' || e.lvh || e.rvh || e.wpw);
  const wide = ['vt', 'tdp', 'vf', 'asystole'].includes(String(e.rhythm));
  const qrs = g.M.qrs ?? 0;

  const ry = RYTM_ID[K.rytm[0]];
  if (ry) add(ry);
  K.rytm.slice(1).forEach((x) => RYTM_ID[x] && niepewne.add(RYTM_ID[x]));
  if (e.av === 3 || e.av === '3') niepewne.add('zatokowy');
  if (ry === 'tdp') niepewne.add('vt');
  if (ry === 'svt' || ry === 'wezlowy') niepewne.add(ry === 'svt' ? 'wezlowy' : 'svt');
  if (K.dod.req.includes('niemiar')) add('niemiarSin');
  else if (Number(e.sinArr) > 0) niepewne.add('niemiarSin');

  const hr = K.hr;
  if (hr != null && !['vf', 'asystolia'].includes(ry ?? '')) {
    if (hr < 60) add('bradykardia');
    else if (hr === 60) niepewne.add('bradykardia');
    if (hr > 100) add('tachykardia');
    else if (hr === 100) niepewne.add('tachykardia');
  } else niepewne.add('bradykardia').add('tachykardia');

  if (K.dod.req.includes('pvc')) add('pvc');
  if (K.dod.req.includes('pac')) add('pac');

  if (K.sa[0] && K.sa[0] !== 'brak') add('sa');
  const AV: Record<string, string> = { av1: 'av1', wenck: 'wenck', mob2: 'mob2', '21': '21', av3: 'av3' };
  if (K.av[0] && AV[K.av[0]]) add(AV[K.av[0]]);
  K.av.slice(1).forEach((x) => AV[x] && niepewne.add(AV[x]));

  for (const x of K.iv.req) if (BY.has(x)) add(x);
  for (const x of K.iv.ok) if (BY.has(x) && !jest.has(x)) niepewne.add(x);
  if (e.wpw) add('WPW');
  if (jest.has('RBBB')) niepewne.add('iRBBB');
  if (jest.has('iRBBB')) niepewne.add('RBBB');
  if (qrs >= 120 && ry !== 'asystolia' && ry !== 'vf') add('szerQRS');
  else if (qrs >= 110 || wide) niepewne.add('szerQRS');
  if (wide) ['LBBB', 'RBBB'].forEach((x) => niepewne.add(x));

  if (!K.os.length || wide) niepewne.add('osL').add('osP');
  else {
    if (K.os.length === 1 && K.os[0] === 'L') add('osL');
    else if (K.os.includes('L')) niepewne.add('osL');
    if (K.os.length === 1 && K.os[0] === 'P') add('osP');
    else if (K.os.includes('P') || K.os.includes('X')) niepewne.add('osP');
  }
  if (!wide && !e.bbb && K.osDeg != null && K.osDeg < -45 && K.iv.ok.includes('LAFB')) add('LAFB');

  if (K.P.req.includes('pulm')) add('pulm', ['II', 'III', 'aVF']);
  if (K.P.req.includes('mitr')) add('mitr', ['II', 'V1']);
  if (K.P.req.includes('plaskie')) add('pPlaskie');
  if (['af', 'flutter', 'wezlowy', 'svt', 'vt', 'tdp', 'vf'].includes(ry ?? '')) niepewne.add('pPlaskie').add('pulm').add('mitr');

  for (const x of ['lvh', 'rvh', 'fJ', 'brugada', 'helmet']) {
    if (K.morf.req.includes(x)) add(x);
    else if (K.morf.ok.includes(x)) niepewne.add(x);
  }
  if (Number(e.voltage ?? 1) <= 0.5) add('niski');
  else if (Number(e.voltage ?? 1) < 0.8) niepewne.add('niski');
  if (e.s1q3t3) add('s1q3t3');
  if (Number(e.alternans) > 0) add('alternans');

  if (K.stF.req.includes('rozlane')) {
    add('perikard');
    niepewne.add('stUp');
  }
  const leadSet = (id: string, req: string[], ok: string[]) => {
    if (req.length >= 2 && !(sec && !e.stemi)) add(id, req);
    else if (req.length || (sec && ok.length)) niepewne.add(id);
  };
  if (!wide) {
    leadSet('stUp', K.leads.stUp.req, K.leads.stUp.ok);
    leadSet('stDn', K.leads.stDn.req, K.leads.stDn.ok);
    leadSet('tNeg', K.leads.tNeg.req, K.leads.tNeg.ok);
  } else ['stUp', 'stDn', 'tNeg'].forEach((x) => niepewne.add(x));
  if (e.helmet) {
    ['stUp', 'stDn', 'tNeg', 'plaskie'].forEach((x) => {
      jest.delete(x);
      niepewne.add(x);
    });
  }
  if (e.brugada) {
    jest.delete('stUp');
    niepewne.add('stUp');
  }
  if (K.leads.q.req.length) add('q', K.leads.q.req);
  else if (e.bbb === 'L' || e.lvh || e.wpw || wide || e.s1q3t3) niepewne.add('q');

  for (const x of ['szpicz', 'hiper', 'U']) {
    if (K.T.req.includes(x)) add(x);
    else if (K.T.ok.includes(x)) niepewne.add(x);
  }
  if (Number(e.tAmp ?? 1) < 0.6 && !e.helmet) add('plaskie');
  if (jest.has('szpicz')) niepewne.add('hiper');
  if (jest.has('hiper')) niepewne.add('szpicz');

  if (K.qtK.length === 1 && K.qtK[0] === 'dl') add('qtDl');
  else if (!K.qtK.length || K.qtK.includes('dl')) niepewne.add('qtDl');

  if (e.s1q3t3 && K.leads.tNeg.req.length >= 2) add('tNeg', K.leads.tNeg.req);
  const przed = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  if (e.deWinter) {
    add('deWinter', K.leads.stDn.req.filter((l) => przed.includes(l)));
    jest.delete('stDn');
    ['stDn', 'stUp', 'hiper', 'szpicz'].forEach((x) => niepewne.add(x));
  }
  if (e.wellensA) {
    add('tDwuf', ['V2', 'V3']);
    jest.delete('tNeg');
    niepewne.add('tNeg');
  }
  if (e.digoxin) {
    add('digoksyna', K.leads.stDn.req.length ? K.leads.stDn.req : ['V5', 'V6']);
    jest.delete('stDn');
    ['stDn', 'plaskie'].forEach((x) => niepewne.add(x));
  }
  if (e.aneurysm) {
    add('tetniak', K.leads.stUp.req);
    jest.delete('stUp');
    ['stUp', 'plaskie'].forEach((x) => niepewne.add(x));
  }
  if (e.bbb === 'L' && e.stemi && e.stemi !== 'pericarditis' && jest.has('stUp')) add('sgarbossa', K.leads.stUp.req);
  if (K.qtK.length === 1 && K.qtK[0] === 'kr') add('qtKr');
  else if (K.qtc != null && K.qtc < 380) niepewne.add('qtKr');
  if (e.hipoCa) add('stDlugi');
  if (e.er) {
    add('wczRepol', ['V3', 'V4', 'V5']);
    jest.delete('stUp');
    ['stUp', 'szpicz', 'hiper', 'fJ'].forEach((x) => niepewne.add(x));
  }
  if (!wide && K.leads.stUp.req.length === 1 && K.leads.stUp.req[0] === 'aVR' && K.leads.stDn.req.length >= 4) add('stUp', ['aVR']);
  const zdejmij = (xs: string[]) => xs.forEach((x) => {
    jest.delete(x);
    niepewne.add(x);
  });
  if (e.pvcPat) add(e.pvcPat === 'bigeminia' ? 'bigem' : e.pvcPat === 'trigeminia' ? 'trigem' : 'paryPvc');
  if (e.aivr) {
    add('aivr');
    zdejmij(['vt', 'tachykardia', 'bradykardia', 'czestNorm']);
  }
  if (e.rhythm === 'af' && e.wpw) {
    add('afWpw');
    zdejmij(['WPW', 'LBBB', 'RBBB', 'IVCD', 'osL', 'osP', 'osPosr', 'q', 'stUp', 'stDn', 'tNeg']);
  }
  if (e.tca) {
    add('tca', ['aVR']);
    zdejmij(['RBBB', 'LBBB', 'osP', 'osPosr', 'tNeg', 'stDn']);
  }
  if (e.burst) {
    add('artefakt');
    zdejmij(['vt', 'vf', 'af', 'tdp', 'tachykardia']);
  }
  if (e.rhythm === 'vf' && Number(e.vfAmp ?? 1) < 0.5) add('vfDrobne');
  else if (e.rhythm === 'vf') niepewne.add('vfDrobne');
  if (e.sinusoida) {
    add('sinusoida');
    zdejmij(['vt', 'szpicz', 'LBBB', 'RBBB', 'IVCD', 'zatokowy', 'wezlowy', 'pPlaskie', 'stUp', 'stDn', 'tNeg', 'osL', 'osP', 'osPosr', 'av1', 'prNorm', 'qtDl']);
  }
  if (e.pm) {
    const stym = K.rytm[0] === 'stym';
    if (stym || e.pmFail === 'capture') add('stymV');
    else niepewne.add('stymV');
    if (e.pm === 'DDD') add('stymDDD');
    if (e.pmFail === 'capture') add('brakWych');
    if (e.pmFail === 'sense') add('brakDet');
    if (e.rhythm === 'af') add('af');
    if (stym || e.pmFail === 'capture') zdejmij(['LBBB', 'LAFB', 'LPFB', 'osL', 'osP', 'osPosr', 'stUp', 'stDn', 'tNeg', 'q', 'lvh', 'av3', 'zatokowy', 'wezlowy', 'pvc', 'czestNorm']);
    else zdejmij(['pvc', 'szerQRS', 'qrsWaski', 'tNeg', 'stDn', 'stUp']);
  }
  if (e.swapRL || e.dextro) {
    add(e.swapRL ? 'zamianaRL' : 'dekstro', e.swapRL ? ['I', 'aVR'] : ['I', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6']);
    zdejmij(['osP', 'osPosr', 'osL', 'zatokowy', 'LPFB', 'LAFB', 'rvh', 'q', 'tNeg', 'niski', 'pPlaskie']);
  }
  if (ry === 'asystolia' && jest.has('av3')) {
    jest.delete('av3');
    niepewne.add('av3');
  }
  const dwuznaczne: [boolean, string[]][] = [
    [jest.has('pvc'), ['szerQRS', 'LBBB', 'RBBB']],
    [jest.has('stUp') || jest.has('stDn'), ['tNeg']],
    [jest.has('stUp'), ['hiper']],
    [jest.has('RBBB') && jest.has('stUp'), ['brugada']],
    [jest.has('wenck'), ['av1']],
    [jest.has('av3'), ['wezlowy']],
    [jest.has('flutter'), ['21']],
    [jest.has('LBBB'), ['lvh']],
    [jest.has('osP'), ['rvh', 'pulm']],
    [K.pr != null && K.pr >= 190 && K.pr <= 210, ['av1']],
    [Number(e.tAmp ?? 1) < 0.8, ['stDn']],
    [jest.has('fJ'), ['stUp']],
    [jest.has('q'), ['stUp']],
    [jest.has('stUp') && (jest.get('stUp') ?? []).some((l) => l === 'V1' || l === 'V2'), ['brugada']],
    [jest.has('RBBB') || jest.has('iRBBB'), ['brugada']],
    [jest.has('brugada'), ['iRBBB', 'RBBB']],
    [jest.has('flutter'), ['svt']],
    [jest.has('tachykardia'), ['stDn']],
    [jest.has('rvh'), ['RBBB', 'iRBBB']],
    [jest.has('af') && jest.has('bradykardia'), ['av3']],
    [jest.has('asystolia'), ['zatokowy']],
    [jest.has('vt') || jest.has('svt') || jest.has('tdp'), ['tachykardia', 'czestNorm']],
  ];
  for (const [warunek, ids] of dwuznaczne) if (warunek) ids.forEach((x) => !jest.has(x) && niepewne.add(x));
  if (jest.has('vt') || jest.has('svt') || jest.has('tdp')) {
    jest.delete('tachykardia');
    niepewne.add('tachykardia');
  }

  if (hr != null && !['vf', 'asystolia'].includes(ry ?? '')) {
    if (hr > 62 && hr < 98) add('czestNorm');
    else if (hr >= 58 && hr <= 102) niepewne.add('czestNorm');
  } else niepewne.add('czestNorm');
  const blokAV = ['av1', 'wenck', 'mob2', '21', 'av3', 'WPW'].some((x) => jest.has(x));
  const pr = K.pr;
  if (pr != null && jest.has('zatokowy') && !blokAV) {
    if (pr >= 125 && pr <= 195) add('prNorm');
    else niepewne.add('prNorm');
  } else if (!blokAV) niepewne.add('prNorm');
  if (!wide && qrs > 0 && !jest.has('szerQRS')) {
    if (qrs < 110 && !jest.has('pvc')) add('qrsWaski');
    else niepewne.add('qrsWaski');
  } else if (!jest.has('szerQRS')) niepewne.add('qrsWaski');
  const os = K.osDeg;
  if (!wide && os != null && !jest.has('osL') && !jest.has('osP')) {
    if (os > -25 && os < 85) add('osPosr');
    else niepewne.add('osPosr');
  } else if (os == null || wide) niepewne.add('osPosr');

  if (e.sinusoida || jest.has('afWpw')) {
    jest.delete('osPosr');
    niepewne.add('osPosr');
  }
  const patol = [...jest.keys()].filter((x) => !NORMALNE.has(x));
  if (!patol.length) add('norma');
  else if (patol.every((x) => x === 'niemiarSin')) {
    add('norma');
  }

  const out: Cecha[] = [];
  for (const [id, leads] of jest) {
    const c = BY.get(id);
    if (c) out.push({ ...c, k: { ...c.k, leads } });
    niepewne.delete(id);
  }
  out.sort((a, b) => (ORDER.get(a.id) ?? 0) - (ORDER.get(b.id) ?? 0));
  return { jest: out, niepewne };
}

function shuffle<T>(a: T[], rnd: () => number): T[] {
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

// Wszystkie patologie z zapisu, czasem 1–2 prawidłowe cechy, i pułapki z cech, z którymi najłatwiej je pomylić.
export function quizCech(g: GenerateResult, seed: number, min = 5): CechaQ[] {
  const rnd = mulberry32((seed ^ 0x51ed270b) >>> 0);
  const { jest, niepewne } = cechyZapisu(g);
  const ids = new Set(jest.map((c) => c.id));
  const patologie = jest.filter((c) => !NORMALNE.has(c.id));
  const ileNorm = patologie.length <= 1 ? 1 + Math.floor(rnd() * 2) : Math.floor(rnd() * 3);
  const prawdziwe = [...patologie, ...shuffle(jest.filter((c) => NORMALNE.has(c.id)), rnd).slice(0, ileNorm)];
  const szybkiSzeroki = ids.has('tachykardia') || ids.has('szerQRS') || ids.has('vt') || ids.has('vf') || ids.has('asystolia');
  const przeciwne = (id: string) => (id === 'tachykardia' && ids.has('bradykardia')) || (id === 'bradykardia' && ids.has('tachykardia'));
  const ok = (id: string) => !ids.has(id) && !niepewne.has(id) && BY.has(id) && !przeciwne(id) && (szybkiSzeroki || !ZLOSLIWE.has(id));

  const ileFalsz = Math.max(2, min - prawdziwe.length);
  const wybrane: string[] = [];
  const OGOLNE = ['bradykardia', 'tachykardia', 'szerQRS', 'niemiarSin', 'zatokowy'];
  const glowne = prawdziwe.filter((c) => !OGOLNE.includes(c.id));
  const pierwsze = glowne.map((c) => MYLI[c.id]?.[0]).filter((x): x is string => !!x && ok(x));
  const bliskie = [...new Set([...shuffle(pierwsze, rnd), ...shuffle([...new Set(prawdziwe.flatMap((c) => MYLI[c.id] ?? []))].filter(ok), rnd)])];
  for (const id of bliskie) if (wybrane.length < ileFalsz) wybrane.push(id);
  if (wybrane.length < ileFalsz) {
    const grupy = new Set(prawdziwe.filter((c) => !NORMALNE.has(c.id)).map((c) => c.grupa));
    const wolne = shuffle(CECHY.map((c) => c.id).filter((id) => ok(id) && !wybrane.includes(id)), rnd);
    const reszta = [...wolne.filter((id) => grupy.has(BY.get(id)!.grupa)), ...wolne.filter((id) => !grupy.has(BY.get(id)!.grupa))];
    wybrane.push(...reszta.slice(0, ileFalsz - wybrane.length));
  }

  const items: CechaQ[] = [...prawdziwe.map((c) => ({ ...c, jest: true })), ...wybrane.map((id) => ({ ...BY.get(id)!, jest: false }))];
  return items.sort((a, b) => (ORDER.get(a.id) ?? 0) - (ORDER.get(b.id) ?? 0));
}
