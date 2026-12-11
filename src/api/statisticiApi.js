// Functiile pentru rutele /statistici din documentul API (YT-97), doar pentru
// administrator.
import { httpClient } from './httpClient.js';

/**
 * Perioada statisticilor: zile din calendarul Romaniei, capete incluse.
 * @typedef {{de_la: string, pana_la: string}} Perioada
 */

/**
 * Ocuparea unei facilitati in perioada, ca in API.
 * @typedef {{id_facilitate: number, denumire: string, ore_rezervate: number,
 *   ore_disponibile: number, rata_ocupare: number}} StatisticaOcupare
 */

/**
 * Un utilizator din top, ca in API.
 * @typedef {{id_utilizator: number, nume: string, email: string,
 *   numar_rezervari: number, numar_neonorate: number,
 *   rata_neonorare: number | null}} StatisticaUtilizator
 */

/**
 * GET /statistici/ocupare
 * @param {Perioada} perioada
 * @returns {Promise<StatisticaOcupare[]>}
 */
export async function getOcupare(perioada) {
  const { data } = await httpClient.get('/statistici/ocupare', {
    params: perioada,
  });
  return data;
}

/**
 * GET /statistici/utilizatori
 * @param {Perioada} perioada
 * @returns {Promise<StatisticaUtilizator[]>}
 */
export async function getTopUtilizatori(perioada) {
  const { data } = await httpClient.get('/statistici/utilizatori', {
    params: perioada,
  });
  return data;
}

/**
 * GET /statistici/ocupare.csv. Fisierul se cere prin clientul HTTP, nu
 * printr-un link, ca cererea sa poarte tokenul.
 * @param {Perioada} perioada
 * @returns {Promise<Blob>}
 */
export async function getOcupareCsv(perioada) {
  try {
    const { data } = await httpClient.get('/statistici/ocupare.csv', {
      params: perioada,
      responseType: 'blob',
    });
    return data;
  } catch (error) {
    // Cererea cere un Blob, asa ca si eroarea { cod, mesaj } vine ca Blob;
    // o citim ca JSON, ca utilizatorul sa vada mesajul backend-ului.
    const corp = error?.response?.data;
    if (corp instanceof Blob) {
      try {
        error.response.data = JSON.parse(await corp.text());
      } catch {
        // Corpul nu e JSON: ramane mesajul generic.
      }
    }
    throw error;
  }
}
