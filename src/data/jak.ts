import type { GenerateResult } from '../lib/generate';
import { cechyZapisu } from '../lib/cechy';

const SZEROKI = ['LBBB', 'RBBB', 'WPW', 'vt', 'tdp', 'szpicz'];
const NAZWA: Record<string, string> = {
  LBBB: 'bloku lewej odnogi',
  RBBB: 'bloku prawej odnogi',
  WPW: 'preekscytacji (fali delta)',
  vt: 'częstoskurczu komorowego',
  tdp: 'torsade de pointes',
  szpicz: 'hiperkaliemii',
};

export const JAK: Record<string, string> = {
  norma: 'Rytm zatokowy 60–100/min, PR 120–200 ms, QRS poniżej 120 ms, bez zmian ST-T.',
  zatokowy: 'Dodatni załamek P w II, ujemny w aVR, P pojawiają się miarowo (stałe PP). Przy prawidłowym przewodzeniu AV P jest przed każdym QRS, a PR jest stały.',
  niemiarSin: 'Rytm zatokowy, ale odstępy RR różnią się o ponad 120 ms, zwykle w rytm oddechu.',
  af: 'Brak załamków P, linia izoelektryczna falista, odstępy RR całkowicie nieregularne.',
  flutter: 'Fale F jak zęby piły w II, III i aVF, około 300/min. Przy przewodzeniu 2:1 komory biją około 150/min, przy 4:1 około 75/min (między QRS widać 3 fale F).',
  wezlowy: 'Brak P albo P ujemne tuż przed lub tuż po QRS w II, QRS wąskie, częstość zwykle 40–60/min.',
  svt: 'Miarowy częstoskurcz z wąskimi QRS, zwykle 150–250/min, załamki P niewidoczne albo ukryte w ST.',
  vt: 'Miarowy częstoskurcz z szerokimi QRS (120 ms i więcej), często z dysocjacją przedsionkowo-komorową.',
  tdp: 'Szerokie QRS, których amplituda i kierunek falują wokół linii, na tle wydłużonego QT.',
  vf: 'Chaotyczne fale bez rozpoznawalnych zespołów QRS.',
  asystolia: 'Brak zespołów QRS, linia prawie płaska. Sprawdź w dwóch odprowadzeniach i przy większym wzmocnieniu.',
  czestNorm: 'Częstość komór 60–100/min. Szybko: 300 dzielone przez liczbę dużych kratek między R, albo liczba QRS na całym pasku (10 s) razy 6.',
  bradykardia: 'Częstość komór poniżej 60/min.',
  tachykardia: 'Częstość komór powyżej 100/min.',
  pvc: 'Przedwczesny, szeroki QRS bez załamka P przed nim, zwykle z pełną przerwą wyrównawczą.',
  pac: 'Przedwczesny załamek P o innym kształcie, zwykle z wąskim QRS.',
  sa: 'Nagła pauza bez P i bez QRS. Przy bloku SA pauza trwa wielokrotność odstępu PP.',
  prNorm: 'PR od początku P do początku QRS trwa 120–200 ms, czyli 3–5 małych kratek, i jest taki sam w każdym cyklu.',
  av1: 'PR powyżej 200 ms, stały w każdym cyklu, każde P przewiedzione do komór.',
  wenck: 'PR wydłuża się z cyklu na cykl, aż jedno P zostaje bez QRS, potem cykl rusza od nowa.',
  mob2: 'PR stały w przewodzonych cyklach, a potem nagle P bez QRS. QRS często szeroki, bo blok leży poniżej węzła AV.',
  '21': 'Co drugie P zostaje bez QRS.',
  av3: 'P i QRS biją niezależnie: PP stałe, RR stałe, PR za każdym razem inny.',
  WPW: 'PR krótszy niż 120 ms, fala delta na początku QRS, QRS poszerzony.',
  qrsWaski: 'QRS trwa poniżej 120 ms, czyli mniej niż 3 małe kratki.',
  szerQRS: 'QRS trwa 120 ms albo dłużej.',
  LBBB: 'QRS co najmniej 120 ms, szerokie R z zazębieniem w I, aVL, V5–V6 i głęboki S w V1.',
  RBBB: "QRS co najmniej 120 ms, rSR' w V1–V2 i szeroki S w I oraz V6.",
  iRBBB: "rSR' w V1 przy QRS 110–119 ms. Przy węższym QRS bywa wariantem normy.",
  LAFB: 'Oś poniżej −45°, qR w aVL, rS w II, III i aVF.',
  LPFB: 'Oś zwykle +100° i więcej, rS w I i aVL, qR w III i aVF, po wykluczeniu przerostu prawej komory i budowy ciała.',
  osPosr: 'QRS dodatni w I i w II – oś mieści się między −30° a +90°.',
  osL: 'QRS dodatni w I i ujemny w II oraz aVF, oś poniżej −30°.',
  osP: 'QRS ujemny w I i dodatni w aVF, oś powyżej +90°.',
  pulm: 'Wysokie, szpiczaste P, co najmniej 2,5 mm w II, III i aVF.',
  mitr: 'Szerokie P (120 ms i więcej) z dwoma garbami w II, w V1 dwufazowe z dużą częścią ujemną.',
  pPlaskie: 'Załamki P ledwo widoczne, mimo że rytm jest nadkomorowy.',
  lvh: 'Wysokie R w lewych odprowadzeniach i głębokie S w prawych: S w V1 + R w V5 lub V6 powyżej 35 mm.',
  rvh: 'Dominujące R w V1, prawogram, głębokie S w V5–V6.',
  niski: 'Amplituda QRS poniżej 5 mm we wszystkich odprowadzeniach kończynowych i/lub poniżej 10 mm we wszystkich przedsercowych.',
  alternans: 'Wysokość QRS zmienia się co drugi zespół.',
  q: 'Q szerokie na 30 ms i głębokie na 1 mm (w V2–V3 każde Q od 20 ms albo QS), w dwóch sąsiednich odprowadzeniach. Samo Q w III, aVR i QS w V1 bywa prawidłowe.',
  s1q3t3: 'Głęboki S w I, załamek Q i ujemne T w III.',
  fJ: 'Garb na przejściu QRS w ST (w punkcie J), najlepiej widoczny w V3–V6.',
  deWinter: 'Punkt J obniżony o 1–3 mm w V1–V6, ST wznosi się skośnie w wysokie, symetryczne T, bez klasycznego uniesienia ST; często lekkie uniesienie ST w aVR. Równoważnik STEMI ściany przedniej.',
  digoksyna: 'Nieckowate obniżenie ST („odwrócony ptaszek”) w odprowadzeniach z wysokim R, z obniżonym punktem J, spłaszczonym T i krótkim QT. Efekt leku, nie zatrucie.',
  tetniak: 'Uniesienie ST utrzymujące się tygodnie po zawale, nad zespołami QS, zwykle przy niskim T (stosunek T do QRS mały). Bez dynamiki w kolejnych zapisach.',
  sgarbossa: 'W LBBB: uniesienie ST zgodne z kierunkiem QRS o co najmniej 1 mm, obniżenie ST o co najmniej 1 mm w V1–V3 albo uniesienie ST niezgodne z QRS przekraczające 25% głębokości S.',
  tDwuf: 'T dwufazowe w V2–V3: najpierw dodatnie, potem ujemne, poza epizodem bólu. Wellens typu A – krytyczne zwężenie proksymalnej LAD.',
  qtKr: 'QTc poniżej 350 ms: T zaczyna się prawie zaraz po QRS, odcinek ST jest bardzo krótki albo go nie ma.',
  stDlugi: 'QT wydłużony głównie przez długi, płaski odcinek ST, a sam załamek T ma prawidłowy kształt i szerokość.',
  bigem: 'Rytm zasadniczy i PVC na przemian: wąski QRS, szeroki przedwczesny QRS, pauza, i tak w kółko.',
  trigem: 'Co trzecie pobudzenie to PVC: dwa prawidłowe QRS, szeroki przedwczesny QRS, pauza.',
  paryPvc: 'Dwa szerokie pobudzenia komorowe jedno po drugim, potem pauza. Trzy i więcej pod rząd to już nsVT.',
  aivr: 'Szerokie QRS bez związku z P, regularne, 50–110/min. Rytm komorowy wolniejszy niż VT – typowo po reperfuzji w zawale.',
  afWpw: 'Niemiarowo niemiarowy rytm, bardzo szybki (często >200/min), QRS szerokie i o zmiennej szerokości. Pobudzenia idą drogą dodatkową z pominięciem węzła AV.',
  artefakt: 'Fale nieregularne w części odprowadzeń, a przez nie w swoim rytmie przechodzą prawidłowe QRS. Pacjent jest w dobrym stanie.',
  vfDrobne: 'Chaotyczne fale o małej amplitudzie (poniżej ok. 2 mm), bez QRS. Sprawdź wzmocnienie i drugie odprowadzenie, zanim uznasz to za asystolię.',
  tca: 'QRS powyżej 100 ms, końcowe R w aVR powyżej 3 mm i szerokie S w I oraz aVL, zwykle z tachykardią zatokową.',
  sinusoida: 'Bardzo szerokie QRS przechodzą płynnie w T, a całość wygląda jak sinusoida. Bez P. Stan tuż przed zatrzymaniem krążenia.',
  stymV: 'Przed każdym zespołem QRS wąska, pionowa iglica stymulatora, a QRS jest szeroki (≥120 ms), zwykle o morfologii LBBB z osią w lewo przy elektrodzie w koniuszku prawej komory. ST i T przeciwne do QRS – to zmiany wtórne.',
  stymDDD: 'Załamek P, po nim po stałym odstępie iglica komorowa i szeroki QRS. Stymulator „śledzi” przedsionki – częstość komór idzie za rytmem zatokowym.',
  brakWych: 'Iglica stymulatora, po której nie ma zespołu QRS ani T (choć mięsień nie jest w okresie refrakcji). Przy zależności od stymulatora daje pauzy i bradykardię.',
  brakDet: 'Stymulator nie „widzi” własnych pobudzeń: iglice padają w stałych odstępach niezależnie od własnych QRS, także na QRS albo na załamek T. Iglica na T może wywołać VT/VF.',
  zamianaRL: 'W odprowadzeniu I ujemne P, QRS i T, aVR wygląda jak zwykłe aVL (często dodatni QRS), a w odprowadzeniach przedsercowych zapis prawidłowy z normalną progresją R. Zamienione elektrody prawej i lewej ręki – popraw i powtórz zapis.',
  dekstro: 'W I ujemne P, QRS i T jak przy zamianie elektrod, ale w przedsercowych R maleje od V1 do V6 (odwrócona progresja). Elektrody V po prawej stronie klatki dają obraz prawidłowy.',
  wczRepol: 'Drobne zazębienie albo „haczyk” na końcu QRS (punkt J), najczęściej w V3–V5, z niewielkim – zwykle do 2 mm – wklęsłym uniesieniem ST i wysokim T. Bez zmian przeciwstawnych i bez obniżenia PR. Typowo u młodych, zdrowych osób.',
  brugada: 'Łukowate uniesienie ST o co najmniej 2 mm w V1–V2, przechodzące w ujemne T.',
  helmet: 'QRS zlewa się z uniesionym ST w jeden trójkątny kształt, punkt J jest zatarty. Spotykany w ciężkim stanie ogólnym, nie jest swoisty dla zawału.',
  stUp: 'Punkt J co najmniej 1 mm nad linią izoelektryczną w dwóch sąsiednich odprowadzeniach. W V2–V3 próg to 2 mm u mężczyzn od 40 r.ż., 2,5 mm u młodszych i 1,5 mm u kobiet.',
  stDn: 'Poziome albo skośne w dół obniżenie ST o co najmniej 0,5 mm w dwóch sąsiednich odprowadzeniach.',
  perikard: 'Rozlane, wklęsłe uniesienie ST w wielu ścianach naraz i obniżenie PR, bez zmian przeciwstawnych poza aVR.',
  tNeg: 'Ujemne T tam, gdzie QRS jest dodatni. W aVR to norma, w III i V1 bywa normą.',
  szpicz: 'Wąskie, wysokie, symetryczne T z ostrym szczytem, jak namiot.',
  hiper: 'Wysokie T szerokie u podstawy nad ścianą, w której zaczyna się zawał, często zanim uniesie się ST.',
  plaskie: 'Załamki T niskie, ledwo odróżnialne od linii izoelektrycznej.',
  U: 'Mały garb po załamku T, najlepiej widoczny w V2–V3.',
  qtDl: 'QTc powyżej 450 ms u mężczyzn i 460 ms u kobiet. Na oko: T kończy się dalej niż w połowie RR, ale tylko przy częstości ok. 60–90/min. QTc powyżej 500 ms to wysokie ryzyko torsade de pointes.',
};

export function jakTekst(c: { id: string; k: { leads: string[] } }, g?: GenerateResult): string {
  const e = (g?.EX.ecg ?? {}) as Record<string, unknown>;
  const hr = g?.key.klucz.hr;
  if (c.id === 'zatokowy' && g) {
    const ids = new Set(cechyZapisu(g).jest.map((x) => x.id));
    if (['wenck', 'mob2', '21', 'av3'].some((x) => ids.has(x)))
      return 'Dodatni załamek P w II, ujemny w aVR, P pojawiają się miarowo (stałe PP). Nie każde P przechodzi do komór – to sprawa bloku AV, nie rytmu.';
    if (ids.has('pPlaskie')) return 'Załamki P są niskie, ledwo widoczne, ale obecne przed każdym QRS ze stałym PR. Przy dalszym narastaniu przyczyny mogą zniknąć.';
  }
  if (c.id === 'sa' && e.sa === 'wenckebach')
    return 'Pauza bez P i bez QRS. Przed nią odstępy PP stopniowo się skracają, a sama pauza jest krótsza niż dwa PP (blok zatokowo-przedsionkowy typu I).';
  if (c.id === 'sa' && e.sa === 'arrest')
    return 'Nagła pauza bez P i bez QRS, która nie jest wielokrotnością podstawowego PP – to zahamowanie zatokowe. Przy bloku SA typu II pauza trwałaby dokładnie dwa (albo więcej) odstępy PP.';
  if (c.id === 'qtDl' && hr != null && (hr < 60 || hr > 90))
    return `QTc powyżej 450 ms u mężczyzn i 460 ms u kobiet. Przy częstości ${hr}/min ocena na oko zawodzi – licz QTc ze wzoru.`;
  if (c.id === 'lvh' && g && (g.key.klucz.osDeg ?? 0) < -45)
    return 'Przy bloku przedniej wiązki (oś skręcona w lewo) kryterium Sokolowa bywa fałszywie ujemne – przerost potwierdza tu Cornell: R w aVL + S w V3 powyżej 28 mm u mężczyzn i 20 mm u kobiet.';
  if (c.id === 'stUp' && c.k.leads.length === 1 && c.k.leads[0] === 'aVR')
    return 'Tu tylko w aVR, i to jest wyjątek od reguły dwóch sąsiednich odprowadzeń: uniesienie ST w aVR (od 1 mm) razem z rozlanym obniżeniem ST w wielu odprowadzeniach sugeruje zwężenie pnia lewej tętnicy wieńcowej albo chorobę wielonaczyniową.';
  return JAK[c.id] ?? '';
}

export function nieTu(id: string, g: GenerateResult): string {
  const K = g.key.klucz;
  const qrs = g.M.qrs;
  const pr = K.pr;
  const hr = K.hr;
  const jest = new Set(cechyZapisu(g).jest.map((c) => c.id));
  const kryt = JAK[id] ? ' Kryterium: ' + JAK[id] : '';
  const zrodlo = SZEROKI.filter((x) => jest.has(x)).map((x) => NAZWA[x]);
  if (id === 'sa' && (jest.has('asystolia') || jest.has('av3')) && K.ha) return `Załamki P idą miarowo, ok. ${K.ha}/min, bez przerw – węzeł zatokowy działa. Brakuje tylko QRS, czyli pobudzenie nie dochodzi do komór.`;
  if (['szerQRS', 'LBBB', 'RBBB', 'vt'].includes(id) && qrs != null) {
    if (qrs < 120) return `QRS trwa tu ${qrs} ms, a do tego potrzeba co najmniej 120 ms.`;
    if (id !== 'szerQRS') {
      const skad = zrodlo.length ? ` Szerokość wynika tu z ${zrodlo.join(' i ')}.` : '';
      return `QRS jest szeroki (${qrs} ms), ale kształt nie pasuje.${skad}${kryt}`;
    }
  }
  if (id === 'iRBBB' && jest.has('RBBB')) return `To pełny blok prawej odnogi: rSR' w V1 przy QRS ${qrs ?? '≥120'} ms.`;
  if (id === 'iRBBB' && qrs != null && qrs >= 120) return `QRS trwa ${qrs} ms, a niepełny blok prawej odnogi ma QRS poniżej 120 ms i rSR' w V1.`;
  if (id === 'iRBBB' && qrs != null) return `Nie widać rSR' w V1. QRS trwa ${qrs} ms.`;
  if (id === 'av1' && pr != null && pr <= 200) return `PR ma tu ${pr} ms, a blok I stopnia zaczyna się powyżej 200 ms.`;
  if (id === 'WPW' && pr != null && pr >= 120) return `PR ma tu ${pr} ms i nie ma fali delta na początku QRS.`;
  if (id === 'czestNorm' && hr != null && (hr < 60 || hr > 100)) return `Komory biją ${hr}/min, poza zakresem 60–100/min.`;
  if (id === 'prNorm' && ['wenck', 'mob2', '21', 'av3'].some((x) => jest.has(x))) return 'PR nie jest stały, a nie każde P przechodzi do komór – to blok AV.';
  if (id === 'prNorm' && pr != null) return pr > 200 ? `PR ma tu ${pr} ms, czyli ponad 200 ms.` : `PR ma tu ${pr} ms, czyli mniej niż 120 ms.`;
  if (id === 'qrsWaski' && qrs != null) return `QRS trwa tu ${qrs} ms, czyli co najmniej 120 ms.`;
  if (id === 'osPosr' && K.osDeg != null) return `Oś QRS to ok. ${K.osDeg}°, poza zakresem od −30° do +90°.`;
  if (id === 'bradykardia' && hr != null && hr >= 60) return `Komory biją ${hr}/min, a bradykardia to mniej niż 60/min.`;
  if (id === 'tachykardia' && hr != null && hr <= 100) return `Komory biją ${hr}/min, a tachykardia to więcej niż 100/min.`;
  const blokAV = ['wenck', 'mob2', '21', 'av3'].some((x) => jest.has(x));
  if (['af', 'flutter', 'wezlowy', 'svt'].includes(id) && jest.has('zatokowy') && blokAV)
    return 'Załamki P są widoczne i biją miarowo z węzła zatokowego. Wolną albo nieregularną czynność komór tłumaczy blok AV, a nie inny rytm.';
  if (['af', 'flutter', 'wezlowy', 'svt'].includes(id) && jest.has('zatokowy') && (jest.has('pac') || jest.has('pvc')))
    return 'Rytm podstawowy jest zatokowy: przed QRS jest P o stałym kształcie. Nieregularność wynika tylko z pobudzeń przedwczesnych.';
  if (['af', 'flutter', 'wezlowy', 'svt'].includes(id) && jest.has('zatokowy') && jest.has('pPlaskie'))
    return 'P jest spłaszczone, ale widoczne przed każdym QRS ze stałym PR. To rytm zatokowy.';
  if (['af', 'flutter', 'wezlowy', 'svt'].includes(id) && jest.has('zatokowy') && !jest.has('sa')) return 'Przed każdym QRS jest prawidłowy załamek P, a odstępy RR są równe. To rytm zatokowy.';
  if (['wenck', 'mob2', '21', 'av3'].includes(id) && pr != null && !['wenck', 'mob2', '21', 'av3'].some((x) => jest.has(x)))
    return `Każde P przechodzi do komór, a PR jest stały (${pr} ms).`;
  return 'W tym zapisie tego obrazu nie ma. Kryterium: ' + (JAK[id] ?? '');
}
