import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';
import { useCreateRezervare } from '../../hooks/useRezervari.js';
import { useSlotLaZi } from '../../hooks/useSloturi.js';
import { formatOra, formatZi } from '../../utils/oraRomania.js';

const HTTP_NOT_FOUND = 404;
const MESAJ_OCUPAT = 'Slotul tocmai a fost ocupat';
// Serverul refuza cu SLOT_OCUPAT si slotul inceput sau blocat pentru
// mentenanta; doar acest mesaj inseamna ca nu mai sunt locuri (YT-120).
const MESAJ_SERVER_FARA_LOCURI = 'Slotul nu mai are locuri libere.';

/**
 * Daca serverul a refuzat rezervarea pentru ca slotul nu mai primeste
 * rezervari (fara locuri, inceput sau in mentenanta).
 * @param {unknown} error
 * @returns {boolean}
 */
function isRefuzSlotOcupat(error) {
  return error?.response?.data?.cod === 'SLOT_OCUPAT';
}

/**
 * Mesajul unei rezervari refuzate. Pentru slotul ocupat intre timp sau sters
 * textul e al interfetei; restul refuzurilor, inclusiv slotul inceput sau in
 * mentenanta, au mesajul serverului.
 * @param {unknown} error
 * @returns {string}
 */
function getMesajRefuz(error) {
  if (
    isRefuzSlotOcupat(error) &&
    error.response.data.mesaj === MESAJ_SERVER_FARA_LOCURI
  ) {
    return MESAJ_OCUPAT;
  }
  if (error?.response?.status === HTTP_NOT_FOUND) {
    return 'Slotul nu mai există';
  }
  return getErrorMessage(error);
}

/**
 * Facilitatea, ziua si intervalul slotului rezervat.
 * @param {object} props
 * @param {object} props.facilitate
 * @param {object} props.slot
 */
function DetaliiSlot({ facilitate, slot }) {
  return (
    <dl className="mt-3 text-sm text-ink">
      <dt className="sr-only">Facilitatea</dt>
      <dd className="font-medium">{facilitate.denumire}</dd>
      <dt className="sr-only">Ziua</dt>
      <dd className="capitalize">{formatZi(slot.ora_inceput)}</dd>
      <dt className="sr-only">Intervalul</dt>
      <dd className="tabular-nums">
        {formatOra(slot.ora_inceput)} – {formatOra(slot.ora_sfarsit)}
      </dd>
    </dl>
  );
}

/**
 * Refuzul sau confirmarea rezervarii, cu link spre detaliile ei, si anuntul
 * ca slotul nu se mai poate rezerva.
 * @param {object} props
 * @param {import('@tanstack/react-query').UseMutationResult} props.rezervare
 * @param {boolean} props.isOcupat
 */
function RezultatRezervare({ rezervare, isOcupat }) {
  const refuz = rezervare.isError ? getMesajRefuz(rezervare.error) : null;
  // Un refuz SLOT_OCUPAT spune deja de ce slotul nu se poate rezerva.
  const isRefuzSlot = isRefuzSlotOcupat(rezervare.error);
  return (
    <div className="mt-4 flex flex-col gap-3">
      {refuz && <StatusMessage varianta="eroare">{refuz}</StatusMessage>}
      {isOcupat && !isRefuzSlot && (
        <StatusMessage varianta="eroare">{MESAJ_OCUPAT}</StatusMessage>
      )}
      {rezervare.isSuccess && (
        <>
          <StatusMessage varianta="succes">Rezervare confirmată</StatusMessage>
          <Link
            to={`/rezervari/${rezervare.data.id_rezervare}`}
            className="text-sm text-usv hover:underline"
          >
            Vezi detaliile rezervării
          </Link>
        </>
      )}
    </div>
  );
}

/**
 * Dialogul de rezervare a unui slot liber. Se inchide cu Escape, cu
 * atingerea in afara lui sau cu butonul Inchide; focusul revine apoi pe
 * elementul care l-a deschis.
 * @param {object} props
 * @param {object} props.facilitate
 * @param {object} props.slot
 * @param {() => void} props.onInchide
 */
export default function RezervareDialog({ facilitate, slot, onInchide }) {
  const rezervare = useCreateRezervare();
  const slotLaZi = useSlotLaZi(slot);
  // Un slot in mentenanta e anuntat la fel: si serverul il refuza cu
  // SLOT_OCUPAT. Cat cererea e in curs si dupa succes, ultimul loc poate fi
  // chiar al utilizatorului.
  const isOcupat =
    !rezervare.isPending && !rezervare.isSuccess && slotLaZi.stare !== 'Liber';
  const refInchide = useRef(null);
  // Cat cererea e in curs dialogul ramane deschis: altfel utilizatorul n-ar
  // afla daca rezervarea s-a facut.
  const handleInchide = rezervare.isPending ? undefined : onInchide;

  useEffect(() => {
    const deschizator = document.activeElement;
    refInchide.current.focus();
    return () => deschizator?.focus();
  }, []);

  useEffect(() => {
    if (!handleInchide) {
      return undefined;
    }
    const handleKeyDown = (event) => event.key === 'Escape' && handleInchide();
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleInchide]);

  return (
    <div className="fixed inset-0 z-10 flex items-end justify-center p-4 sm:items-center">
      {/* Fundalul: atingerea lui inchide dialogul; tastatura are Escape. */}
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        className="absolute inset-0 bg-ink/40"
        onClick={handleInchide}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rezervare-titlu"
        className="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 id="rezervare-titlu" className="text-lg font-semibold text-ink">
          Rezervă slotul
        </h2>
        <DetaliiSlot facilitate={facilitate} slot={slot} />
        <RezultatRezervare rezervare={rezervare} isOcupat={isOcupat} />
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={refInchide}
            type="button"
            className="btn btn-secundar"
            onClick={handleInchide}
          >
            Închide
          </button>
          {!rezervare.isSuccess && (
            <button
              type="button"
              className="btn btn-primar"
              disabled={rezervare.isPending || isOcupat}
              onClick={() => rezervare.mutate(slot.id_slot)}
            >
              {rezervare.isPending ? 'Se rezervă…' : 'Rezervă locul'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
