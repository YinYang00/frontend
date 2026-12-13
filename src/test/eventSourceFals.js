// EventSource fals pentru teste: jsdom nu are unul. Testul emite prin el
// evenimentele pe care le-ar trimite serverul la GET /evenimente.

let conexiuni = [];

/**
 * Inlocuitorul lui EventSource, pus global din setup.js.
 */
export class EventSourceFals extends EventTarget {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 2;

  /**
   * @param {string} url
   */
  constructor(url) {
    super();
    this.url = url;
    this.readyState = EventSourceFals.CONNECTING;
    conexiuni.push(this);
  }

  /**
   * Inchide conexiunea; nu mai primeste evenimente.
   */
  close() {
    this.readyState = EventSourceFals.CLOSED;
    conexiuni = conexiuni.filter((conexiune) => conexiune !== this);
  }
}

/**
 * @returns {string[]} Adresele conexiunilor deschise acum.
 */
export function getConexiuniDeschise() {
  return conexiuni.map(({ url }) => url);
}

/**
 * Trimite `slot-actualizat` pe toate conexiunile deschise, ca serverul.
 * @param {object} date `id_slot`, `id_facilitate`, `stare`, `locuri_libere`.
 */
export function emiteSlotActualizat(date) {
  conexiuni.forEach((conexiune) =>
    conexiune.dispatchEvent(
      new MessageEvent('slot-actualizat', { data: JSON.stringify(date) }),
    ),
  );
}

/**
 * Trimite `oferta-noua` pe toate conexiunile deschise, ca serverul.
 * @param {object} date `id_inscriere`, `id_slot`, `expirare_oferta`.
 */
export function emiteOfertaNoua(date) {
  conexiuni.forEach((conexiune) =>
    conexiune.dispatchEvent(
      new MessageEvent('oferta-noua', { data: JSON.stringify(date) }),
    ),
  );
}

/**
 * Trimite `notificare-noua` pe toate conexiunile deschise, ca serverul.
 * @param {object} date `id_notificare`.
 */
export function emiteNotificareNoua(date) {
  conexiuni.forEach((conexiune) =>
    conexiune.dispatchEvent(
      new MessageEvent('notificare-noua', { data: JSON.stringify(date) }),
    ),
  );
}

/**
 * Anunta ca browserul a stabilit (sau a refacut) conexiunea.
 */
export function stabilesteConexiunea() {
  conexiuni.forEach((conexiune) => {
    conexiune.readyState = EventSourceFals.OPEN;
    conexiune.dispatchEvent(new Event('open'));
  });
}

/**
 * Anunta ca serverul a refuzat conexiunea (alt status decat 200): browserul o
 * inchide si nu o mai reface.
 */
export function respingeConexiunea() {
  conexiuni.forEach((conexiune) => {
    conexiune.readyState = EventSourceFals.CLOSED;
    conexiune.dispatchEvent(new Event('error'));
  });
  conexiuni = [];
}

/**
 * Uita conexiunile ramase deschise dupa un test.
 */
export function reseteazaConexiunile() {
  conexiuni = [];
}
