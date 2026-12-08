import { useEffect, useId, useState } from 'react';

import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';
import {
  useAcceptOferta,
  useDenumireFacilitate,
  useInscrieri,
  useOferteInTimpReal,
  useReincarcareLaExpirare,
} from '../../hooks/useListaAsteptare.js';
import { formatOra, formatZi } from '../../utils/oraRomania.js';

const MINUT_MS = 60 * 1000;
// Termenul ramas se recalculeaza des, ca sa nu ramana in urma cu un minut.
const INTERVAL_CEAS_MS = 15 * 1000;

/**
 * Momentul de acum, recitit periodic cat timp componenta e pe ecran.
 * @returns {number} Milisecunde.
 */
function useAcum() {
  const [acum, setAcum] = useState(Date.now);
  useEffect(() => {
    const ceas = setInterval(() => setAcum(Date.now()), INTERVAL_CEAS_MS);
    return () => clearInterval(ceas);
  }, []);
  return acum;
}

/**
 * Banner-ul unei oferte: slotul, termenul ramas si butonul "Accepta".
 * @param {object} props
 * @param {object} props.inscriere O inscriere cu `expirare_oferta`.
 * @param {string} props.denumire
 * @param {number} props.acum
 * @param {(idInscriere: number) => void} props.onAccepta
 * @param {boolean} props.isPending True cat timp o acceptare e in curs.
 */
function OfertaBanner({ inscriere, denumire, acum, onAccepta, isPending }) {
  const idTitlu = useId();
  const { slot, expirare_oferta: expirare } = inscriere;
  const minute = Math.ceil((Date.parse(expirare) - acum) / MINUT_MS);
  return (
    <section
      aria-labelledby={idTitlu}
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning-soft p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id={idTitlu} className="font-semibold text-warning">
          Ofertă: {denumire}
        </h2>
        <p className="text-sm text-ink">
          S-a eliberat un loc: {formatZi(slot.ora_inceput)},{' '}
          <span className="tabular-nums">
            {formatOra(slot.ora_inceput)} – {formatOra(slot.ora_sfarsit)}
          </span>
          .
        </p>
        <p className="text-sm text-warning">
          Mai ai {minute} min, până la {formatOra(expirare)}.
        </p>
      </div>
      <button
        type="button"
        className="btn btn-primar"
        disabled={isPending}
        onClick={() => onAccepta(inscriere.id_inscriere)}
      >
        Acceptă
      </button>
    </section>
  );
}

/**
 * Ofertele primite pentru locuri eliberate, cu termenul ramas, tinute la zi
 * prin fluxul de evenimente. Oferta cu termenul trecut dispare, iar
 * inscrierile se reincarca: serverul a dat-o deja urmatorului.
 */
export default function OfertePrimite() {
  const { data: inscrieri = [] } = useInscrieri();
  useOferteInTimpReal();
  useReincarcareLaExpirare(inscrieri);
  const acum = useAcum();
  const oferte = inscrieri.filter(
    ({ expirare_oferta: expirare }) =>
      expirare !== null && Date.parse(expirare) > acum,
  );
  const getDenumire = useDenumireFacilitate(oferte.length > 0);
  const acceptare = useAcceptOferta();

  return (
    <>
      {acceptare.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(acceptare.error)}
        </StatusMessage>
      )}
      {oferte.map((inscriere) => (
        <OfertaBanner
          key={inscriere.id_inscriere}
          inscriere={inscriere}
          denumire={getDenumire(inscriere.slot.id_facilitate)}
          acum={acum}
          onAccepta={acceptare.mutate}
          isPending={acceptare.isPending}
        />
      ))}
    </>
  );
}
