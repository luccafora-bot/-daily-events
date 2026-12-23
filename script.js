"use strict";

const TIME_ZONE = "Europe/Rome";
const MONTH_NAMES = [
  "Prima Luna", "Seconda Luna", "Terza Luna", "Quarta Luna",
  "Quinta Luna", "Sesta Luna", "Settima Luna", "Ottava Luna",
  "Nona Luna", "Decima Luna", "Undicesima Luna", "Dodicesima Luna",
  "Tredicesima Luna"
];
const LUNAR_SUBTITLES = {1:"Martius",2:"Aprilis",3:"Maius",4:"Iunius",5:"Quintilis",6:"Sextilis",7:"September",8:"October",9:"November",10:"December",11:"Ianuarius",12:"Februarius",13:"Mercedonius"};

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
  const phaseDates = [
    ["2025-12-20",8],
    ["2026-01-03",4],["2026-01-10",6],["2026-01-18",8],["2026-01-26",2],
    ["2026-02-01",4],["2026-02-09",6],["2026-02-17",8],["2026-02-24",2],
    ["2026-03-03",4],["2026-03-11",6],["2026-03-19",8],["2026-03-25",2],
    ["2026-04-02",4],["2026-04-10",6],["2026-04-17",8],["2026-04-24",2],
    ["2026-05-01",4],["2026-05-09",6],["2026-05-16",8],["2026-05-23",2],
    ["2026-05-31",4],["2026-06-08",6],["2026-06-15",8],["2026-06-21",2],
    ["2026-06-30",4],["2026-07-07",6],["2026-07-14",8],["2026-07-21",2],
    ["2026-07-29",4],["2026-08-06",6],["2026-08-12",8],["2026-08-20",2],
    ["2026-08-28",4],["2026-09-04",6],["2026-09-11",8],["2026-09-18",2],
    ["2026-09-26",4],["2026-10-03",6],["2026-10-10",8],["2026-10-18",2],
    ["2026-10-26",4],["2026-11-01",6],["2026-11-09",8],["2026-11-17",2],
    ["2026-11-24",4],["2026-12-01",6],["2026-12-09",8],["2026-12-17",2],
    ["2026-12-24",4],["2026-12-30",6],
    ["2027-01-07",8],["2027-01-15",2],["2027-01-22",4],["2027-01-29",6],
    ["2027-02-06",8],["2027-02-14",2],["2027-02-21",4],["2027-02-28",6],
    ["2027-03-08",8],["2027-03-15",2],["2027-03-22",4],["2027-03-30",6],
    ["2027-04-07",8],["2027-04-14",2],["2027-04-21",4],["2027-04-28",6],
    ["2027-05-06",8],["2027-05-13",2],["2027-05-20",4],["2027-05-28",6],
    ["2027-06-04",8],["2027-06-11",2],["2027-06-19",4],["2027-06-27",6],
    ["2027-07-04",8],["2027-07-10",2],["2027-07-18",4],["2027-07-26",6],
    ["2027-08-02",8],["2027-08-09",2],["2027-08-17",4],["2027-08-25",6],
    ["2027-08-31",8],["2027-09-07",2],["2027-09-16",4],["2027-09-23",6],
    ["2027-09-30",8],["2027-10-07",2],["2027-10-15",4],["2027-10-22",6],
    ["2027-10-29",8],["2027-11-06",2],["2027-11-14",4],["2027-11-21",6],
    ["2027-11-28",8],["2027-12-06",2],["2027-12-13",4],["2027-12-20",6],
    ["2027-12-27",8]
  ];
  let phase = 7;
  for (const [phaseDate, phaseValue] of phaseDates) {
    if (todayKey < phaseDate) break;
    phase = phaseValue;
  }
  // Tra due fasi cardinali, la fase intermedia dipende dall'ultimo quarto astronomico raggiunto.
  if (![8, 2, 4, 6].includes(phase)) phase = 7;
  const lastPhase = phaseDates.filter(item => item[0] <= todayKey).at(-1);
  const nextPhase = phaseDates.find(item => item[0] > todayKey);
  if (lastPhase && nextPhase && ![8,2,4,6].includes(lastPhase[1])) phase = 7;
  else if (lastPhase && nextPhase && lastPhase[1] === 8) phase = 1;
  else if (lastPhase && nextPhase && lastPhase[1] === 2) phase = 3;
  else if (lastPhase && nextPhase && lastPhase[1] === 4) phase = 5;
  else if (lastPhase && nextPhase && lastPhase[1] === 6) phase = 7;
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
      date.textContent = formatEventDate(event.date) + (event.time ? " · " + event.time : "");
      const title = document.createElement("span");
      title.textContent = event.title;
      item.append(date, title);
      pontiffList.append(item);
    });
  }

  // Annuncio del Re dei Sacra: indipendente dalle Kalendae, al primo quarto.
  const sacraSection = document.getElementById("sacra-announcement");
  const sacraList = document.getElementById("sacra-events");
  const isFirstQuarter = events.some(event =>
    event.category === "Fase lunare" &&
    event.title.includes("Nunæ") &&
    event.date === todayKey
  );
  sacraSection.hidden = !isFirstQuarter;
  if (isFirstQuarter) {
    sacraList.replaceChildren();
    cycleEvents.filter(event => event.date >= todayKey).forEach(event => {
      const item = document.createElement("p");
      item.className = "lunar-event";
      const date = document.createElement("strong");
      date.textContent = formatEventDate(event.date) + (event.time ? " · " + event.time : "");
      const title = document.createElement("span");
      title.textContent = event.title;
      item.append(date, title);
      sacraList.append(item);
    });
  }

  const flamenSection = document.getElementById("flamen-announcement");
  flamenSection.hidden = !events.some(event =>
    event.category === "Fase lunare" &&
    event.title.includes("Plenilunio") &&
    event.date === todayKey
  );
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

function makeEventCard(event, upcoming = false) {
  const card = document.createElement("article");
  card.className = upcoming ? "upcoming-card" : "event-card";

  if (upcoming) {
    const when = document.createElement("div");
    when.className = "upcoming-when";
    when.textContent = formatEventDate(event.date) + (event.time ? " · " + event.time : "");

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
  containerSafeSource(card, event);
  return card;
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
    const sorted = events
      .filter(event => /^\d{4}-\d{2}-\d{2}$/.test(event.date))
      .sort((a, b) => (a.date + (a.time || "00:00")).localeCompare(b.date + (b.time || "00:00")));

    renderLunarAnnouncement(lunar, sorted);
    todayContainer.replaceChildren();
    const todaysEvents = sorted.filter(event => event.date === todayKey);
    if (todaysEvents.length === 0) {
      const message = document.createElement("p");
      message.className = "empty-state";
      message.textContent = "Nessun evento registrato per oggi.";
      todayContainer.append(message);
    } else {
      todaysEvents.forEach(event => todayContainer.append(makeEventCard(event)));
    }

    upcomingContainer.replaceChildren();
    const upcoming = sorted.filter(event => event.date > todayKey).slice(0, 10);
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
    message.textContent = "Non riesco a caricare l’archivio degli eventi. Controlla events.json.";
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
  const phaseShapes = [
    '<circle cx="24" cy="24" r="18" fill="currentColor"/>',
    '<path d="M24 6 A18 18 0 0 1 24 42 A11 18 0 0 0 24 6Z" fill="currentColor"/>',
    '<path d="M24 6 A18 18 0 0 1 24 42Z" fill="currentColor"/>',
    '<path d="M24 6 A18 18 0 0 1 24 42 A18 18 0 0 0 24 6Z" fill="currentColor"/>',
    '<circle cx="24" cy="24" r="18" fill="currentColor"/>',
    '<path d="M24 6 A18 18 0 0 0 24 42 A11 18 0 0 1 24 6Z" fill="currentColor"/>',
    '<path d="M24 6 A18 18 0 0 0 24 42Z" fill="currentColor"/>',
    '<path d="M24 6 A18 18 0 0 0 24 42 A18 18 0 0 1 24 6Z" fill="currentColor"/>'
  ];
  const phaseIndex = lunar.phase === 8 ? 7 : lunar.phase - 1;
  phaseCell.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".35"/>' + phaseShapes[phaseIndex] + '</svg>';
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