import { useId } from 'react';

import { formatOre, formatProcent } from './formatStatistici.js';

const TITLU_TABEL = 'Gradul de ocupare pe facilități';

/**
 * Graficul cu bare al ocuparii. Cititoarele de ecran il citesc ca o imagine
 * descrisa de tabelul de sub el, care are aceleasi valori.
 * @param {object} props
 * @param {import('../../api/statisticiApi.js').StatisticaOcupare[]} props.ocupare
 */
function GraficOcupare({ ocupare }) {
  const idDescriere = useId();
  return (
    <figure
      role="img"
      aria-label="Grafic cu bare: gradul de ocupare pe facilități"
      aria-describedby={idDescriere}
      className="flex flex-col gap-3"
    >
      <p id={idDescriere} className="sr-only">
        Valorile sunt în tabelul „{TITLU_TABEL}” de mai jos.
      </p>
      {ocupare.map((rand) => (
        <div key={rand.id_facilitate} className="flex flex-col gap-1">
          <div className="flex justify-between text-sm">
            <span className="font-medium text-ink">{rand.denumire}</span>
            <span className="text-muted">
              {formatProcent(rand.rata_ocupare)}
            </span>
          </div>
          <svg className="h-3 w-full" aria-hidden="true">
            <rect width="100%" height="100%" rx="6" className="fill-page" />
            <rect
              width={`${Math.min(rand.rata_ocupare, 1) * 100}%`}
              height="100%"
              rx="6"
              className="fill-usv"
            />
          </svg>
        </div>
      ))}
    </figure>
  );
}

/**
 * Ocuparea pe facilitati: graficul cu bare si tabelul cu aceleasi valori.
 * @param {object} props
 * @param {import('../../api/statisticiApi.js').StatisticaOcupare[]} props.ocupare
 */
export default function OcupareFacilitati({ ocupare }) {
  if (ocupare.length === 0) {
    return <p className="text-muted">Nu există facilități.</p>;
  }
  return (
    <>
      <GraficOcupare ocupare={ocupare} />
      <div className="overflow-x-auto">
        <table className="tabel">
          <caption className="sr-only">{TITLU_TABEL}</caption>
          <thead>
            <tr>
              <th scope="col">Facilitate</th>
              <th scope="col">Ore rezervate</th>
              <th scope="col">Ore disponibile</th>
              <th scope="col">Ocupare</th>
            </tr>
          </thead>
          <tbody>
            {ocupare.map((rand) => (
              <tr key={rand.id_facilitate}>
                <th scope="row">{rand.denumire}</th>
                <td>{formatOre(rand.ore_rezervate)}</td>
                <td>{formatOre(rand.ore_disponibile)}</td>
                <td>{formatProcent(rand.rata_ocupare)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
