import { useState } from 'react';
import { useSearchParams } from 'react-router';

import StatusMessage from '../../components/StatusMessage.jsx';
import { useSloturi, useSloturiInTimpReal } from '../../hooks/useSloturi.js';
import { getZileBanda, getZileSaptamana } from '../../utils/oraRomania.js';

import IncarcareSloturi from './IncarcareSloturi.jsx';
import SloturiList from './SloturiList.jsx';
import VedereLuna from './VedereLuna.jsx';
import VedereSaptamana from './VedereSaptamana.jsx';

/**
 * Banda cu ziua de azi si urmatoarele 13, derulabila orizontal pe telefon.
 * @param {object} props
 * @param {{data: string, ziSaptamana: string, ziLuna: string}[]} props.zile
 * @param {string} props.ziAleasa Data `AAAA-LL-ZZ` a zilei alese.
 * @param {(data: string) => void} props.onAlege
 */
function BandaZile({ zile, ziAleasa, onAlege }) {
  return (
    <div
      role="group"
      aria-label="Alege ziua"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0"
    >
      {zile.map(({ data, ziSaptamana, ziLuna }) => {
        const isAleasa = data === ziAleasa;
        return (
          <button
            key={data}
            type="button"
            aria-pressed={isAleasa}
            onClick={() => onAlege(data)}
            className={`flex min-w-16 shrink-0 flex-col items-center rounded-lg border px-3 py-2 text-sm ${
              isAleasa
                ? 'border-usv bg-usv text-white'
                : 'border-line bg-white text-ink hover:bg-usv-soft'
            }`}
          >
            <span className="text-xs capitalize">{ziSaptamana}</span>
            <span className="font-semibold">{ziLuna}</span>
          </button>
        );
      })}
    </div>
  );
}

const VEDERI = [
  { cheie: 'zi', text: 'Zi' },
  { cheie: 'saptamana', text: 'Săptămână' },
  { cheie: 'luna', text: 'Lună' },
];

/**
 * Comutatorul intre vederile pe zi, pe saptamana si pe luna.
 * @param {object} props
 * @param {string} props.vedere Cheia vederii curente.
 * @param {(vedere: string) => void} props.onAlege
 */
function ComutatorVedere({ vedere, onAlege }) {
  return (
    <div
      role="group"
      aria-label="Vederea calendarului"
      className="flex self-start rounded-lg border border-line bg-white p-1"
    >
      {VEDERI.map(({ cheie, text }) => (
        <button
          key={cheie}
          type="button"
          aria-pressed={cheie === vedere}
          onClick={() => onAlege(cheie)}
          className={`rounded-md px-3 py-1 text-sm ${
            cheie === vedere
              ? 'bg-usv text-white'
              : 'text-ink hover:bg-usv-soft'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/**
 * Calendarul unei facilitati, pe zi, pe saptamana sau pe luna, in fereastra
 * de rezervare (azi si urmatoarele 13 zile). Actiunea pe slot vine din
 * afara (rezervare la utilizator, blocare la administrator) si apare doar
 * in vederea pe zi.
 * @param {object} props
 * @param {object} props.facilitate Facilitatea din API, cu `id_facilitate`
 *   si `capacitate_maxima`.
 * @param {(slot: object) => import('react').ReactNode} [props.renderActiune]
 */
export default function CalendarSloturi({ facilitate, renderActiune }) {
  const [zile] = useState(getZileBanda);
  // Ziua si vederea stau in adresa (`?zi=&vedere=`), ca revenirea de la
  // autentificare sa deschida acelasi loc; o zi din afara benzii inseamna azi.
  const [parametri, setParametri] = useSearchParams();
  const ziDinAdresa = parametri.get('zi');
  const ziAleasa = zile.some(({ data }) => data === ziDinAdresa)
    ? ziDinAdresa
    : zile[0].data;
  const vedere = VEDERI.some(({ cheie }) => cheie === parametri.get('vedere'))
    ? parametri.get('vedere')
    : 'zi';
  const handleMergiLa = (zi, vedereNoua = vedere) =>
    setParametri(vedereNoua === 'zi' ? { zi } : { zi, vedere: vedereNoua }, {
      replace: true,
    });
  useSloturiInTimpReal(facilitate.id_facilitate);

  return (
    <section aria-label="Calendarul sloturilor" className="flex flex-col gap-4">
      <ComutatorVedere
        vedere={vedere}
        onAlege={(vedereNoua) => handleMergiLa(ziAleasa, vedereNoua)}
      />
      {vedere === 'zi' && (
        <>
          <BandaZile zile={zile} ziAleasa={ziAleasa} onAlege={handleMergiLa} />
          <SloturiZilei
            facilitate={facilitate}
            zi={ziAleasa}
            renderActiune={renderActiune}
          />
        </>
      )}
      {vedere === 'saptamana' && (
        <Saptamana
          facilitate={facilitate}
          zile={zile.map(({ data }) => data)}
          ziAleasa={ziAleasa}
          onMergiLa={handleMergiLa}
        />
      )}
      {vedere === 'luna' && (
        <Luna
          facilitate={facilitate}
          zile={zile.map(({ data }) => data)}
          ziAleasa={ziAleasa}
          onMergiLa={handleMergiLa}
        />
      )}
    </section>
  );
}

/**
 * Saptamana calendaristica (luni-duminica) a zilei alese; se cer doar
 * zilele ei din fereastra de rezervare.
 * @param {object} props
 * @param {object} props.facilitate
 * @param {string[]} props.zile Toate zilele ferestrei, `AAAA-LL-ZZ`.
 * @param {string} props.ziAleasa
 * @param {(zi: string, vedere?: string) => void} props.onMergiLa
 */
function Saptamana({ facilitate, zile, ziAleasa, onMergiLa }) {
  const zileSaptamana = getZileSaptamana(ziAleasa);
  const zileFereastra = zile.filter((data) => zileSaptamana.includes(data));
  return (
    <VedereSaptamana
      facilitate={facilitate}
      zile={zileSaptamana}
      zileFereastra={zileFereastra}
      {...getVecini(zile, zileFereastra, onMergiLa)}
    />
  );
}

/**
 * Navigarea spre perioada anterioara si urmatoare: ziua ferestrei de
 * dinaintea si de dupa perioada afisata, `null` la capetele ferestrei.
 * @param {string[]} zile Toate zilele ferestrei.
 * @param {string[]} zilePerioada Zilele ferestrei din perioada afisata.
 * @param {(zi: string, vedere?: string) => void} onMergiLa
 * @returns {{onAnterioara: (() => void) | null, onUrmatoare: (() => void) | null, onDeschideZiua: (zi: string) => void}}
 */
function getVecini(zile, zilePerioada, onMergiLa) {
  const anterioara = zile[zile.indexOf(zilePerioada[0]) - 1];
  const urmatoare = zile[zile.indexOf(zilePerioada.at(-1)) + 1];
  return {
    onAnterioara: anterioara ? () => onMergiLa(anterioara) : null,
    onUrmatoare: urmatoare ? () => onMergiLa(urmatoare) : null,
    onDeschideZiua: (zi) => onMergiLa(zi, 'zi'),
  };
}

/**
 * Luna zilei alese, cu zilele ei din fereastra de rezervare.
 * @param {object} props
 * @param {object} props.facilitate
 * @param {string[]} props.zile Toate zilele ferestrei, `AAAA-LL-ZZ`.
 * @param {string} props.ziAleasa
 * @param {(zi: string, vedere?: string) => void} props.onMergiLa
 */
function Luna({ facilitate, zile, ziAleasa, onMergiLa }) {
  const luna = ziAleasa.slice(0, 7);
  const zileLunii = zile.filter((data) => data.startsWith(luna));
  return (
    <VedereLuna
      facilitate={facilitate}
      zileFereastra={zileLunii}
      {...getVecini(zile, zileLunii, onMergiLa)}
    />
  );
}

/**
 * Sloturile zilei alese, cu starile de incarcare, eroare si zi goala.
 * @param {object} props
 * @param {object} props.facilitate
 * @param {string} props.zi Data `AAAA-LL-ZZ` a zilei alese.
 * @param {(slot: object) => import('react').ReactNode} [props.renderActiune]
 */
function SloturiZilei({ facilitate, zi, renderActiune }) {
  const cerere = useSloturi(facilitate.id_facilitate, zi);
  return (
    <IncarcareSloturi cerere={cerere}>
      {(sloturi) =>
        sloturi.length === 0 ? (
          <StatusMessage varianta="info">
            Nu există sloturi în această zi.
          </StatusMessage>
        ) : (
          <SloturiList
            sloturi={sloturi}
            capacitate={facilitate.capacitate_maxima}
            renderActiune={renderActiune}
          />
        )
      }
    </IncarcareSloturi>
  );
}
