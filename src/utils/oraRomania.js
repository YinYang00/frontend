// Datele si orele se afiseaza mereu in ora Romaniei, oricare ar fi fusul orar
// al telefonului, ca in API (orele vin ca ISO 8601 cu offset).
const FUS_ORAR = 'Europe/Bucharest';
const LIMBA = 'ro-RO';
const ZILE_IN_BANDA = 14;

// Ziua unui moment se citeste pe bucati (formatToParts), nu din textul
// formatat: ordinea si separatorii datei depind de datele de localizare ale
// browserului.
const FORMATTER_ZI_ROMANIA = new Intl.DateTimeFormat(LIMBA, {
  timeZone: FUS_ORAR,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// Zilele din banda se socotesc ca date calendaristice, in UTC, unde nu exista
// schimbarea orei; doar ziua de pornire vine din ora Romaniei.
const FORMATTER_ZI_SAPTAMANII = new Intl.DateTimeFormat(LIMBA, {
  timeZone: 'UTC',
  weekday: 'short',
});
const FORMATTER_ZI_LUNA = new Intl.DateTimeFormat(LIMBA, {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
});

const FORMATTER_DATA_LUNGA = new Intl.DateTimeFormat(LIMBA, {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const FORMATTER_ORA = new Intl.DateTimeFormat(LIMBA, {
  timeZone: FUS_ORAR,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const FORMATTER_ZI_LUNGA = new Intl.DateTimeFormat(LIMBA, {
  timeZone: FUS_ORAR,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/**
 * Ziua unui moment din API, in ora Romaniei.
 * @param {string} moment ISO 8601.
 * @returns {string} De exemplu `marți, 24 noiembrie`.
 */
export function formatZi(moment) {
  return FORMATTER_ZI_LUNGA.format(new Date(moment));
}

/**
 * O data calendaristica, ca text.
 * @param {string} data `AAAA-LL-ZZ`.
 * @returns {string} De exemplu `marți, 24 noiembrie`.
 */
export function formatData(data) {
  return FORMATTER_DATA_LUNGA.format(new Date(`${data}T00:00:00Z`));
}

/**
 * Ora unui moment, in ora Romaniei.
 * @param {string | number} moment ISO 8601, de exemplu
 *   `2026-11-20T08:00:00+02:00`, sau milisecunde.
 * @returns {string} De exemplu `08:00`.
 */
export function formatOra(moment) {
  return FORMATTER_ORA.format(new Date(moment));
}

/**
 * Anul, luna si ziua unui moment, in ora Romaniei.
 * @param {Date} moment
 * @returns {{an: number, luna: number, zi: number}}
 */
function getPartiZi(moment) {
  const parti = Object.fromEntries(
    FORMATTER_ZI_ROMANIA.formatToParts(moment).map(({ type, value }) => [
      type,
      Number(value),
    ]),
  );
  return { an: parti.year, luna: parti.month, zi: parti.day };
}

/**
 * Data unui moment din API, in ora Romaniei.
 * @param {string | Date} moment ISO 8601 sau `Date`.
 * @returns {string} `AAAA-LL-ZZ`.
 */
export function getDataRomania(moment) {
  const { an, luna, zi } = getPartiZi(new Date(moment));
  return `${an}-${String(luna).padStart(2, '0')}-${String(zi).padStart(2, '0')}`;
}

/**
 * Data de azi, in ora Romaniei.
 * @returns {string} `AAAA-LL-ZZ`.
 */
export function getAziRomania() {
  return getDataRomania(new Date());
}

/**
 * Ziua de azi si urmatoarele 13, in ora Romaniei.
 * @returns {{data: string, ziSaptamana: string, ziLuna: string}[]} `data`
 *   este `AAAA-LL-ZZ`; celelalte sunt textele afisate, de exemplu „dum.” si
 *   „25 oct.”.
 */
export function getZileBanda() {
  const { an, luna, zi } = getPartiZi(new Date());
  return Array.from({ length: ZILE_IN_BANDA }, (_, index) => {
    const moment = new Date(Date.UTC(an, luna - 1, zi + index));
    return {
      data: moment.toISOString().slice(0, 10),
      ziSaptamana: FORMATTER_ZI_SAPTAMANII.format(moment),
      ziLuna: FORMATTER_ZI_LUNA.format(moment),
    };
  });
}

const FORMATTER_LUNA = new Intl.DateTimeFormat(LIMBA, {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
});
const ZILE_IN_SAPTAMANA = 7;

/**
 * Luna si anul unei date, ca text.
 * @param {string} data `AAAA-LL-ZZ` (ziua nu conteaza).
 * @returns {string} De exemplu `noiembrie 2026`.
 */
export function formatLuna(data) {
  return FORMATTER_LUNA.format(new Date(`${data.slice(0, 7)}-01T00:00:00Z`));
}

/**
 * Saptamanile lunii unei date, de luni pana duminica, pentru grila lunii.
 * @param {string} data `AAAA-LL-ZZ` (ziua nu conteaza).
 * @returns {{data: string, isInLuna: boolean}[][]} Cate 7 zile; primele si
 *   ultimele pot fi din lunile vecine, ca grila sa inceapa luni si sa se
 *   termine duminica.
 */
export function getSaptamaniLuna(data) {
  const [an, luna] = data.split('-').map(Number);
  const zileInLuna = new Date(Date.UTC(an, luna, 0)).getUTCDate();
  // getUTCDay da 0 duminica; luni trebuie sa fie prima coloana.
  const golInceput = (new Date(Date.UTC(an, luna - 1, 1)).getUTCDay() + 6) % 7;
  const numarSaptamani = Math.ceil(
    (golInceput + zileInLuna) / ZILE_IN_SAPTAMANA,
  );
  return Array.from({ length: numarSaptamani }, (_, saptamana) =>
    Array.from({ length: ZILE_IN_SAPTAMANA }, (_, zi) => {
      const moment = new Date(
        Date.UTC(
          an,
          luna - 1,
          1 - golInceput + saptamana * ZILE_IN_SAPTAMANA + zi,
        ),
      );
      return {
        data: moment.toISOString().slice(0, 10),
        isInLuna: moment.getUTCMonth() === luna - 1,
      };
    }),
  );
}

/**
 * Saptamana calendaristica a unei date, de luni pana duminica.
 * @param {string} data `AAAA-LL-ZZ`.
 * @returns {string[]} Cele 7 date `AAAA-LL-ZZ`.
 */
export function getZileSaptamana(data) {
  const [an, luna, zi] = data.split('-').map(Number);
  // getUTCDay da 0 duminica; saptamana incepe luni.
  const dinLuni = (new Date(Date.UTC(an, luna - 1, zi)).getUTCDay() + 6) % 7;
  return Array.from({ length: ZILE_IN_SAPTAMANA }, (_, index) =>
    new Date(Date.UTC(an, luna - 1, zi - dinLuni + index))
      .toISOString()
      .slice(0, 10),
  );
}

/**
 * Sloturile grupate pe zilele in care incep, in ora Romaniei.
 * @param {object[]} sloturi Sloturile din API, ordonate.
 * @returns {Map<string, object[]>} Data `AAAA-LL-ZZ` → sloturile ei.
 */
export function grupeazaPeZile(sloturi) {
  const zile = new Map();
  for (const slot of sloturi) {
    const data = getDataRomania(slot.ora_inceput);
    zile.set(data, [...(zile.get(data) ?? []), slot]);
  }
  return zile;
}

/**
 * Ziua aflata la `zile` zile dupa o data calendaristica (negativ: inainte).
 * Se socoteste in UTC, unde o zi are mereu 24 de ore.
 * @param {string} data `AAAA-LL-ZZ`.
 * @param {number} zile
 * @returns {string} `AAAA-LL-ZZ`.
 */
export function addZile(data, zile) {
  const moment = new Date(`${data}T00:00:00Z`);
  moment.setUTCDate(moment.getUTCDate() + zile);
  return moment.toISOString().slice(0, 10);
}

/**
 * Cate zile are perioada dintre doua date calendaristice, capete incluse.
 * @param {string} deLa `AAAA-LL-ZZ`.
 * @param {string} panaLa `AAAA-LL-ZZ`.
 * @returns {number} De exemplu 1 pentru aceeasi zi.
 */
export function getZilePerioada(deLa, panaLa) {
  const ziMs = 24 * 60 * 60 * 1000;
  return (
    (Date.parse(`${panaLa}T00:00:00Z`) - Date.parse(`${deLa}T00:00:00Z`)) /
      ziMs +
    1
  );
}
