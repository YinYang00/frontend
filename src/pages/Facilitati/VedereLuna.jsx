import { useSloturiInterval } from '../../hooks/useSloturi.js';
import {
  formatData,
  formatLuna,
  getSaptamaniLuna,
  grupeazaPeZile,
} from '../../utils/oraRomania.js';

import IncarcareSloturi from './IncarcareSloturi.jsx';
import NavigarePerioada from './NavigarePerioada.jsx';

const ZILE_SAPTAMANA = [
  ['L', 'luni'],
  ['Ma', 'marți'],
  ['Mi', 'miercuri'],
  ['J', 'joi'],
  ['V', 'vineri'],
  ['S', 'sâmbătă'],
  ['D', 'duminică'],
];

/**
 * Textul cu sloturile libere ale unei zile.
 * @param {number} numar
 * @returns {string}
 */
function formatSloturiLibere(numar) {
  if (numar === 0) {
    return 'niciun slot liber';
  }
  return numar === 1 ? '1 slot liber' : `${numar} sloturi libere`;
}

/**
 * O zi din grila lunii. O zi din fereastra de rezervare care are sloturi e
 * buton spre vederea pe zi, verde daca are sloturi libere; celelalte zile
 * arata doar numarul, estompat in afara ferestrei.
 * @param {object} props
 * @param {string} props.data `AAAA-LL-ZZ`.
 * @param {boolean} props.isInFereastra
 * @param {object[]} props.sloturi Sloturile zilei.
 * @param {(data: string) => void} props.onDeschide
 */
function ZiLuna({ data, isInFereastra, sloturi, onDeschide }) {
  const zi = Number(data.slice(8));
  if (isInFereastra && sloturi.length > 0) {
    const libere = sloturi.filter((slot) => slot.stare === 'Liber').length;
    return (
      <td className="p-0.5">
        <button
          type="button"
          aria-label={`${formatData(data)}, ${formatSloturiLibere(libere)}`}
          onClick={() => onDeschide(data)}
          className={`flex w-full flex-col items-center rounded-md py-2 hover:ring-2 hover:ring-usv ${
            libere > 0
              ? 'bg-success-soft text-success'
              : 'bg-placeholder text-muted'
          }`}
        >
          <span className="font-semibold">{zi}</span>
          <span className="text-[10px]">{libere} lib.</span>
        </button>
      </td>
    );
  }
  return (
    <td
      className={`p-0.5 text-center ${isInFereastra ? 'text-ink' : 'text-muted opacity-50'}`}
    >
      <span className="block py-2">{zi}</span>
    </td>
  );
}

/**
 * Luna, ca grila de luni pana duminica: zilele din fereastra de rezervare
 * duc la vederea pe zi, iar cele cu locuri libere sunt verzi. Grila are 7
 * coloane inguste, deci incape pe telefon.
 * @param {object} props
 * @param {object} props.facilitate
 * @param {string[]} props.zileFereastra Zilele lunii din fereastra de
 *   rezervare, `AAAA-LL-ZZ`, in ordine.
 * @param {(() => void) | null} props.onAnterioara
 * @param {(() => void) | null} props.onUrmatoare
 * @param {(data: string) => void} props.onDeschideZiua
 */
export default function VedereLuna({
  facilitate,
  zileFereastra,
  onAnterioara,
  onUrmatoare,
  onDeschideZiua,
}) {
  const cerere = useSloturiInterval(
    facilitate.id_facilitate,
    zileFereastra[0],
    zileFereastra.at(-1),
  );
  const titlu = formatLuna(zileFereastra[0]);

  return (
    <div className="flex flex-col gap-4">
      <NavigarePerioada
        titlu={titlu}
        perioada="Luna"
        onAnterioara={onAnterioara}
        onUrmatoare={onUrmatoare}
      />
      <IncarcareSloturi cerere={cerere}>
        {(sloturi) => {
          const sloturiPeZile = grupeazaPeZile(sloturi);
          return (
            <table className="w-full max-w-md table-fixed text-sm">
              <caption className="sr-only">{titlu}</caption>
              <thead>
                <tr>
                  {ZILE_SAPTAMANA.map(([scurt, lung]) => (
                    <th
                      key={scurt}
                      scope="col"
                      abbr={lung}
                      className="py-1 text-xs font-medium text-muted"
                    >
                      {scurt}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {getSaptamaniLuna(zileFereastra[0]).map((saptamana) => (
                  <tr key={saptamana[0].data}>
                    {saptamana.map(({ data, isInLuna }) =>
                      isInLuna ? (
                        <ZiLuna
                          key={data}
                          data={data}
                          isInFereastra={zileFereastra.includes(data)}
                          sloturi={sloturiPeZile.get(data) ?? []}
                          onDeschide={onDeschideZiua}
                        />
                      ) : (
                        <td key={data} />
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        }}
      </IncarcareSloturi>
    </div>
  );
}
