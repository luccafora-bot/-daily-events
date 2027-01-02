"use strict";

const TIME_ZONE = "Europe/Rome";
const MONTH_NAMES = [
  "Prima Luna", "Seconda Luna", "Terza Luna", "Quarta Luna",
  "Quinta Luna", "Sesta Luna", "Settima Luna", "Ottava Luna",
  "Nona Luna", "Decima Luna", "Decimoprima Luna", "Decimoseconda Luna",
  "Decimoterza Luna"
];
const LUNAR_SUBTITLES = {1:"Martius (etr. Velcinatus)",2:"Aprilis (etr. Cabreas)",3:"Maius (etr. Ampiles)",4:"Iunius (etr. Aclus)",5:"Quintilis (etr. Traneus)",6:"Sextilis (etr. Hermius)",7:"September (etr. Celius)",8:"October (etr. Chosfer)",9:"November",10:"December",11:"Ianuarius",12:"Februarius",13:"Mercedonius"};

const EQUINOX_TERMS = [
  [485,324.96,1934.136],[203,337.23,32964.467],
  [199,342.08,20.186],[182,27.85,445267.112],
  [156,73.14,45036.886],[136,171.52,22518.443],
  [77,222.54,65928.934],[74,296.72,3034.906],
  [70,243.58,9037.513],[58,119.81,33718.147],
  [52,297.17,150.678],[50,21.02,2281.226],
  [45,247.54,29929.562],[44,325.15,31555.956],
  [29,60.93,4443.417],[18,155.12,67555.328],
  [17,288.79,4562.452],[16,198.04,62894.029],
  [14,199.76,31436.921],[12,95.39,14577.848],
  [12,287.11,31931.756],[12,320.81,34777.259],
  [9,227.73,1222.114],[8,15.45,16859.074]
];

const rad = degrees => degrees * Math.PI / 180;
const sinDeg = degrees => Math.sin(rad(degrees));

function deltaTSeconds(year) {
  const t = year - 2000;
  if (year < 2005) return 63.86 + 0.3345 * t - 0.060374 * t*t + 0.0017275*t**3;
  if (year < 2050) return 62.92 + 0.32217*t + 0.005589*t*t;
  if (year < 2150) return -20 + 32 * Math.pow((year - 1820) / 100, 2) - 0.5628 * (2150 - year);
  const u = (year - 1820) / 100;
  return -20 + 32 * u*u;
}

// March equinox, Meeus, Astronomical Algorithms, chapter 27.
// Returns Julian Ephemeris Day (Terrestrial Time).
function marchEquinoxJDE(year) {
  const y = (year - 2000) / 1000;
  const base = 2451623.80984 + 365242.37404*y + 0.05169*y*y
    - 0.00411*y**3 - 0.00057*y**4;
  const t = (year - 2000) / 1000;
  const w = 35999.373*t - 2.47;
  const lambda = 1 + 0.0334*Math.cos(rad(w)) + 0.0007*Math.cos(rad(2*w));
  const periodic = EQUINOX_TERMS.reduce((sum, term) =>
    sum + term[0] * Math.cos(rad(term[1] + term[2]*t)), 0);
  return base + lambda * periodic / 100000;
}

function jdeToUtcDate(jde, approximateYear) {
  const utcJd = jde - deltaTSeconds(approximateYear) / 86400;
  return new Date((utcJd - 2440587.5) * 86400000);
}

// True new moon (conjunction), Meeus, Astronomical Algorithms, chapter 49.
// k is an integer for a new moon; result is Julian Ephemeris Day (TT).
function newMoonJDE(k) {
  const T = k / 1236.85;
  const T2 = T*T, T3 = T2*T, T4 = T3*T;
  const E = 1 - 0.002516*T - 0.0000074*T2;
  const M = 2.5534 + 29.10535670*k - 0.0000014*T2 - 0.00000011*T3;
  const Mp = 201.5643 + 385.81693528*k + 0.0107582*T2 + 0.00001238*T3 - 0.000000058*T4;
  const F = 160.7108 + 390.67050284*k - 0.0016118*T2 - 0.00000227*T3 + 0.000000011*T4;
  const omega = 124.7746 - 1.56375588*k + 0.0020672*T2 + 0.00000215*T3;

  let correction =
    -0.40720*sinDeg(Mp) + 0.17241*E*sinDeg(M) +
    0.01608*sinDeg(2*Mp) + 0.01039*sinDeg(2*F) +
    0.00739*E*sinDeg(Mp-M) - 0.00514*E*sinDeg(Mp+M) +
    0.00208*E*E*sinDeg(2*M) - 0.00111*sinDeg(Mp-2*F) -
    0.00057*sinDeg(Mp+2*F) + 0.00056*E*sinDeg(2*Mp+M) -
    0.00042*sinDeg(3*Mp) + 0.00042*E*sinDeg(M+2*F) +
    0.00038*E*sinDeg(M-2*F) - 0.00024*E*sinDeg(2*Mp-M) -
    0.00017*sinDeg(omega) - 0.00007*sinDeg(Mp+2*M) +
    0.00004*sinDeg(2*Mp-2*F) + 0.00004*sinDeg(3*M) +
    0.00003*sinDeg(Mp+M-2*F) + 0.00003*sinDeg(2*Mp+2*F) -
    0.00003*sinDeg(Mp+M+2*F) + 0.00003*sinDeg(Mp-M+2*F) -
    0.00002*sinDeg(Mp-M-2*F) - 0.00002*sinDeg(3*Mp+M) +
    0.00002*sinDeg(4*Mp);

  const extra = [
    [299.77,0.107408,-0.009173,0.000325],
    [251.88,0.016321,0,0.000165],
    [251.83,26.651886,0,0.000164],
    [349.42,36.412478,0,0.000126],
    [84.66,18.206239,0,0.000110],
    [141.74,53.303771,0,0.000062],
    [207.14,2.453732,0,0.000060],
    [154.84,7.306860,0,0.000056],
    [34.52,27.261239,0,0.000047],
    [207.19,0.121824,0,0.000042],
    [291.34,1.844379,0,0.000040],
    [161.72,24.198154,0,0.000037],
    [239.56,25.513099,0,0.000035],
    [331.55,3.592518,0,0.000023]
  ];
  for (const [a,b,c,amplitude] of extra) {
    correction += amplitude * sinDeg(a + b*k + c*T2);
  }

  return 2451550.09766 + 29.530588861*k + 0.00015437*T2
    - 0.000000150*T3 + 0.00000000073*T4 + correction;
}

function zonedDateKey(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const get = type => parts.find(part => part.type === type).value;
  return get("year") + "-" + get("month") + "-" + get("day");
}

function dateAtZurichMidnight(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month-1, day, 12));
}

function conjunctionsNear(year) {
  const list = [];
  // Serve coprire anche l'equinozio precedente, non solo l'anno corrente.
  const firstK = Math.floor((year - 2000) * 12.3685) - 18;
  const lastK = firstK + 42;
  for (let k = firstK; k <= lastK; k++) {
    const jde = newMoonJDE(k);
    const date = jdeToUtcDate(jde, year);
    list.push({ date, key: zonedDateKey(date) });
  }
  return list.sort((a,b) => a.date - b.date);
}

function getLunarYearInfo(today) {
  const year = Number(new Intl.DateTimeFormat("en", { timeZone: TIME_ZONE, year: "numeric" }).format(today));
  const todayKey = zonedDateKey(today);
  const equinox = jdeToUtcDate(marchEquinoxJDE(year), year);
  const equinoxKey = zonedDateKey(equinox);
  const moons = conjunctionsNear(year);
  const currentAnchor = moons.findIndex(moon => moon.key >= equinoxKey);
  const previousEquinox = jdeToUtcDate(marchEquinoxJDE(year - 1), year - 1);
  const previousEquinoxKey = zonedDateKey(previousEquinox);
  const previousAnchor = moons.findIndex(moon => moon.key >= previousEquinoxKey);
  if (previousAnchor < 1 || currentAnchor <= previousAnchor) {
    throw new Error("Impossibile individuare i noviluni di riferimento degli equinozi.");
  }

  let endingIndex;
  let lunarIndex;
  if (todayKey < equinoxKey) {
    // Prima dell'equinozio: numerazione progressiva dall'ancora dell'equinozio precedente.
    endingIndex = moons.findIndex((moon, index) => index > previousAnchor && moon.key >= todayKey && moon.key < equinoxKey);
    if (endingIndex < 0) endingIndex = currentAnchor;
    lunarIndex = endingIndex - previousAnchor + 1;
    // La Luna che segue l'undicesima è la Tredicesima soltanto se termina prima dell'equinozio.
    if (endingIndex >= currentAnchor) lunarIndex = 1;
  } else {
    // Dal giorno dell'equinozio: la Luna che termina al primo novilunio coincidente o successivo è la Prima.
    endingIndex = moons.findIndex((moon, index) => index >= currentAnchor && moon.key >= todayKey);
    if (endingIndex < 0) throw new Error("Impossibile individuare la fine della Luna corrente.");
    lunarIndex = endingIndex - currentAnchor + 1;
  }

  const ending = moons[endingIndex];
  const previousMoon = moons[endingIndex - 1];
  // Istanti astronomici delle quattro fasi principali (US Naval Observatory, UTC).
  // Convertiamo ogni istante nel giorno civile di Roma prima di assegnare il simbolo.
  const phaseMoments = [["2026-01-03T10:03Z",4],["2026-01-10T15:48Z",6],["2026-01-18T19:52Z",8],["2026-01-26T04:47Z",2],["2026-02-01T22:09Z",4],["2026-02-09T12:43Z",6],["2026-02-17T12:01Z",8],["2026-02-24T12:27Z",2],["2026-03-03T11:38Z",4],["2026-03-11T09:38Z",6],["2026-03-19T01:23Z",8],["2026-03-25T19:18Z",2],["2026-04-02T02:12Z",4],["2026-04-10T04:51Z",6],["2026-04-17T11:52Z",8],["2026-04-24T02:32Z",2],["2026-05-01T17:23Z",4],["2026-05-09T21:10Z",6],["2026-05-16T20:01Z",8],["2026-05-23T11:11Z",2],["2026-05-31T08:45Z",4],["2026-06-08T10:00Z",6],["2026-06-15T02:54Z",8],["2026-06-21T21:55Z",2],["2026-06-29T23:56Z",4],["2026-07-07T19:29Z",6],["2026-07-14T09:43Z",8],["2026-07-21T11:05Z",2],["2026-07-29T14:36Z",4],["2026-08-06T02:21Z",6],["2026-08-12T17:37Z",8],["2026-08-20T02:46Z",2],["2026-08-28T04:18Z",4],["2026-09-04T07:51Z",6],["2026-09-11T03:27Z",8],["2026-09-18T20:44Z",2],["2026-09-26T16:49Z",4],["2026-10-03T13:25Z",6],["2026-10-10T15:50Z",8],["2026-10-18T16:12Z",2],["2026-10-26T04:12Z",4],["2026-11-01T20:28Z",6],["2026-11-09T07:02Z",8],["2026-11-17T11:48Z",2],["2026-11-24T14:53Z",4],["2026-12-01T06:08Z",6],["2026-12-09T00:52Z",8],["2026-12-17T05:42Z",2],["2026-12-24T01:28Z",4],["2026-12-30T18:59Z",6],["2027-01-07T20:24Z",8],["2027-01-15T20:34Z",2],["2027-01-22T12:17Z",4],["2027-01-29T10:55Z",6],["2027-02-06T15:56Z",8],["2027-02-14T07:58Z",2],["2027-02-20T23:23Z",4],["2027-02-28T05:16Z",6],["2027-03-08T09:29Z",8],["2027-03-15T16:25Z",2],["2027-03-22T10:44Z",4],["2027-03-30T00:54Z",6],["2027-04-06T23:51Z",8],["2027-04-13T22:56Z",2],["2027-04-20T22:27Z",4],["2027-04-28T20:18Z",6],["2027-05-06T10:58Z",8],["2027-05-13T04:44Z",2],["2027-05-20T10:59Z",4],["2027-05-28T13:58Z",6],["2027-06-04T19:40Z",8],["2027-06-11T10:56Z",2],["2027-06-19T00:44Z",4],["2027-06-27T04:54Z",6],["2027-07-04T03:02Z",8],["2027-07-10T18:39Z",2],["2027-07-18T15:45Z",4],["2027-07-26T16:55Z",6],["2027-08-02T10:05Z",8],["2027-08-09T04:54Z",2],["2027-08-17T07:29Z",4],["2027-08-25T02:27Z",6],["2027-08-31T17:41Z",8],["2027-09-07T18:31Z",2],["2027-09-15T23:03Z",4],["2027-09-23T10:20Z",6],["2027-09-30T02:36Z",8],["2027-10-07T11:47Z",2],["2027-10-15T13:47Z",4],["2027-10-22T17:29Z",6],["2027-10-29T13:36Z",8],["2027-11-06T08:00Z",2],["2027-11-14T03:26Z",4],["2027-11-21T00:48Z",6],["2027-11-28T03:24Z",8],["2027-12-06T05:22Z",2],["2027-12-13T16:09Z",4],["2027-12-20T09:11Z",6],["2027-12-27T20:12Z",8],["2028-01-05T01:40Z",2]].map(([utc, phase]) => ({
    instant: Date.parse(utc),
    date: zonedDateKey(new Date(utc)),
    phase
  }));
  const phasesToday = phaseMoments.find(item => item.date === todayKey);
  const previousPhase = phaseMoments.filter(item => item.date < todayKey).at(-1);
  let phase;
  if (phasesToday) {
    phase = phasesToday.phase;
  } else if (previousPhase) {
    phase = previousPhase.phase === 8 ? 1
      : previousPhase.phase === 2 ? 3
      : previousPhase.phase === 4 ? 5 : 7;
  } else {
    phase = 7;
  }
  return {
    index: lunarIndex,
    phase,
    start: { date: parseEventDate(addDaysToKey(previousMoon.key, 1)), key: addDaysToKey(previousMoon.key, 1) },
    end: ending
  };
}
function formatGregorianDate(date) {
  return new Intl.DateTimeFormat("it-CH", {
    timeZone: TIME_ZONE, day: "numeric", month: "long", year: "numeric"
  }).format(date);
}

function formatWeekday(date) {
  const weekday = new Intl.DateTimeFormat("it-IT", { timeZone: TIME_ZONE, weekday: "long" }).format(date).toLowerCase();
  const names = {
    lunedì: ["☽", "lunedì"],
    martedì: ["♂", "martedì"],
    mercoledì: ["☿", "mercoledì"],
    giovedì: ["♃", "giovedì"],
    venerdì: ["♀", "venerdì"],
    sabato: ["♄", "saturdì"],
    domenica: ["☉", "soledì"]
  };
  return names[weekday] || ["", weekday];
}

function toRoman(number) {
  const values = [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
  let n = Math.max(1, Math.floor(number)), result = "";
  for (const [value, numeral] of values) while (n >= value) { result += numeral; n -= value; }
  return result;
}
function lunarDayNumber(todayKey, startKey) {
  return Math.max(1, Math.round((parseEventDate(todayKey) - parseEventDate(startKey)) / 86400000) + 1);
}
function renderLunarAnnouncement(lunar, events) {
  const todayKey = zonedDateKey(window.currentCalendarDate || new Date());
  const endKey = lunar.end ? addDaysToKey(lunar.end.key, 1) : "9999-12-31";
  const cycleEvents = events.filter(event => event.date >= lunar.start.key && event.date < endKey);

  // Annuncio del pontefice: soltanto nel giorno delle Kalendae.
  const pontiffSection = document.getElementById("lunar-announcement");
  const pontiffList = document.getElementById("lunar-events");
  const isKalendae = events.some(event =>
    event.category === "Calendario romano" &&
    event.title === "Kalendæ" &&
    event.date === todayKey
  );
  pontiffSection.hidden = !isKalendae;
  if (isKalendae) {
    document.getElementById("juno-blessing").textContent =
      "Dalla Curia Calabra il pontefice annuncia gli eventi di questa nuova Luna:";
    pontiffList.replaceChildren();
    cycleEvents.forEach(event => {
      const item = document.createElement("p");
      item.className = "lunar-event";
      const date = document.createElement("strong");
      date.textContent = (event.endDate ? formatEventDate(event.date) + " – " + formatEventDate(event.endDate) : formatEventDate(event.date)) + (event.time ? " · " + event.time : "");
      const title = document.createElement("span");
      title.textContent = event.title;
      item.append(date, title);
      pontiffList.append(item);
    });
  }

  // Annuncio del Re dei Sacra: al primo quarto.
  const sacraSection = document.getElementById("sacra-announcement");
  const sacraList = document.getElementById("sacra-events");
  const isFirstQuarter = events.some(event =>
    event.category === "Fase lunare" &&
    event.title.trim().toLocaleLowerCase("it") === "nonæ" &&
    event.date === todayKey
  );
  sacraSection.hidden = !isFirstQuarter;
  if (isFirstQuarter) {
    sacraList.replaceChildren();
    cycleEvents.filter(event => event.date >= todayKey).forEach(event => {
      const item = document.createElement("p");
      item.className = "lunar-event";
      const date = document.createElement("strong");
      date.textContent = (event.endDate ? formatEventDate(event.date) + " – " + formatEventDate(event.endDate) : formatEventDate(event.date)) + (event.time ? " · " + event.time : "");
      const title = document.createElement("span");
      title.textContent = event.title;
      item.append(date, title);
      sacraList.append(item);
    });
  }
  // Annuncio del Curio Maximus: esclusivamente alle Nonae della Dodicesima Luna.
  let curioSection = document.getElementById("curio-announcement");
  if (!curioSection) {
    curioSection = document.createElement("section");
    curioSection.id = "curio-announcement";
    curioSection.className = "lunar-announcement sacra-announcement";
    curioSection.innerHTML = '<div class="pontifex-figure rex-figure"><img src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 240 180%22%3E%3Crect width=%22240%22 height=%22180%22 fill=%22%23eee8d9%22/%3E%3Cpath d=%22M55 50h130v15H55zM70 65h100v105H70z%22 fill=%22%23b8a98d%22 stroke=%22%23514238%22 stroke-width=%224%22/%3E%3Cpath d=%22M90 110q30-50 60 0v30H90z%22 fill=%22%23d5b56c%22/%3E%3C/svg%3E" alt="Curio Massimo presso un altare di Fornax"></div><div class="announcement-copy"><p class="eyebrow">ANNUNCIO DEL CURIO MAXIMUS</p><h2 id="curio-title">Fornacalia</h2><p id="curio-text" class="juno-blessing"></p></div>';
    const sacra = document.getElementById("sacra-announcement");
    sacra.insertAdjacentElement("afterend", curioSection);
  }
  const curioTitle = document.getElementById("curio-title");
  const curioText = document.getElementById("curio-text");
  const isTwelfthNonae = events.some(event => {
    const title = event.title.trim().toLocaleLowerCase("it");
    return event.category === "Fase lunare" &&
      (title === "nonæ" || title === "nonae" || title === "nona") &&
      event.date === todayKey &&
      getLunarYearInfo(parseEventDate(event.date)).index === 12;
  });
  curioSection.hidden = !isTwelfthNonae;
  if (isTwelfthNonae) {
    curioTitle.textContent = "Fornacalia";
    curioText.textContent = "Il curio massimo annuncia il momento di celebrare Fornax con offerte di farro. Ognuno si rivolga alla propria curia che deciderà il giorno esatto della celebrazione. Gli stolti come te che non sanno a quale curia appartengono, celebrino per ultimi durante i Quirinalia!";
  }

}
function formatFullGregorianDate(date) {
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: TIME_ZONE, day: "numeric", month: "long"
  }).format(date);
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat("it-CH", {
    timeZone: TIME_ZONE, day: "numeric", month: "long"
  }).format(date);
}

function addDaysToKey(dateKey, days) {
  const d = parseEventDate(dateKey); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0,10);
}

function parseEventDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

function formatEventDate(dateKey) {
  return new Intl.DateTimeFormat("it-CH", {
    timeZone: TIME_ZONE, day: "2-digit", month: "short", year: "numeric"
  }).format(parseEventDate(dateKey));
}

function createMemorialIntervention(kind, feralia = false, firstDay = false) {
  const section = document.createElement("section");
  section.className = "ritual-intervention memorial-intervention";
  const figure = document.createElement("div");
  figure.className = "ritual-figure";
  const image = document.createElement("img");
  const copy = document.createElement("div");
  const heading = document.createElement("h4");
  const paragraph = document.createElement("p");
  if (kind === "parentalia") {
    image.src = "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20520%20300%22%3E%3Crect%20width%3D%22520%22%20height%3D%22300%22%20fill%3D%22%23d8d0bd%22%2F%3E%3Cpath%20d%3D%22M0%20245Q120%20215%20260%20245T520%20240V300H0Z%22%20fill%3D%22%2366734d%22%2F%3E%3Cg%20fill%3D%22%23c9b99b%22%20stroke%3D%22%23594c3b%22%20stroke-width%3D%225%22%3E%3Cpath%20d%3D%22M35%2090h150v25H35zM45%20115h130v135H45zM25%20250h170v22H25zM330%2065h150v25H330zM340%2090h130v160H340zM320%20250h170v22H320z%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%235c3c61%22%20stroke-width%3D%2212%22%3E%3Cpath%20d%3D%22M25%2075q80-85%20165%200M320%2055q85-90%20180%200%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22%2375417d%22%3E%3Ccircle%20cx%3D%2245%22%20cy%3D%2252%22%20r%3D%2212%22%2F%3E%3Ccircle%20cx%3D%2272%22%20cy%3D%2231%22%20r%3D%2213%22%2F%3E%3Ccircle%20cx%3D%22103%22%20cy%3D%2225%22%20r%3D%2212%22%2F%3E%3Ccircle%20cx%3D%22145%22%20cy%3D%2234%22%20r%3D%2213%22%2F%3E%3Ccircle%20cx%3D%22175%22%20cy%3D%2260%22%20r%3D%2212%22%2F%3E%3Ccircle%20cx%3D%22345%22%20cy%3D%2230%22%20r%3D%2212%22%2F%3E%3Ccircle%20cx%3D%22378%22%20cy%3D%2212%22%20r%3D%2213%22%2F%3E%3Ccircle%20cx%3D%22420%22%20cy%3D%2214%22%20r%3D%2212%22%2F%3E%3Ccircle%20cx%3D%22463%22%20cy%3D%2234%22%20r%3D%2213%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";
    image.alt = "Altari funerari ornati con ghirlande e fiori viola";
    heading.textContent = feralia ? "Feralia" : "Diis Manibus";
    paragraph.textContent = feralia
      ? "Con un rito pubblico si ammansiscono i mani insoddisfatti e si invoca Tacita perché li riconduca nel Sottomondo. I templi restano chiusi, i fuochi e le fiaccole spente, non si eseguono altri riti che quelli prescritti, non si ostentano le cariche pubbliche. Alcune donne si riuniscono presso la tana di un topo a masticare fave nere e ubriacarsi in cerchio perché Tacita dissipi le malelingue."
      : (firstDay ? "Presso la tomba di Tarpeia, una vestale celebra il rito per gli antenati comuni dell'Urbe. " : "") + "Le famiglie portano offerte di pane, sale, vino e fiori ai mani dei loro defunti e antenati.";
  } else {
    image.src = "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20520%20300%22%3E%3Crect%20width%3D%22520%22%20height%3D%22300%22%20fill%3D%22%23e9dfc9%22%2F%3E%3Cpath%20d%3D%22M0%20225h520v75H0z%22%20fill%3D%22%236b4530%22%2F%3E%3Cpath%20d%3D%22M25%20160h470v28H25z%22%20fill%3D%22%23a77c4d%22%2F%3E%3Cpath%20d%3D%22M55%20188v92M465%20188v92%22%20stroke%3D%22%23704b30%22%20stroke-width%3D%2216%22%2F%3E%3Cellipse%20cx%3D%22260%22%20cy%3D%22140%22%20rx%3D%2275%22%20ry%3D%2230%22%20fill%3D%22%23d9ad65%22%20stroke%3D%22%239b6937%22%20stroke-width%3D%224%22%2F%3E%3Cg%20fill%3D%22%236b273e%22%3E%3Ccircle%20cx%3D%22100%22%20cy%3D%22137%22%20r%3D%2218%22%2F%3E%3Ccircle%20cx%3D%22125%22%20cy%3D%22125%22%20r%3D%2218%22%2F%3E%3Ccircle%20cx%3D%22145%22%20cy%3D%22140%22%20r%3D%2218%22%2F%3E%3Ccircle%20cx%3D%22310%22%20cy%3D%22140%22%20r%3D%2218%22%2F%3E%3Ccircle%20cx%3D%22335%22%20cy%3D%22126%22%20r%3D%2218%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";
    image.alt = "Tavola imbandita per una riunione familiare";
    heading.textContent = "Concordia intra familia";
    paragraph.textContent = "Le famiglie cercano di appianare i contrasti interni. Si fanno regali ai parenti vivi e offerte ai Lari familiari.";
  }
  figure.append(image);
  copy.append(heading, paragraph);
  section.append(figure, copy);
  return section;
}

function createRitualIntervention(kind) {
  const intervention = document.createElement("section");
  intervention.className = "ritual-intervention " + (kind === "flamen" ? "flamen-intervention" : "reges-intervention");
  const figure = document.createElement("div");
  figure.className = "ritual-figure";
  const image = document.createElement("img");
  const ritualImages = {
    flamen: { src: "flamine-diale.png", alt: "Flamine diale con montone sacrificale" },
    reges: { src: "reges.png", alt: "Re e Regina dei Sacra" },
    agonalia: { src: "rex.png", alt: "Re dei Sacra durante il rito degli Agonalia Ianuarias" },
    carmentale: { src: "flamine-carmentale.png", alt: "Flamine Carmentale" },
    carmentaleII: { src: "flamine-carmentale.png", alt: "Flamine Carmentale" },
    quirinal: { src: "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 240 180%22%3E%3Crect width=%22240%22 height=%22180%22 fill=%22%23eee8d9%22/%3E%3Cpath d=%22M70 45q50-35 100 0l-10 20H80z%22 fill=%22%23d8d0bd%22 stroke=%22%23514238%22 stroke-width=%223%22/%3E%3Cpath d=%22M80 65h80l15 100H65z%22 fill=%22%23f5efe3%22 stroke=%22%23514238%22 stroke-width=%223%22/%3E%3Cpath d=%22M90 85h60v70H90z%22 fill=%22%237b2430%22/%3E%3C/svg%3E", alt: "Flamine Quirinale in veste rituale" },
    vestales: { src: "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 240 180%22%3E%3Crect width=%22240%22 height=%22180%22 fill=%22%23eee8d9%22/%3E%3Cpath d=%22M30 60 Q60 20 90 60 L85 150 H35Z M105 55 Q135 15 165 55 L160 150 H110Z M180 60 Q210 20 230 60 L225 150 H185Z%22 fill=%22%23f5efe3%22 stroke=%22%23514238%22 stroke-width=%223%22/%3E%3C/svg%3E", alt: "Vestali presso il tempio di Vesta" },
    arvali: { src: "data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20360%20260%22%3E%3Crect%20width%3D%22360%22%20height%3D%22260%22%20fill%3D%22%23eee8d9%22%2F%3E%3Cg%20stroke%3D%22%23514238%22%20stroke-width%3D%223%22%3E%3Cpath%20fill%3D%22%23d8d0bd%22%20d%3D%22M45%2070q35-28%2070%200l-8%2018H53zM42%2090q38-12%2076%200l13%20118H31zM143%2060q37-28%2074%200l-8%2022h-58zM139%2083q42-12%2082%200l12%20125h-106zM253%2070q35-28%2070%200l-8%2018h-54zM249%2090q38-12%2076%200l13%20118h-102zM112%20176h138l18%2048H94z%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%237b2430%22%20stroke-width%3D%228%22%3E%3Cpath%20d%3D%22M72%2091l-12%20117M181%2084l-13%20124M283%2091l-12%20117%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%2358703d%22%20stroke-width%3D%225%22%3E%3Cpath%20d%3D%22M45%2044q20-28%2042%200m-18-8q-4-17-16-20m20%2020q8-18%2019-19M145%2037q20-28%2042%200m-18-8q-4-17-16-20m20%2020q8-18%2019-19M255%2044q20-28%2042%200m-18-8q-4-17-16-20m20%2020q8-18%2019-19%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M132%20177q48-35%2096%200%22%20fill%3D%22none%22%20stroke%3D%22%238b5a2b%22%20stroke-width%3D%226%22%2F%3E%3Cg%20fill%3D%22%23c89c42%22%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22157%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22192%22%20cy%3D%22145%22%20r%3D%224%22%2F%3E%3Ccircle%20cx%3D%22169%22%20cy%3D%22142%22%20r%3D%224%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E", alt: "Fratelli arvali durante il rito della semina" }
  };
  const ritualImage = ritualImages[kind] || ritualImages.agonalia;
  image.src = ritualImage.src;
  image.alt = ritualImage.alt;
  figure.append(image);
  const copy = document.createElement("div");
  const heading = document.createElement("h4");
  const paragraph = document.createElement("p");
  if (kind === "flamen") {
    heading.textContent = "Salve Iuppiter Lucetie!";
    paragraph.textContent = "Il flamine Diale ascende sulla sommità del Capitolio per immolare un montone bianco per Giove Ottimo Massimo.";
  } else if (kind === "agonalia") {
    heading.textContent = "Agone?";
    paragraph.textContent = "Nella Reggia, il Re dei Sacra immola un indomito montone nero per Ianus Bifrons. Un aruspice etrusco ne ispeziona il fegato.";
  } else if (kind === "carmentale") {
    heading.textContent = "Camena mihi insece versutum...";
    paragraph.textContent = "Il flamine Carmentale porta offerte di miele, latte e vino a Carmenta presso il sacello di lei sul Capitolio. Le Vestali attingono acqua purificatoria dal laghetto di Iuturna e lasciano offerte di fiori alla sorgente.";
  } else if (kind === "carmentaleII") {
    heading.textContent = "Antevorta e Postvorta!";
    paragraph.textContent = "Il flamine Carmentale rinnova le offerte di miele, latte e vino a Carmenta presso il sacello di lei sul Capitolio. Le signore di alto rango sfilano orgogliosamente per l'Urbe in risció (lat. carpenta).";
  } else if (kind === "arvali") {
    heading.textContent = "La semina del farro è fatta: festeggiamo!";
    paragraph.textContent = "Il flamine Cereale porta una scrofa gravida al tempio di Dia fuori porta, dove i fratelli arvali la immolano per Cerere e Tellus. Nei pagi sabini, una coppia di sacerdoti semoni esegue un simile rito propiziatorio.";
  } else if (kind === "vestales") {
    heading.textContent = "...gratare, Iliacis turaque pone focis.";
    paragraph.textContent = "Le vestali purificano la dispensa nel tempio di Vesta sul Palatino, dove sono custoditi i Penati Pubblici. Nelle dimore private, le famiglie offrono sale e farro ai propri Penati. Agli incroci stradali si lasciano fiori e ghirlande per i Lari.";
  } else {
    heading.textContent = "Intervento del Re e della Regina dei Sacra";
    paragraph.textContent = "Nella Reggia, la Regina dei Sacra immola una scrofa a Iuno Covella e il Re dei Sacra fa un'offerta di focacce di farro a Ianus Pater.";
  }
  copy.append(heading, paragraph);
  intervention.append(figure, copy);
  if (kind === "carmentale") {
    const audio = document.createElement("audio");
    audio.src = "moonlight_sonata_goccia.mp3";
    audio.preload = "auto";
    audio.setAttribute("aria-hidden", "true");
    intervention.append(audio);
    let attempted = false;
    const playAudio = () => {
      if (attempted) return;
      attempted = true;
      const playback = audio.play();
      if (playback && typeof playback.catch === "function") {
        playback.catch(() => {
          attempted = false;
          const retry = () => {
            if (attempted) return;
            attempted = true;
            audio.play().catch(() => { attempted = false; });
          };
          document.addEventListener("pointerdown", retry, { once: true });
          document.addEventListener("keydown", retry, { once: true });
        });
      }
    };
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          playAudio();
          observer.disconnect();
        }
      }, { threshold: 0.35 });
      observer.observe(intervention);
    } else {
      playAudio();
    }
  }
  return intervention;
}


const HARUSPICINA_RESPONSES = [
  { text: "Omnia bene evenient.", meaning: "Ogni cosa avrà buon esito.", favorable: true },
  { text: "Ianus favet.", meaning: "Giano è propizio.", favorable: true },
  { text: "Felix omen.", meaning: "Presagio fortunato.", favorable: true },
  { text: "Bona auspicia.", meaning: "Auspici favorevoli.", favorable: true },
  { text: "Spes est.", meaning: "Vi è speranza.", favorable: true },
  { text: "Pater bifrons favet.", meaning: "Il Padre bifronte è propizio.", favorable: true },
  { text: "Auspicia optima.", meaning: "Ottimi auspici.", favorable: true },
  { text: "Pax et prosperitas.", meaning: "Pace e prosperità.", favorable: true },
  { text: "Dii fausta portendunt.", meaning: "Gli dèi annunciano eventi favorevoli.", favorable: true },
  { text: "Cautio est.", meaning: "È necessaria cautela.", favorable: false },
  { text: "Impedimenta videntur.", meaning: "Si profilano ostacoli.", favorable: false },
  { text: "Malum omen.", meaning: "Presagio infausto.", favorable: false },
  { text: "Dies difficilis.", meaning: "Si prospetta una giornata difficile.", favorable: false }
];

function createLiverSketch(anomalous) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 320 220");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", anomalous ? "Schizzo di fegato ovino con anomalie" : "Schizzo di fegato ovino");
  const addPath = (d, fill, stroke, width) => {
    const el = document.createElementNS(ns, "path");
    el.setAttribute("d", d); el.setAttribute("fill", fill || "none");
    if (stroke) el.setAttribute("stroke", stroke);
    if (width) el.setAttribute("stroke-width", width);
    el.setAttribute("stroke-linecap", "round"); el.setAttribute("stroke-linejoin", "round");
    svg.append(el);
  };
  addPath("M42 112 C48 69 91 43 139 52 C165 28 220 38 247 64 C273 87 282 119 259 145 C240 166 207 166 181 158 C150 181 104 176 75 155 C54 141 38 132 42 112Z", "#a96f55", "#593d32", 4);
  ["M139 54 C130 79 130 111 143 151","M145 104 C176 86 207 79 248 86","M143 108 C113 99 86 105 60 121","M179 157 C193 132 207 111 230 96","M100 70 C117 81 126 94 132 111"].forEach(d => addPath(d,"none","#70483c",2.4));
  if (anomalous) {
    [["M84 88 C72 78 77 67 91 70 C103 73 103 86 94 93Z","#57352f"],["M190 61 C204 49 218 58 213 70 C208 81 195 77 190 61Z","#6b302c"],["M232 119 l13 -9 8 14 -13 10Z","#4e302d"],["M116 145 C105 135 111 124 123 128 C135 132 132 145 116 145Z","#59342f"]].forEach(([d,c])=>addPath(d,c));
    addPath("M162 69 l-8 15 11 8 -9 14 12 8 -8 15","none","#3f2926",4);
  }
  return svg;
}

function getDailyHaruspicyResponse() {
  const today = zonedDateKey(new Date());
  const key = "daily-events-haruspicy-" + today;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) {
      const index = Number(saved);
      if (Number.isInteger(index) && index >= 0 && index < HARUSPICINA_RESPONSES.length) return HARUSPICINA_RESPONSES[index];
    }
    const index = Math.floor(Math.random() * HARUSPICINA_RESPONSES.length);
    localStorage.setItem(key, String(index));
    return HARUSPICINA_RESPONSES[index];
  } catch (error) {
    if (!window.haruspicyFallback || window.haruspicyFallback.date !== today) {
      window.haruspicyFallback = { date: today, index: Math.floor(Math.random() * HARUSPICINA_RESPONSES.length) };
    }
    return HARUSPICINA_RESPONSES[window.haruspicyFallback.index];
  }
}

function openHaruspicyPopup() {
  let overlay = document.getElementById("haruspicy-modal");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "haruspicy-modal";
    overlay.className = "haruspicy-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "haruspicy-title");
    const panel = document.createElement("section");
    panel.className = "haruspicy-panel";
    const close = document.createElement("button");
    close.className = "haruspicy-close"; close.type = "button"; close.textContent = "×";
    close.setAttribute("aria-label", "Chiudi");
    close.addEventListener("click", () => overlay.remove());
    const heading = document.createElement("h2"); heading.id = "haruspicy-title"; heading.textContent = "Haruspicina";
    const intro = document.createElement("p"); intro.className = "haruspicy-intro"; intro.textContent = "Il responso delle viscere";
    const drawing = document.createElement("div"); drawing.className = "haruspicy-liver";
    const result = document.createElement("p"); result.className = "haruspicy-result";
    const translation = document.createElement("p"); translation.className = "haruspicy-translation";
    panel.append(close, heading, intro, drawing, result, translation);
    overlay.append(panel);
    overlay.addEventListener("click", event => { if (event.target === overlay) overlay.remove(); });
    document.body.append(overlay);
  }
  const response = getDailyHaruspicyResponse();
  overlay.querySelector(".haruspicy-panel").classList.toggle("unfavorable", !response.favorable);
  overlay.querySelector(".haruspicy-liver").replaceChildren(createLiverSketch(!response.favorable));
  overlay.querySelector(".haruspicy-result").textContent = response.text;
  overlay.querySelector(".haruspicy-translation").textContent = response.meaning;
  overlay.hidden = false;
}

function makeEventCard(event, upcoming = false) {
  const card = document.createElement("article");
  card.className = upcoming ? "upcoming-card" : "event-card";

  if (upcoming) {
    const when = document.createElement("div");
    when.className = "upcoming-when";
    when.textContent = (event.endDate ? formatEventDate(event.date) + " – " + formatEventDate(event.endDate) : formatEventDate(event.date)) + (event.time ? " · " + event.time : "");

    const details = document.createElement("div");
    const category = document.createElement("p");
    category.className = "upcoming-category";
    category.textContent = event.category || "EVENTO";
    const title = document.createElement("h3");
    title.textContent = event.title || "Evento senza titolo";
    details.append(category, title);

    if (event.description) {
      const description = document.createElement("p");
      description.className = "upcoming-description";
      description.textContent = event.description;
      details.append(description);
    }
    if (event.sourceUrl) {
      const source = document.createElement("a");
      source.className = "event-source";
      source.href = event.sourceUrl;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      source.textContent = "Fonte astronomica";
      details.append(source);
    }
    card.append(when, details);
    return card;
  }

  const category = document.createElement("p");
  category.className = "event-date";
  category.textContent = event.category || "EVENTO";
  const title = document.createElement("h3");
  title.textContent = event.title || "Evento senza titolo";
  card.append(category, title);
  if (event.description) {
    const description = document.createElement("p");
    description.textContent = event.description;
    card.append(description);
  }
  if (event.time) {
    const time = document.createElement("p");
    time.textContent = "Ora di Roma: " + event.time;
    card.append(time);
  }
  if (event.category === "Fase lunare" && event.title.trim() === "Eidus") {
    card.append(createRitualIntervention("flamen"));
    if (getLunarYearInfo(parseEventDate(event.date)).index === 12) {

    }
  } else if (event.title.trim() === "Parentalia") {
    const displayedDate = zonedDateKey(window.currentCalendarDate || new Date());
    const isFeralia = displayedDate === event.feraliaDate;
    const isFirstDay = displayedDate === event.date;
    card.append(createMemorialIntervention("parentalia", isFeralia, isFirstDay));
  } else if (event.title.trim() === "Quirinalia") {
    card.append(createRitualIntervention("quirinal"));
    const quirinalText = document.createElement("p");
    quirinalText.textContent = "il flamine Quirinale ascende sul colle dei Quiriti per omaggiare l'apoteosi di Romolo e celebrare Fornax .";
    card.append(quirinalText);
  } else if (event.title.trim() === "Caristia") {
    card.append(createMemorialIntervention("caristia"));
  } else if (event.title.trim() === "Kalendæ") {
    card.append(createRitualIntervention("reges"));
    const kalendaeLuna = getLunarYearInfo(parseEventDate(event.date)).index;
    if (kalendaeLuna === 11) {
      const strenuaGifts = document.createElement("p");
      strenuaGifts.textContent = "Ci si scambiano doni quali rametti dal bosco sacro di Strenua, fichi, datteri e miele.";
      card.append(strenuaGifts);
    }
    if (kalendaeLuna === 12) {
      const seispesOffering = document.createElement("p");
      seispesOffering.textContent = "Si inviano delle vergini a Lanuvio per nutrire il serpente di Seispes Mater Regina con focacce d'orzo.";
      card.append(seispesOffering);
    }
  } else if (event.title.trim() === "Agonalia Ianuarias") {
    card.append(createRitualIntervention("agonalia"));
    const haruspicyButton = document.createElement("button");
    haruspicyButton.type = "button";
    haruspicyButton.className = "haruspicy-button";
    haruspicyButton.textContent = "Haruspicina";
    haruspicyButton.addEventListener("click", openHaruspicyPopup);
    card.append(haruspicyButton);
  } else if (event.title.trim() === "Carmentalia Iuturnalia") {
    card.append(createRitualIntervention("carmentale"));
  } else if (event.title.trim() === "Carmentalia (II)") {
    card.append(createRitualIntervention("carmentaleII"));
  }
  else if (event.title.trim() === "Sementina / Paganalia") {
    card.append(createRitualIntervention("arvali"));
  }
  else if (event.title.trim() === "Penatis") card.append(createRitualIntervention("vestales"));
  containerSafeSource(card, event);
  return card;
}

function addRecurringAgonalia(events) {
  const generated = [];
  const referenceYear = Number(zonedDateKey(window.currentCalendarDate || new Date()).slice(0, 4));
  for (let year = referenceYear - 1; year <= referenceYear + 3; year++) {
    const recurringDate = `${year}-01-24`;
    const endDate = `${year}-01-26`;
    if (events.some(existing => existing.title === "Sementina / Paganalia" && existing.date === recurringDate)) continue;
    generated.push({ date: recurringDate, endDate, title: "Sementina / Paganalia", category: "Calendario romano", description: "", recurring: true });
  }
  events.forEach(event => {
    if (event.title === "Novilunio" && event.category === "Fase lunare" && getLunarYearInfo(parseEventDate(event.date)).index === 11 && !events.some(existing => existing.title === "Penatis" && existing.date === event.date)) generated.push({ date: event.date, title: "Penatis", category: "Calendario romano", description: "", recurring: true });
    if (event.title !== "Eidus" || event.category !== "Fase lunare") return;
    const lunar = getLunarYearInfo(parseEventDate(event.date));
    if (lunar.index === 12) {
      const feraliaDate = addDaysToKey(event.date, 8);
      if (!events.some(existing => existing.title === "Parentalia" && existing.date === event.date) &&
          !generated.some(existing => existing.title === "Parentalia" && existing.date === event.date)) {
        generated.push({
          date: event.date,
          endDate: feraliaDate,
          feraliaDate,
          title: "Parentalia",
          category: "Calendario romano",
          description: "",
          recurring: true
        });
      }
      const quirinaliaDate = addDaysToKey(event.date, 4);
      if (!events.some(existing => existing.title === "Quirinalia" && existing.date === quirinaliaDate) &&
          !generated.some(existing => existing.title === "Quirinalia" && existing.date === quirinaliaDate)) {
        generated.push({ date: quirinaliaDate, title: "Quirinalia", category: "Calendario romano", description: "", recurring: true });
      }
      const caristiaDate = addDaysToKey(event.date, 9);
      if (!events.some(existing => existing.title === "Caristia" && existing.date === caristiaDate) &&
          !generated.some(existing => existing.title === "Caristia" && existing.date === caristiaDate)) {
        generated.push({
          date: caristiaDate,
          title: "Caristia",
          category: "Calendario romano",
          description: "",
          recurring: true
        });
      }
    }
    if (lunar.index !== 11) return;
    [
      { title: "Agonalia Ianuarias", daysBefore: 4 },
      { title: "Carmentalia Iuturnalia", daysBefore: 2 },
      { title: "Carmentalia (II)", daysAfter: 2 }
    ].forEach(rule => {
      const recurringDate = addDaysToKey(event.date, rule.daysAfter ?? -rule.daysBefore);
      if (events.some(existing => existing.title === rule.title && existing.date === recurringDate)) return;
      generated.push({
        date: recurringDate,
        title: rule.title,
        category: "Calendario romano",
        description: "",
        recurring: true
      });
    });
  });
  return events.concat(generated).sort((a,b) =>
    (a.date + (a.time || "00:00")).localeCompare(b.date + (b.time || "00:00"))
  );
}

function containerSafeSource(card, event) {
  if (!event.sourceUrl) return;
  const source = document.createElement("a");
  source.className = "event-source";
  source.href = event.sourceUrl;
  source.target = "_blank";
  source.rel = "noopener noreferrer";
  source.textContent = "Fonte astronomica";
  card.append(source);
}

async function showEvents(todayKey, lunar) {
  const todayContainer = document.getElementById("events-container");
  const upcomingContainer = document.getElementById("upcoming-container");

  try {
    const response = await fetch("events.json", { cache: "no-store" });
    if (!response.ok) throw new Error("Archivio eventi non disponibile.");
    const events = await response.json();
    const validEvents = events.filter(event => /^\d{4}-\d{2}-\d{2}$/.test(event.date));
    const sorted = addRecurringAgonalia(validEvents);
    sorted.forEach(event => { if (event.category === "Fase lunare" && event.title === "Novilunio") event.title = "Interlunium"; });

    renderLunarAnnouncement(lunar, sorted);
    todayContainer.replaceChildren();
    const todaysEvents = sorted.filter(event => event.date <= todayKey && (event.endDate || event.date) >= todayKey).sort((a, b) => Number(a.title === "Sementina / Paganalia") - Number(b.title === "Sementina / Paganalia"));
    if (todaysEvents.length === 0) {
      const message = document.createElement("p");
      message.className = "empty-state";
      message.textContent = "Nessun evento registrato per oggi.";
      todayContainer.append(message);
    } else {
      todaysEvents.forEach(event => todayContainer.append(makeEventCard(event)));
    }

    upcomingContainer.replaceChildren();
    const upcoming = sorted.filter(event => (event.endDate || event.date) >= todayKey && event.date > todayKey).slice(0, 10);
    if (upcoming.length === 0) {
      const message = document.createElement("p");
      message.className = "empty-state";
      message.textContent = "Non ci sono altri eventi futuri nell'archivio.";
      upcomingContainer.append(message);
      return;
    }

    const list = document.createElement("div");
    list.className = "upcoming-list";
    upcoming.forEach(event => list.append(makeEventCard(event, true)));
    upcomingContainer.append(list);
  } catch (error) {
    const message = document.createElement("p");
    message.className = "empty-state error-state";
    message.textContent = "Errore caricamento eventi: " + (error && error.message ? error.message : String(error));
    todayContainer.replaceChildren(message);
    upcomingContainer.replaceChildren();
    console.error(error);
  }
}

function render(selectedDate = new Date()) {
  const now = selectedDate;
  window.currentCalendarDate = selectedDate;
  const todayKey = zonedDateKey(now);
  const lunar = getLunarYearInfo(now);
  const index = Math.min(lunar.index, MONTH_NAMES.length) - 1;
  const datePanel = document.getElementById("date-panel");
  datePanel.setAttribute("data-luna", String(lunar.index));
  const lunarPalette = [
    ["#c8102e","#fffaf1"], ["#174a9c","#ffffff"], ["#39d353","#102016"],
    ["#702082","#ffffff"], ["#d4a017","#201800"], ["#72c9e8","#102536"],
    ["#777b82","#ffffff"], ["#c34232","#fffaf1"], ["#8b5a2b","#ffffff"],
    ["#174d32","#ffffff"], ["#69bde8","#102536"], ["#25272b","#ffffff"],
    ["#25272b","#ffffff"]
  ];
  const [panelBg, panelFg] = lunarPalette[index] || lunarPalette[11];
  datePanel.style.backgroundColor = panelBg;
  datePanel.style.color = panelFg;

  document.getElementById("gregorian-date").textContent =
    "Calendario gregoriano · " + formatGregorianDate(now);
  const weekdayElement = document.getElementById("weekday");
  const [planetSymbol, weekdayLabel] = formatWeekday(now);
  weekdayElement.replaceChildren();
  if (planetSymbol) {
    const symbol = document.createElement("span");
    symbol.className = "planet-symbol";
    symbol.textContent = planetSymbol;
    symbol.setAttribute("aria-hidden", "true");
    weekdayElement.append(symbol, document.createTextNode(" "));
  }
  weekdayElement.append(document.createTextNode(weekdayLabel.charAt(0).toLocaleUpperCase("it-IT") + weekdayLabel.slice(1) + " · " + toRoman(lunarDayNumber(todayKey, lunar.start.key))));
  document.getElementById("lunar-month").textContent =
    MONTH_NAMES[index] || (lunar.index + "ª Luna");
  document.getElementById("lunar-subtitle").textContent = LUNAR_SUBTITLES[lunar.index] || "";
  const phaseCell = document.getElementById("moon-phase");
  // L'ombra non viene disegnata: resta visibile il colore del riquadro.
  const phaseShapes = {
    8: '<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="2.5" opacity=".8"/>',
    1: '<path d="M24 6 A18 18 0 1 1 24 42 A10 18 0 1 0 24 6Z" fill="currentColor"/>',
    2: '<path d="M24 6 A18 18 0 0 1 24 42 L24 6Z" fill="currentColor"/>',
    3: '<defs><mask id="gibbousWax"><rect width="48" height="48" fill="white"/><path d="M24 6 A18 18 0 0 0 24 42 A7 18 0 0 1 24 6Z" fill="black"/></mask></defs><circle cx="24" cy="24" r="18" fill="currentColor" mask="url(#gibbousWax)"/>',
    4: '<circle cx="24" cy="24" r="18" fill="currentColor"/>',
    5: '<defs><mask id="gibbousWane"><rect width="48" height="48" fill="white"/><path d="M24 6 A18 18 0 0 1 24 42 A7 18 0 0 0 24 6Z" fill="black"/></mask></defs><circle cx="24" cy="24" r="18" fill="currentColor" mask="url(#gibbousWane)"/>',
    6: '<path d="M24 6 A18 18 0 0 0 24 42 L24 6Z" fill="currentColor"/>',
    7: '<path d="M24 6 A18 18 0 1 0 24 42 A10 18 0 1 1 24 6Z" fill="currentColor"/>'
  };
  phaseCell.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + phaseShapes[lunar.phase] + '</svg>';
  phaseCell.setAttribute("aria-label", "Fase lunare " + lunar.phase + " di 8");

  const lunarName = MONTH_NAMES[index] || (lunar.index + "ª Luna");
  const lunarRange = document.getElementById("lunar-range");
  const lunarStart = formatFullGregorianDate(lunar.start.date);
  const lunarEnd = lunar.end
    ? formatFullGregorianDate(lunar.end.date)
    : "in corso";
  lunarRange.textContent = "La " + lunarName + " dura dal " + lunarStart + " al " + lunarEnd + " (date gregoriane)";

  showEvents(todayKey, lunar);
}

// Datazione romana Ab Urbe Condita: 1 AUC = 753 a.C.
const aucYear = new Date().getFullYear() + 753;
document.getElementById("auc-year").textContent = `${aucYear} Ab Urbe Condita`;

const daySelector = document.getElementById("day-selector");
const initialDate = new Date();
daySelector.value = zonedDateKey(initialDate);
daySelector.addEventListener("change", () => {
  if (!daySelector.value) return;
  const [year, month, day] = daySelector.value.split("-").map(Number);
  const selectedDate = new Date(Date.UTC(year, month - 1, day, 12));
  try {
    render(selectedDate);
  } catch (error) {
    console.error(error);
    document.getElementById("lunar-month").textContent = "Calendario non disponibile";
    document.getElementById("lunar-range").textContent = "Si è verificato un errore nel calcolo astronomico.";
  }
});

try {
  render(initialDate);
} catch (error) {
  console.error(error);
  document.getElementById("lunar-month").textContent = "Calendario non disponibile";
  document.getElementById("lunar-range").textContent = "Si è verificato un errore nel calcolo astronomico.";
}
