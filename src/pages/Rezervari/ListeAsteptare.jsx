import { useId, useState } from 'react';

import { getErrorMessage } from '../../api/httpClient.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import StatusMessage from '../../components/StatusMessage.jsx';
import {
  useDeleteInscriere,
  useDenumireFacilitate,
  useInscrieri,
} from '../../hooks/useListaAsteptare.js';
import { formatOra, formatZi } from '../../utils/oraRomania.js';

/**
 * O inscriere din lista: facilitatea, ziua, intervalul, pozitia si butonul
 * "Retrage-te".
 * @param {object} props
 * @param {object} props.inscriere
 * @param {string} props.denumire
 * @param {() => void} props.onRetrage
 * @param {boolean} props.isPending True cat timp o retragere e in curs.
 */
function InscriereItem({ inscriere, denumire, onRetrage, isPending }) {
  const { pozitie, slot } = inscriere;
  return (
    <li className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="flex flex-col gap-1">
        <span className="font-semibold text-ink">{denumire}</span>
        <span className="text-sm text-muted">
          {formatZi(slot.ora_inceput)},{' '}
          <span className="tabular-nums">
            {formatOra(slot.ora_inceput)} – {formatOra(slot.ora_sfarsit)}
          </span>
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="eticheta-asteptare">Poziția {pozitie}</span>
        <button
          type="button"
          className="btn btn-secundar"
          aria-label={`Retrage-te de pe lista ${denumire}, ${formatZi(slot.ora_inceput)}, ${formatOra(slot.ora_inceput)}`}
          disabled={isPending}
          onClick={onRetrage}
        >
          Retrage-te
        </button>
      </div>
    </li>
  );
}

/**
 * Sectiunea "Liste de asteptare" din "Rezervarile mele": inscrierile
 * utilizatorului, cu pozitia si retragerea dupa confirmare. Lipseste cand nu
 * are inscrieri.
 */
export default function ListeAsteptare() {
  const idTitlu = useId();
  const { data: inscrieri = [], isError, error } = useInscrieri();
  const getDenumire = useDenumireFacilitate(inscrieri.length > 0);
  const retragere = useDeleteInscriere();
  const [deRetras, setDeRetras] = useState(null);

  if (isError) {
    return (
      <StatusMessage varianta="eroare">{getErrorMessage(error)}</StatusMessage>
    );
  }
  if (inscrieri.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby={idTitlu} className="flex flex-col gap-3">
      <h2 id={idTitlu} className="text-xl font-normal text-heading">
        Liste de așteptare
      </h2>
      {retragere.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(retragere.error)}
        </StatusMessage>
      )}
      <ul className="flex flex-col gap-3">
        {inscrieri.map((inscriere) => (
          <InscriereItem
            key={inscriere.id_inscriere}
            inscriere={inscriere}
            denumire={getDenumire(inscriere.slot.id_facilitate)}
            onRetrage={() => setDeRetras(inscriere)}
            isPending={retragere.isPending}
          />
        ))}
      </ul>
      {deRetras && (
        <ConfirmDialog
          titlu="Te retragi de pe listă?"
          mesaj={`${getDenumire(deRetras.slot.id_facilitate)}, ${formatZi(deRetras.slot.ora_inceput)}, ${formatOra(deRetras.slot.ora_inceput)}. Îți pierzi poziția ${deRetras.pozitie}.`}
          isPending={retragere.isPending}
          textConfirmare="Retrage-te"
          textInCurs="Se retrage…"
          onConfirm={() =>
            retragere.mutate(deRetras.id_inscriere, {
              onSettled: () => setDeRetras(null),
            })
          }
          onCancel={() => setDeRetras(null)}
        />
      )}
    </section>
  );
}
