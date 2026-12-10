import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';
import {
  useCancelRezervare,
  useCheckInRezervare,
  useRezervare,
} from '../../hooks/useRezervari.js';
import { formatOra, formatZi } from '../../utils/oraRomania.js';

import AnulareDialog from './AnulareDialog.jsx';
import CheckInRezervare from './CheckInRezervare.jsx';
import {
  getEticheta,
  isAnulabila,
  isAsteaptaCheckIn,
} from './etichetaRezervare.js';

const HTTP_NOT_FOUND = 404;

const MESAJ_NEGASITA = 'Rezervarea nu există.';

// Cat de des se reciteste ora, ca butonul "Check-in" sa se activeze si sa se
// dezactiveze la timp cat pagina ramane deschisa.
const INTERVAL_CEAS_MS = 15_000;

// Id-ul unei rezervari e un numar intreg pozitiv; altfel backend-ul ar da 400.
const FORMAT_ID_REZERVARE = /^[1-9]\d*$/;

/**
 * Legatura inapoi la lista rezervarilor.
 */
function LinkInapoi() {
  return (
    <Link to="/rezervari" className="text-sm text-usv hover:underline">
      ← Înapoi la rezervări
    </Link>
  );
}

/**
 * Mesajul de eroare al paginii, cu legatura inapoi la lista rezervarilor.
 * @param {object} props
 * @param {string} props.mesaj
 */
function EroareRezervare({ mesaj }) {
  return (
    <section className="flex flex-col items-start gap-4">
      <StatusMessage varianta="eroare">{mesaj}</StatusMessage>
      <LinkInapoi />
    </section>
  );
}

/**
 * Un rand din detaliile rezervarii: denumirea si valoarea lui.
 * @param {object} props
 * @param {string} props.termen
 * @param {import('react').ReactNode} props.children
 */
function Detaliu({ termen, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium uppercase text-muted">{termen}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

/**
 * Detaliile rezervarii: ziua, intervalul, eticheta si codul.
 * @param {object} props
 * @param {object} props.rezervare
 * @param {number} props.acum Momentul de acum, in milisecunde.
 */
function DetaliiRezervare({ rezervare, acum }) {
  const { slot } = rezervare;
  return (
    <dl className="card flex flex-col gap-4 p-4">
      <Detaliu termen="Ziua">{formatZi(slot.ora_inceput)}</Detaliu>
      <Detaliu termen="Interval">
        <span className="tabular-nums">
          {formatOra(slot.ora_inceput)} – {formatOra(slot.ora_sfarsit)}
        </span>
      </Detaliu>
      <Detaliu termen="Stare">{getEticheta(rezervare, acum)}</Detaliu>
      <Detaliu termen="Codul rezervării">
        <span className="font-mono break-all">{rezervare.cod_qr}</span>
      </Detaliu>
    </dl>
  );
}

/**
 * Butonul "Anuleaza", cat timp rezervarea e activa si slotul nu a inceput,
 * cu dialogul de confirmare si eroarea anularii.
 * @param {object} props
 * @param {object} props.rezervare
 * @param {number} props.acum Momentul de acum, in milisecunde.
 * @param {() => void} props.onInchide Apelat cand se inchide dialogul.
 */
function AnulareRezervare({ rezervare, acum, onInchide }) {
  const anulare = useCancelRezervare();
  const [showConfirmare, setShowConfirmare] = useState(false);
  return (
    <>
      {anulare.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(anulare.error)}
        </StatusMessage>
      )}
      {isAnulabila(rezervare, acum) && (
        <button
          type="button"
          className="btn btn-secundar self-start"
          disabled={anulare.isPending}
          onClick={() => setShowConfirmare(true)}
        >
          Anulează
        </button>
      )}
      {showConfirmare && (
        <AnulareDialog
          rezervare={rezervare}
          acum={acum}
          anulare={anulare}
          onInchide={() => {
            setShowConfirmare(false);
            onInchide();
          }}
        />
      )}
    </>
  );
}

/**
 * Pagina detaliilor unei rezervari, doar pentru utilizatorii autentificati:
 * facilitatea, ziua, intervalul, eticheta si codul rezervarii, codul QR si
 * "Check-in" cat timp rezervarea e Confirmata si slotul nu s-a terminat, plus
 * "Anuleaza" cat timp rezervarea e activa si slotul nu a inceput.
 */
export default function RezervarePage() {
  const { id } = useParams();
  const idValid = FORMAT_ID_REZERVARE.test(id);
  const {
    data: rezervare,
    isPending,
    isError,
    error,
  } = useRezervare(id, {
    enabled: idValid,
  });
  // Ora se reciteste si dupa anulare, ca butoanele sa arate starea noua.
  const [acum, setAcum] = useState(Date.now);
  useEffect(() => {
    const idCeas = setInterval(() => setAcum(Date.now()), INTERVAL_CEAS_MS);
    return () => clearInterval(idCeas);
  }, []);
  const checkIn = useCheckInRezervare(id);

  if (!idValid) {
    return <EroareRezervare mesaj={MESAJ_NEGASITA} />;
  }
  if (isPending) {
    return (
      <StatusMessage varianta="info">Se încarcă rezervarea…</StatusMessage>
    );
  }
  if (isError) {
    // Backend-ul da 404 si pentru rezervarea altui utilizator, ca sa nu se
    // afle ca exista.
    const mesaj =
      error?.response?.status === HTTP_NOT_FOUND
        ? MESAJ_NEGASITA
        : getErrorMessage(error);
    return <EroareRezervare mesaj={mesaj} />;
  }

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col items-start gap-2">
        <LinkInapoi />
        <h1 className="text-3xl font-normal text-heading">
          {rezervare.facilitate.denumire}
        </h1>
      </header>
      {checkIn.isSuccess && (
        <StatusMessage varianta="succes">
          Prezența ta a fost confirmată.
        </StatusMessage>
      )}
      {/* Eroarea sta pe pagina, nu langa cod: daca rezervarea nu mai e
          activa, codul dispare dupa reincarcare, dar mesajul ramane. */}
      {checkIn.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(checkIn.error)}
        </StatusMessage>
      )}
      {isAsteaptaCheckIn(rezervare, acum) && (
        <CheckInRezervare rezervare={rezervare} acum={acum} checkIn={checkIn} />
      )}
      <DetaliiRezervare rezervare={rezervare} acum={acum} />
      <AnulareRezervare
        rezervare={rezervare}
        acum={acum}
        onInchide={() => setAcum(Date.now())}
      />
    </section>
  );
}
