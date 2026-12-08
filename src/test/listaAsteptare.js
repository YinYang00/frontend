// Datele de test pentru lista de asteptare, comune testelor din „Rezervarile
// mele”: inscrierile ca in raspunsul GET /lista-asteptare si facilitatile
// carora le apartin.

export const FACILITATI = [
  { id_facilitate: 3, denumire: 'Teren tenis' },
  { id_facilitate: 4, denumire: 'Bazin olimpic' },
];

/**
 * O inscriere ca in raspunsul GET /lista-asteptare; slotul tine o ora.
 * @param {number} id
 * @param {number} idFacilitate
 * @param {string} inceput Ora de inceput, ISO 8601.
 * @param {number} pozitie
 * @returns {object} Inscrierea, fara oferta.
 */
export function inscriere(id, idFacilitate, inceput, pozitie) {
  const ora = new Date(inceput);
  return {
    id_inscriere: id,
    pozitie,
    expirare_oferta: null,
    slot: {
      id_slot: id * 10,
      id_facilitate: idFacilitate,
      ora_inceput: ora.toISOString(),
      ora_sfarsit: new Date(ora.getTime() + 60 * 60 * 1000).toISOString(),
      stare: 'Ocupat',
      locuri_libere: 0,
    },
  };
}

/**
 * Inscrierea data, cu o oferta pana la `expirare`.
 * @param {object} fara Inscrierea fara oferta.
 * @param {string} expirare ISO 8601.
 * @returns {object}
 */
export function cuOferta(fara, expirare) {
  return { ...fara, expirare_oferta: expirare };
}
