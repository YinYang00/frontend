import { useSloturiInterval } from '../../hooks/useSloturi.js';
import {
  formatData,
  formatOra,
  grupeazaPeZile,
} from '../../utils/oraRomania.js';
import { getEtichetaSlot } from '../../utils/stariSlot.js';

import IncarcareSloturi from './IncarcareSloturi.jsx';
import NavigarePerioada from './NavigarePerioada.jsx';

/**
 * Un slot din saptamana: intervalul si starea, in culoarea ei.
 * @param {object} props
 * @param {object} props.slot
 */
function SlotScurt({ slot }) {
  const stare = getEtichetaSlot(slot);
  return (
    <li className={`flex flex-col rounded-md px-2 py-1 text-xs ${stare.clase}`}>
      <span className="font-semibold tabular-nums">
        {formatOra(slot.ora_inceput)} – {formatOra(slot.ora_sfarsit)}
      </span>
      <span>{stare.text}</span>
    </li>
  );
}

/**
 * O zi din saptamana, cu sloturile ei si trecerea la vederea pe zi.
 * @param {object} props
 * @param {string} props.data `AAAA-LL-ZZ`.
 * @param {object[]} props.sloturi Sloturile zilei, ordonate (asa vin din API).
 * @param {boolean} props.isInFereastra
 * @param {(data: string) => void} props.onDeschide
 */
function ZiSaptamana({ data, sloturi, isInFereastra, onDeschide }) {
  const titlu = formatData(data);
  if (!isInFereastra) {
    return (
      <section
        aria-label={titlu}
        className="flex min-w-0 flex-col gap-1 rounded-xl border border-dashed border-line p-3 text-muted"
      >
        <h3 className="text-sm font-semibold first-letter:uppercase">
          {titlu}
        </h3>
        <p className="text-xs">În afara ferestrei de rezervare</p>
      </section>
    );
  }
  return (
    <section
      aria-label={titlu}
      className="card flex min-w-0 flex-col gap-2 p-3"
    >
      <h3 className="text-sm font-semibold text-ink first-letter:uppercase">
        {titlu}
      </h3>
      {sloturi.length === 0 ? (
        <p className="text-xs text-muted">Fără sloturi</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {sloturi.map((slot) => (
            <SlotScurt key={slot.id_slot} slot={slot} />
          ))}
        </ul>
      )}
      <button
        type="button"
        className="mt-auto self-start text-xs text-usv hover:underline"
        aria-label={`Vezi ziua ${titlu}`}
        onClick={() => onDeschide(data)}
      >
        Vezi ziua
      </button>
    </section>
  );
}

/**
 * O saptamana, de luni pana duminica, cu sloturile grupate pe zile in ora
 * Romaniei. Pe telefon zilele stau una sub alta, deci pagina nu se
 * deruleaza orizontal; pe ecran lat, pe 7 coloane.
 * @param {object} props
 * @param {object} props.facilitate
 * @param {string[]} props.zile Cele 7 date `AAAA-LL-ZZ`, de luni.
 * @param {string[]} props.zileFereastra Zilele saptamanii din fereastra de
 *   rezervare; doar pentru ele se cer sloturile.
 * @param {(() => void) | null} props.onAnterioara `null` la inceputul
 *   ferestrei de rezervare.
 * @param {(() => void) | null} props.onUrmatoare `null` la capatul ei.
 * @param {(data: string) => void} props.onDeschideZiua
 */
export default function VedereSaptamana({
  facilitate,
  zile,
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

  return (
    <div className="flex flex-col gap-4">
      <NavigarePerioada
        titlu={`${formatData(zile[0])} – ${formatData(zile.at(-1))}`}
        perioada="Săptămâna"
        onAnterioara={onAnterioara}
        onUrmatoare={onUrmatoare}
      />
      <IncarcareSloturi cerere={cerere}>
        {(sloturi) => {
          const sloturiPeZile = grupeazaPeZile(sloturi);
          return (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-7">
              {zile.map((data) => (
                <ZiSaptamana
                  key={data}
                  data={data}
                  sloturi={sloturiPeZile.get(data) ?? []}
                  isInFereastra={zileFereastra.includes(data)}
                  onDeschide={onDeschideZiua}
                />
              ))}
            </div>
          );
        }}
      </IncarcareSloturi>
    </div>
  );
}
