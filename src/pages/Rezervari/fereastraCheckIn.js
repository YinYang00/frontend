// Fereastra de check-in a unei rezervari, dupa aceeasi regula ca backend-ul
// (CHECK_IN_MINUTE_INAINTE si CHECK_IN_MINUTE_DUPA, implicit 10 si 15). API-ul
// nu trimite fereastra, deci valorile se configureaza si aici, prin Vite, si
// trebuie tinute la fel ca pe server. Serverul ramane cel care decide: un
// check-in refuzat primeste mesajul lui.

const MINUT_MS = 60 * 1000;

/**
 * Numarul de minute din configurarea Vite, sau valoarea implicita.
 * @param {string | undefined} valoare
 * @param {number} implicit
 * @returns {number}
 */
function readMinute(valoare, implicit) {
  const minute = Number(valoare);
  return valoare && Number.isInteger(minute) && minute >= 0 ? minute : implicit;
}

const MINUTE_INAINTE = readMinute(
  import.meta.env.VITE_CHECK_IN_MINUTE_INAINTE,
  10,
);
const MINUTE_DUPA = readMinute(import.meta.env.VITE_CHECK_IN_MINUTE_DUPA, 15);

/**
 * Fereastra de check-in a rezervarii, in milisecunde, cu ambele capete
 * incluse: de la MINUTE_INAINTE inainte de inceputul slotului pana la
 * MINUTE_DUPA dupa el sau, pentru o rezervare facuta in timpul slotului (din
 * oferta), dupa momentul rezervarii; cel tarziu la sfarsitul slotului. Nu
 * incepe inainte de momentul rezervarii.
 * @param {object} rezervare Cu `data_crearii` si `slot`.
 * @returns {{deschidere: number, inchidere: number}}
 */
export function getFereastraCheckIn(rezervare) {
  const inceput = Date.parse(rezervare.slot.ora_inceput);
  const sfarsit = Date.parse(rezervare.slot.ora_sfarsit);
  const creare = Date.parse(rezervare.data_crearii);
  return {
    deschidere: Math.max(inceput - MINUTE_INAINTE * MINUT_MS, creare),
    inchidere: Math.min(
      Math.max(inceput, creare) + MINUTE_DUPA * MINUT_MS,
      sfarsit,
    ),
  };
}
