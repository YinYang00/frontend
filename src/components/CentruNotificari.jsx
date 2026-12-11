import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';

import { getErrorMessage } from '../api/httpClient.js';
import {
  useMarkCitita,
  useNotificari,
  useNotificariInTimpReal,
} from '../hooks/useNotificari.js';
import { formatOra, formatZi } from '../utils/oraRomania.js';

import Icon from './Icon.jsx';
import StatusMessage from './StatusMessage.jsx';

/**
 * Numele accesibil al clopotelului, cu numarul necititelor.
 * @param {number} necitite
 * @returns {string}
 */
function getEtichetaClopotel(necitite) {
  if (necitite === 0) {
    return 'Notificări';
  }
  return `Notificări, ${necitite} ${necitite === 1 ? 'necitită' : 'necitite'}`;
}

/**
 * Textul pentru cititorul de ecran cand sosesc notificari necitite pe care
 * lista de dinainte nu le avea; la prima incarcare nu se anunta nimic.
 * @param {object[] | undefined} notificari Lista curenta.
 * @returns {{text: string, nr: number}} `nr` creste la fiecare anunt, ca
 *   acelasi text sa se anunte din nou.
 */
function useAnuntNotificariNoi(notificari) {
  const [anterioare, setAnterioare] = useState(notificari);
  const [anunt, setAnunt] = useState({ text: '', nr: 0 });
  // Se compara in timpul randarii cu lista de dinainte, nu intr-un efect.
  if (notificari !== anterioare) {
    setAnterioare(notificari);
    if (anterioare && notificari) {
      const idsVechi = new Set(anterioare.map(({ id_notificare: id }) => id));
      const noi = notificari.filter(
        ({ id_notificare: id, citita }) => !citita && !idsVechi.has(id),
      );
      if (noi.length === 1) {
        setAnunt({
          text: `Notificare nouă: ${noi[0].mesaj}`,
          nr: anunt.nr + 1,
        });
      } else if (noi.length > 1) {
        setAnunt({ text: `${noi.length} notificări noi`, nr: anunt.nr + 1 });
      }
    }
  }
  return anunt;
}

/**
 * Inchide panoul la un clic in afara elementului dat.
 * @param {boolean} isDeschis
 * @param {{current: HTMLElement | null}} containerRef Butonul si panoul.
 * @param {() => void} onInchide
 */
function useInchidereLaClicInAfara(isDeschis, containerRef, onInchide) {
  useEffect(() => {
    if (!isDeschis) {
      return undefined;
    }
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        onInchide();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isDeschis, containerRef, onInchide]);
}

/**
 * O notificare din lista: mesajul, care duce la rezervarile utilizatorului,
 * ora trimiterii si, cat e necitita, butonul de marcare.
 * @param {object} props
 * @param {object} props.notificare
 * @param {(idNotificare: number) => void} props.onMarcheaza
 */
function NotificareItem({ notificare, onMarcheaza }) {
  const {
    id_notificare: id,
    mesaj,
    data_trimiterii: dataTrimiterii,
    citita,
  } = notificare;
  const linkRef = useRef(null);
  const idMesaj = useId();
  // Dupa marcare butonul dispare; focusul trece pe notificare, ca sa nu
  // ajunga pe inceputul paginii.
  const handleMarcheaza = () => {
    linkRef.current?.focus();
    onMarcheaza(id);
  };
  return (
    <li
      className={`flex flex-col gap-1 border-b border-line px-4 py-3 last:border-b-0 ${citita ? '' : 'bg-usv/5'}`}
    >
      {/* Notificarile nu au id-ul rezervarii, deci duc la lista lor. */}
      <Link
        ref={linkRef}
        to="/rezervari"
        className={`text-sm text-ink hover:text-usv hover:underline ${citita ? '' : 'font-medium'}`}
      >
        {/* Starea se aude, nu doar se vede din fundal si din font. */}
        <span className="sr-only">{citita ? 'Citită:' : 'Necitită:'}</span>{' '}
        <span id={idMesaj}>{mesaj}</span>
      </Link>
      <div className="flex items-center justify-between gap-2">
        <time dateTime={dataTrimiterii} className="text-xs text-muted">
          {formatZi(dataTrimiterii)}, {formatOra(dataTrimiterii)}
        </time>
        {!citita && (
          <button
            type="button"
            className="text-xs text-usv hover:underline"
            aria-describedby={idMesaj}
            onClick={handleMarcheaza}
          >
            Marchează ca citită
          </button>
        )}
      </div>
    </li>
  );
}

/**
 * Continutul panoului: notificarile sau starea cererii lor.
 * @param {object} props
 * @param {import('@tanstack/react-query').UseQueryResult<object[]>} props.query
 * @param {string} props.idTitlu Id-ul titlului care numeste lista.
 */
function ListaNotificari({ query, idTitlu }) {
  const marcare = useMarkCitita();
  if (query.isPending) {
    return (
      <StatusMessage varianta="info">Se încarcă notificările…</StatusMessage>
    );
  }
  if (query.isError) {
    return (
      <StatusMessage varianta="eroare">
        {getErrorMessage(query.error)}
      </StatusMessage>
    );
  }
  if (query.data.length === 0) {
    return <p className="px-4 py-3 text-sm text-muted">Nu ai notificări.</p>;
  }
  return (
    <>
      {marcare.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(marcare.error)}
        </StatusMessage>
      )}
      <ul aria-labelledby={idTitlu} className="max-h-96 overflow-y-auto">
        {query.data.map((notificare) => (
          <NotificareItem
            key={notificare.id_notificare}
            notificare={notificare}
            onMarcheaza={marcare.mutate}
          />
        ))}
      </ul>
    </>
  );
}

/**
 * Centrul de notificari din antet, pentru utilizatorul autentificat:
 * clopotelul cu numarul notificarilor necitite si panoul cu lista lor.
 * Lista se actualizeaza in timp real, iar notificarile noi se anunta
 * cititorului de ecran. Antetul tine starea panoului, ca sa nu fie deschis
 * odata cu meniul.
 * @param {object} props
 * @param {boolean} props.isDeschis
 * @param {() => void} props.onComuta Deschide sau inchide panoul.
 * @param {() => void} props.onInchide Inchide panoul, la un clic in afara lui.
 * @param {import('react').Ref<HTMLButtonElement>} props.butonRef Ref-ul
 *   clopotelului, pe care revine focusul dupa Escape.
 */
export default function CentruNotificari({
  isDeschis,
  onComuta,
  onInchide,
  butonRef,
}) {
  const query = useNotificari();
  useNotificariInTimpReal();
  const necitite = (query.data ?? []).filter(({ citita }) => !citita).length;
  const anunt = useAnuntNotificariNoi(query.data);
  const containerRef = useRef(null);
  useInchidereLaClicInAfara(isDeschis, containerRef, onInchide);
  const idPanou = useId();
  const idTitlu = useId();

  return (
    <div ref={containerRef} className="md:relative">
      <p aria-live="polite" className="sr-only">
        {/* Un element nou la fiecare anunt: acelasi text se citeste din nou. */}
        <span key={anunt.nr}>{anunt.text}</span>
      </p>
      <button
        ref={butonRef}
        type="button"
        className="btn btn-secundar relative px-2.5"
        aria-label={getEtichetaClopotel(necitite)}
        aria-expanded={isDeschis}
        aria-controls={idPanou}
        onClick={onComuta}
      >
        <Icon nume="clopotel" />
        {necitite > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-red-600 px-1 text-center text-xs font-semibold text-white"
          >
            {necitite}
          </span>
        )}
      </button>
      <div
        id={idPanou}
        hidden={!isDeschis}
        className="absolute inset-x-4 z-20 mt-2 overflow-hidden rounded-lg border border-line bg-white shadow-lg md:inset-x-auto md:right-0 md:w-96"
      >
        <h2 id={idTitlu} className="border-b border-line px-4 py-3 font-medium">
          Notificări
        </h2>
        {isDeschis && <ListaNotificari query={query} idTitlu={idTitlu} />}
      </div>
    </div>
  );
}
