// Functiile pentru rutele /notificari din documentul API.
import { httpClient } from './httpClient.js';

/**
 * GET /notificari
 * @returns {Promise<object[]>} Notificarile utilizatorului autentificat, cele
 *   mai noi primele, cu `id_notificare`, `tip`, `mesaj`, `data_trimiterii` si
 *   `citita`.
 */
export async function getNotificari() {
  const { data } = await httpClient.get('/notificari');
  return data;
}

/**
 * PATCH /notificari/{id_notificare}/citita
 * @param {number} idNotificare
 * @returns {Promise<void>}
 */
export async function markCitita(idNotificare) {
  await httpClient.patch(`/notificari/${idNotificare}/citita`);
}
