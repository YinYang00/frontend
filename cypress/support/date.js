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

/**
 * Un sufix unic pentru datele create de un test (conturi, facilitati).
 * @returns {string}
 */
export function getSufixUnic() {
  return `${Date.now()}`;
}
