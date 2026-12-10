// Functiile pentru ruta /setari/penalizari din documentul API (YT-95).
import { httpClient } from './httpClient.js';

/**
 * Politica de anulare si penalizari, ca in API.
 * @typedef {{termen_anulare_ore: number, prag_penalizari: number,
 *   durata_restrictie_zile: number}} SetariPenalizari
 */

/**
 * GET /setari/penalizari
 * @returns {Promise<SetariPenalizari>} Politica de anulare in vigoare.
 */
export async function getSetariPenalizari() {
  const { data } = await httpClient.get('/setari/penalizari');
  return data;
}

/**
 * PUT /setari/penalizari (doar administratorul)
 * @param {SetariPenalizari} setari Toate cele trei campuri.
 * @returns {Promise<SetariPenalizari>} Setarile salvate.
 */
export async function updateSetariPenalizari(setari) {
  const { data } = await httpClient.put('/setari/penalizari', setari);
  return data;
}
