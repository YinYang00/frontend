import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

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
function etichetaClopotel(necitite) {
  if (necitite === 0) {
    return 'Notificări';
  }
  return `Notificări, ${necitite} ${necitite === 1 ? 'necitită' : 'necitite'}`;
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
    data_trimiterii: data,
    citita,
  } = notificare;
  return (
    <li
      className={`flex flex-col gap-1 border-b border-line px-4 py-3 last:border-b-0 ${citita ? '' : 'bg-usv/5'}`}
    >
      {/* Notificarile nu au id-ul rezervarii, deci duc la lista lor. */}
      <Link
        to="/rezervari"
        className={`text-sm text-ink hover:text-usv hover:underline ${citita ? '' : 'font-medium'}`}
      >
        {mesaj}
      </Link>
      <div className="flex items-center justify-between gap-2">
        <time dateTime={data} className="text-xs text-muted">
          {formatZi(data)}, {formatOra(data)}
        </time>
        {!citita && (
          <button
            type="button"
            className="text-xs text-usv hover:underline"
            onClick={() => onMarcheaza(id)}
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
      <p role="status" className="px-4 py-3 text-sm text-muted">
        Se încarcă notificările…
      </p>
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
 * Starea panoului: ramane deschis doar pe intrarea din istoric pe care a fost
 * deschis, deci se inchide singur la navigare; Escape il inchide si muta
 * focusul inapoi pe clopotel.
 * @returns {{isDeschis: boolean, comuta: () => void, butonRef: object}}
 */
function usePanou() {
  const { key } = useLocation();
  const [deschisPe, setDeschisPe] = useState(null);
  const butonRef = useRef(null);
  const isDeschis = deschisPe === key;

  useEffect(() => {
    if (!isDeschis) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDeschisPe(null);
        butonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isDeschis]);

  const comuta = () => setDeschisPe(isDeschis ? null : key);
  return { isDeschis, comuta, butonRef };
}

/**
 * Centrul de notificari din antet, pentru utilizatorul autentificat:
 * clopotelul cu numarul notificarilor necitite si panoul cu lista lor.
 * Lista se actualizeaza in timp real.
 */
export default function CentruNotificari() {
  const query = useNotificari();
  useNotificariInTimpReal();
  const necitite = (query.data ?? []).filter(({ citita }) => !citita).length;
  const { isDeschis, comuta, butonRef } = usePanou();
  const idPanou = useId();
  const idTitlu = useId();

  return (
    <div className="md:relative">
      <button
        ref={butonRef}
        type="button"
        className="btn btn-secundar relative"
        aria-label={etichetaClopotel(necitite)}
        aria-expanded={isDeschis}
        aria-controls={idPanou}
        onClick={comuta}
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
