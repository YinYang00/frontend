// Starea unui slot se vede si in culoare, si in text, ca sa nu depinda doar
// de culoare. Aceleasi culori in lista zilei si in saptamana.
export const STARI_SLOT = {
  Liber: { text: 'Liber', clase: 'bg-success-soft text-success' },
  Ocupat: { text: 'Ocupat', clase: 'bg-red-50 text-red-800' },
  Mentenanta: { text: 'Mentenanță', clase: 'bg-placeholder text-muted' },
};

// Un slot inceput nu se mai poate rezerva (serverul il refuza), oricare i-ar
// fi starea din API (YT-120).
const SLOT_INCEPUT = { text: 'Început', clase: 'bg-placeholder text-muted' };

/**
 * Daca slotul a inceput deja.
 * @param {{ora_inceput: string}} slot
 * @returns {boolean}
 */
export function isSlotInceput(slot) {
  return Date.parse(slot.ora_inceput) <= Date.now();
}

/**
 * Eticheta afisata pentru slot: „Inceput” pentru un slot inceput, altfel
 * starea lui din API.
 * @param {{ora_inceput: string, stare: string}} slot
 * @returns {{text: string, clase: string}}
 */
export function getEtichetaSlot(slot) {
  return isSlotInceput(slot) ? SLOT_INCEPUT : STARI_SLOT[slot.stare];
}
