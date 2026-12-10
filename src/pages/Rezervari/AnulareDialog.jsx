import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { useSesiune } from '../../hooks/useSesiune.js';
import { useSetariPenalizari } from '../../hooks/useSetariPenalizari.js';
import { formatOra, formatZi } from '../../utils/oraRomania.js';

const ORA_MS = 60 * 60 * 1000;

/**
 * Un numar cu substantivul acordat, ca in romana: `1 oră`, `12 ore`, `24 de
 * ore`. „de” apare cand ultimele doua cifre nu sunt intre 1 si 19.
 * @param {number} numar
 * @param {string} singular
 * @param {string} plural
 * @returns {string}
 */
function formatCantitate(numar, singular, plural) {
  if (numar === 1) {
    return `1 ${singular}`;
  }
  const rest = numar % 100;
  const cuDe = numar !== 0 && (rest === 0 || rest >= 20);
  return `${numar} ${cuDe ? 'de ' : ''}${plural}`;
}

/**
 * Avertizarea anularii tardive, ca la backend (YT-95): anularea proprietarului
 * e tardiva daca pana la inceputul slotului au ramas mai putin de
 * termen_anulare_ore ore; exact la termen e inca gratuita. Anularea facuta de
 * administrator pentru altcineva nu se numara. Fara setari nu se avertizeaza.
 * @param {object} slot
 * @param {import('../../api/setariPenalizariApi.js').SetariPenalizari | undefined} setari
 * @param {number} acum Momentul de acum, in milisecunde.
 * @returns {string | null}
 */
function getAvertizareTardiva(slot, setari, acum) {
  if (!setari) {
    return null;
  }
  const {
    termen_anulare_ore: termenOre,
    prag_penalizari: prag,
    durata_restrictie_zile: durataZile,
  } = setari;
  const ramas = new Date(slot.ora_inceput).getTime() - acum;
  if (ramas >= termenOre * ORA_MS) {
    return null;
  }
  return (
    `Anularea este tardivă: cu mai puțin de ` +
    `${formatCantitate(termenOre, 'oră', 'ore')} înainte se numără la ` +
    `penalizări. La ${formatCantitate(prag, 'penalizare', 'penalizări')} nu ` +
    `mai poți rezerva timp de ${formatCantitate(durataZile, 'zi', 'zile')}.`
  );
}

/**
 * Confirmarea anularii unei rezervari, comuna listei si paginii de detalii.
 * Dialogul se inchide oricum s-a terminat cererea; eroarea o arata pagina.
 * @param {object} props
 * @param {object} props.rezervare
 * @param {number} props.acum Momentul de acum, in milisecunde.
 * @param {import('@tanstack/react-query').UseMutationResult} props.anulare
 *   Rezultatul lui useCancelRezervare.
 * @param {() => void} props.onInchide
 */
export default function AnulareDialog({ rezervare, acum, anulare, onInchide }) {
  const { facilitate, slot } = rezervare;
  const { utilizator } = useSesiune();
  const { data: setari } = useSetariPenalizari();
  const isProprietar = rezervare.id_utilizator === utilizator?.id_utilizator;
  const avertizare = isProprietar
    ? getAvertizareTardiva(slot, setari, acum)
    : null;
  return (
    <ConfirmDialog
      titlu="Anulezi rezervarea?"
      mesaj={`${facilitate.denumire}, ${formatZi(slot.ora_inceput)}, ${formatOra(slot.ora_inceput)}. Locul se eliberează pentru alți utilizatori.`}
      avertizare={avertizare}
      isPending={anulare.isPending}
      textConfirmare="Anulează"
      textInCurs="Se anulează…"
      onConfirm={() =>
        anulare.mutate(rezervare.id_rezervare, { onSettled: onInchide })
      }
      onCancel={onInchide}
    />
  );
}
