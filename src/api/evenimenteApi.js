// Conexiunea la ruta /evenimente (Server-Sent Events) din documentul API.
import { API_BASE_URL } from './httpClient.js';

/**
 * GET /evenimente. Ruta e publica, deci conexiunea nu are nevoie de token.
 * Dupa o intrerupere, browserul reface singur conexiunea.
 * @param {object} ascultatori
 * @param {() => void} ascultatori.onConectare Apelata la fiecare stabilire a
 *   conexiunii: evenimentele de dinainte nu se mai primesc.
 * @param {(eveniment: object) => void} [ascultatori.onSlotActualizat]
 *   Primeste `id_slot`, `id_facilitate`, `stare` si `locuri_libere`.
 * @param {(eveniment: object) => void} [ascultatori.onOfertaNoua] Primeste
 *   `id_inscriere`, `id_slot` si `expirare_oferta`. Fluxul e public, deci
 *   evenimentul vine pentru ofertele tuturor utilizatorilor.
 * @param {(eveniment: object) => void} [ascultatori.onNotificareNoua]
 *   Primeste doar `id_notificare`, ca fluxul public sa nu arate cui ii
 *   apartine notificarea sau ce contine.
 * @returns {() => void} Functia care inchide conexiunea.
 */
export function ascultaEvenimentele({
  onConectare,
  onSlotActualizat,
  onOfertaNoua,
  onNotificareNoua,
}) {
  const conexiune = new EventSource(`${API_BASE_URL}/evenimente`);
  conexiune.addEventListener('open', onConectare);
  const asculta = (tip, ascultator) => {
    if (ascultator) {
      conexiune.addEventListener(tip, (event) =>
        ascultator(JSON.parse(event.data)),
      );
    }
  };
  asculta('slot-actualizat', onSlotActualizat);
  asculta('oferta-noua', onOfertaNoua);
  asculta('notificare-noua', onNotificareNoua);
  return () => conexiune.close();
}
