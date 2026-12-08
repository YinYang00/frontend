// Functiile pentru rutele /lista-asteptare din documentul API.
import { httpClient } from './httpClient.js';

/**
 * GET /lista-asteptare
 * @returns {Promise<object[]>} Inscrierile utilizatorului autentificat, cu
 *   `pozitie`, `expirare_oferta` (null fara oferta) si `slot`.
 */
export async function getInscrieri() {
  const { data } = await httpClient.get('/lista-asteptare');
  return data;
}

/**
 * POST /lista-asteptare
 * @param {number} idSlot Un slot ocupat.
 * @returns {Promise<object>} Inscrierea creata, cu `id_inscriere` si `pozitie`.
 */
export async function createInscriere(idSlot) {
  const { data } = await httpClient.post('/lista-asteptare', {
    id_slot: idSlot,
  });
  return data;
}

/**
 * DELETE /lista-asteptare/{id_inscriere}
 * @param {number} idInscriere
 * @returns {Promise<void>}
 */
export async function deleteInscriere(idInscriere) {
  await httpClient.delete(`/lista-asteptare/${idInscriere}`);
}

/**
 * POST /lista-asteptare/{id_inscriere}/acceptare
 * @param {number} idInscriere O inscriere cu oferta activa.
 * @returns {Promise<object>} Rezervarea creata.
 */
export async function acceptOferta(idInscriere) {
  const { data } = await httpClient.post(
    `/lista-asteptare/${idInscriere}/acceptare`,
  );
  return data;
}
