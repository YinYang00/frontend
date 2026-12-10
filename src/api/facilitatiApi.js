// Functiile pentru rutele /facilitati din documentul API.
import { httpClient } from './httpClient.js';

const RESOURCE = '/facilitati';

/**
 * GET /facilitati
 * @returns {Promise<object[]>}
 */
export async function getFacilitati() {
  const { data } = await httpClient.get(RESOURCE);
  return data;
}

/**
 * GET /facilitati/:id_facilitate
 * @param {number | string} id
 * @returns {Promise<object>}
 */
export async function getFacilitate(id) {
  const { data } = await httpClient.get(`${RESOURCE}/${id}`);
  return data;
}

/**
 * GET /facilitati/:id_facilitate/sloturi?data=AAAA-LL-ZZ
 * @param {number | string} id
 * @param {string} zi Data `AAAA-LL-ZZ`, in ora Romaniei.
 * @returns {Promise<object[]>}
 */
export async function getSloturi(id, zi) {
  const { data } = await httpClient.get(`${RESOURCE}/${id}/sloturi`, {
    params: { data: zi },
  });
  return data;
}

/**
 * GET /facilitati/:id_facilitate/sloturi?de_la=AAAA-LL-ZZ&pana_la=AAAA-LL-ZZ
 * @param {number | string} id
 * @param {string} deLa Prima zi, `AAAA-LL-ZZ`, in ora Romaniei.
 * @param {string} panaLa Ultima zi (inclusa); cel mult 31 de zile si cel
 *   mult pana la capatul ferestrei de rezervare.
 * @returns {Promise<object[]>} Sloturile tuturor zilelor, ordonate.
 */
export async function getSloturiInterval(id, deLa, panaLa) {
  const { data } = await httpClient.get(`${RESOURCE}/${id}/sloturi`, {
    params: { de_la: deLa, pana_la: panaLa },
  });
  return data;
}

/**
 * POST /facilitati/:id_facilitate/sloturi
 * @param {number | string} id
 * @param {object} program Programul zilei: `data` (`AAAA-LL-ZZ`),
 *   `ora_inceput` si `ora_sfarsit` (`HH:MM`, ora Romaniei) si
 *   `durata_minute`.
 * @returns {Promise<object[]>} Sloturile create; cele care existau se sar.
 */
export async function createSloturi(id, program) {
  const { data } = await httpClient.post(`${RESOURCE}/${id}/sloturi`, program);
  return data;
}

/**
 * POST /facilitati
 * @param {object} facilitate
 * @returns {Promise<object>}
 */
export async function createFacilitate(facilitate) {
  const { data } = await httpClient.post(RESOURCE, facilitate);
  return data;
}

/**
 * PUT /facilitati/:id_facilitate
 * @param {number} id
 * @param {object} facilitate
 * @returns {Promise<object>}
 */
export async function updateFacilitate(id, facilitate) {
  const { data } = await httpClient.put(`${RESOURCE}/${id}`, facilitate);
  return data;
}

/**
 * DELETE /facilitati/:id_facilitate
 * @param {number} id
 * @returns {Promise<void>}
 */
export async function deleteFacilitate(id) {
  await httpClient.delete(`${RESOURCE}/${id}`);
}

/**
 * PUT /facilitati/:id_facilitate/imagine. Imaginea noua o inlocuieste pe cea
 * existenta.
 * @param {number} id
 * @param {File} imagine JPG, PNG sau WebP, maximum 5 MB.
 * @returns {Promise<object>} Facilitatea, cu noul camp `imagine`.
 */
export async function updateImagineFacilitate(id, imagine) {
  const corp = new FormData();
  corp.append('imagine', imagine);
  // Fara Content-Type: browserul il pune singur, cu delimitatorul multipart.
  const { data } = await httpClient.put(`${RESOURCE}/${id}/imagine`, corp, {
    headers: { 'Content-Type': undefined },
  });
  return data;
}
