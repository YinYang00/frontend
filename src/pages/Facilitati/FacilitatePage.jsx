import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';

import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';
import { useFacilitate } from '../../hooks/useFacilitati.js';
import {
  useCreateInscriere,
  useInscrieri,
} from '../../hooks/useListaAsteptare.js';
import { useSesiune } from '../../hooks/useSesiune.js';
import { getAdresaImagine } from '../../utils/imagineFacilitate.js';
import { formatOra } from '../../utils/oraRomania.js';
import { isSlotInceput } from '../../utils/stariSlot.js';

import CalendarSloturi from './CalendarSloturi.jsx';
import RezervareDialog from './RezervareDialog.jsx';

/**
 * Legatura inapoi la lista publica.
 */
function LinkInapoi() {
  return (
    <Link to="/facilitati" className="text-sm text-usv hover:underline">
      ← Înapoi la facilități
    </Link>
  );
}

/**
 * Antetul paginii: legatura inapoi, denumirea, tipul, locatia si, daca
 * exista, imaginea facilitatii.
 * @param {object} props
 * @param {object} props.facilitate
 */
function AntetFacilitate({ facilitate }) {
  return (
    <header className="flex flex-col items-start gap-2">
      <LinkInapoi />
      <h1 className="text-3xl font-normal text-heading">
        {facilitate.denumire}
      </h1>
      <p className="text-sm text-muted">
        {facilitate.tip} · {facilitate.locatie}
      </p>
      {facilitate.imagine && (
        <img
          src={getAdresaImagine(facilitate.imagine)}
          alt={facilitate.denumire}
          className="h-48 w-full max-w-2xl rounded-xl object-cover"
        />
      )}
    </header>
  );
}

/**
 * Actiunea pe un slot: rezervarea pe un slot liber; pe un slot ocupat,
 * inscrierea pe lista de asteptare sau, daca utilizatorul e deja pe ea,
 * pozitia lui.
 * @param {object} props
 * @param {object} props.slot
 * @param {object | undefined} props.inscriere Inscrierea utilizatorului pe
 *   lista slotului.
 * @param {(slot: object) => void} props.onRezerva
 * @param {(slot: object) => void} props.onInscrie
 * @param {boolean} props.isPending True cat timp o inscriere e in curs.
 */
function ActiuneSlot({ slot, inscriere, onRezerva, onInscrie, isPending }) {
  const interval = `${formatOra(slot.ora_inceput)} – ${formatOra(slot.ora_sfarsit)}`;
  // Un slot inceput nu mai primeste rezervari sau inscrieri (YT-120).
  if (isSlotInceput(slot)) {
    return null;
  }
  if (slot.stare === 'Liber') {
    return (
      <button
        type="button"
        className="btn btn-primar"
        aria-label={`Rezervă ${interval}`}
        onClick={() => onRezerva(slot)}
      >
        Rezervă
      </button>
    );
  }
  if (slot.stare !== 'Ocupat') {
    return null;
  }
  if (inscriere) {
    return (
      <span className="eticheta-asteptare">
        Pe lista de așteptare, poziția {inscriere.pozitie}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="btn btn-secundar"
      aria-label={`Intră pe lista de așteptare ${interval}`}
      disabled={isPending}
      onClick={() => onInscrie(slot)}
    >
      Intră pe lista de așteptare
    </button>
  );
}

/**
 * Pagina publica a unei facilitati: detaliile ei si calendarul sloturilor.
 */
export default function FacilitatePage() {
  const { id } = useParams();
  const { data: facilitate, isPending, isError, error } = useFacilitate(id);
  const [slotAles, setSlotAles] = useState(null);
  const inchideDialogul = useCallback(() => setSlotAles(null), []);
  const { stare } = useSesiune();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { data: inscrieri = [] } = useInscrieri({
    enabled: stare === 'autentificat',
  });
  const inscriereNoua = useCreateInscriere();

  // Guest-ul se autentifica si revine aici, in aceeasi zi (`?zi=` din adresa).
  const cuAutentificare = (actiune) => (slot) =>
    stare === 'guest'
      ? navigate('/autentificare', { state: { dela: pathname + search } })
      : actiune(slot);
  const handleRezerva = cuAutentificare(setSlotAles);
  const handleInscrie = cuAutentificare((slot) =>
    inscriereNoua.mutate(slot.id_slot),
  );

  if (isPending) {
    return (
      <StatusMessage varianta="info">Se încarcă facilitatea…</StatusMessage>
    );
  }
  if (isError) {
    return (
      <section className="flex flex-col items-start gap-4">
        <StatusMessage varianta="eroare">
          {getErrorMessage(error)}
        </StatusMessage>
        <LinkInapoi />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <AntetFacilitate facilitate={facilitate} />
      {inscriereNoua.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(inscriereNoua.error)}
        </StatusMessage>
      )}
      <CalendarSloturi
        facilitate={facilitate}
        renderActiune={(slot) => (
          <ActiuneSlot
            slot={slot}
            inscriere={inscrieri.find(
              (inscriere) => inscriere.slot.id_slot === slot.id_slot,
            )}
            onRezerva={handleRezerva}
            onInscrie={handleInscrie}
            isPending={inscriereNoua.isPending}
          />
        )}
      />
      {slotAles && (
        <RezervareDialog
          facilitate={facilitate}
          slot={slotAles}
          onInchide={inchideDialogul}
        />
      )}
    </section>
  );
}
