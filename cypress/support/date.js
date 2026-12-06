// Datele comune testelor E2E: adresa backend-ului si conturile de demo create
// de `npm run setup` in backend (README-ul backend-ului).

export const API = 'http://localhost:3000/api/v1';

export const CONTURI = {
  student: {
    email: 'student.demo@student.usv.ro',
    parola: 'StudentDemo2026',
  },
  admin: {
    email: 'admin.demo@usv.ro',
    parola: 'AdminDemo2026',
  },
};

/**
 * Data `AAAA-LL-ZZ` de peste `zile` zile, in ora Romaniei, ca in aplicatie.
 * @param {number} zile
 * @returns {string}
 */
export function getZiRomania(zile = 0) {
  const moment = new Date(Date.now() + zile * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bucharest',
  }).format(moment);
}

const FORMATTER_ORA = new Intl.DateTimeFormat('ro-RO', {
  timeZone: 'Europe/Bucharest',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Ora `HH:MM` a unui moment, in ora Romaniei, formatata ca in aplicatie
 * (`src/utils/oraRomania.js`).
 * @param {string} moment
 * @returns {string}
 */
export function formatOra(moment) {
  return FORMATTER_ORA.format(new Date(moment));
}
