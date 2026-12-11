// Conexiunea la ruta /evenimente (Server-Sent Events) din documentul API.
// Toti ascultatorii din tab folosesc aceeasi conexiune: browserul permite doar
// sase conexiuni HTTP/1.1 deschise spre acelasi server.
import { API_BASE_URL } from './httpClient.js';

let conexiune = null;
let numarAscultatori = 0;

/**
 * GET /evenimente. Ruta e publica, deci conexiunea nu are nevoie de token.
 * Conexiunea se deschide la primul ascultator, e folosita de toti si se
 * inchide cand nu mai asculta nimeni. Dupa o intrerupere, browserul o reface
 * singur.
 * @param {object} ascultatori
 * @param {() => void} ascultatori.onConectare Apelata la fiecare stabilire a
 *   conexiunii, si imediat daca ascultatorul vine cand ea e deja stabilita:
 *   evenimentele de dinainte nu se mai primesc.
 * @param {(eveniment: object) => void} [ascultatori.onSlotActualizat]
 *   Primeste `id_slot`, `id_facilitate`, `stare` si `locuri_libere`.
 * @param {(eveniment: object) => void} [ascultatori.onOfertaNoua] Primeste
 *   `id_inscriere`, `id_slot` si `expirare_oferta`. Fluxul e public, deci
 *   evenimentul vine pentru ofertele tuturor utilizatorilor.
 * @param {(eveniment: object) => void} [ascultatori.onNotificareNoua]
 *   Primeste doar `id_notificare`, ca fluxul public sa nu arate cui ii
 *   apartine notificarea sau ce contine.
 * @returns {() => void} Functia care opreste ascultarea; ultima inchide
 *   conexiunea.
 */
export function ascultaEvenimentele({
  onConectare,
  onSlotActualizat,
  onOfertaNoua,
  onNotificareNoua,
}) {
  // O conexiune respinsa de server ramane inchisa: browserul nu o reface.
  if (!conexiune || conexiune.readyState === EventSource.CLOSED) {
    conexiune = new EventSource(`${API_BASE_URL}/evenimente`);
  }
  // Oprirea scoate ascultatorii de pe conexiunea pe care i-a pus, chiar daca
  // intre timp s-a deschis alta.
  const conexiuneaAscultatorului = conexiune;
  numarAscultatori += 1;

  // Fiecare ascultator primeste functii noi, ca addEventListener sa nu le
  // contopeasca pe cele identice ale altor ascultatori.
  const handlere = [['open', () => onConectare()]];
  const asculta = (tip, ascultator) => {
    if (ascultator) {
      handlere.push([tip, (event) => ascultator(JSON.parse(event.data))]);
    }
  };
  asculta('slot-actualizat', onSlotActualizat);
  asculta('oferta-noua', onOfertaNoua);
  asculta('notificare-noua', onNotificareNoua);
  handlere.forEach(([tip, handler]) =>
    conexiuneaAscultatorului.addEventListener(tip, handler),
  );
  if (conexiuneaAscultatorului.readyState === EventSource.OPEN) {
    onConectare();
  }

  let oprit = false;
  return () => {
    if (oprit) {
      return;
    }
    oprit = true;
    handlere.forEach(([tip, handler]) =>
      conexiuneaAscultatorului.removeEventListener(tip, handler),
    );
    numarAscultatori -= 1;
    if (numarAscultatori === 0) {
      conexiune.close();
      conexiune = null;
    }
  };
}
