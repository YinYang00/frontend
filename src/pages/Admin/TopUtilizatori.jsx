import { formatProcent } from './formatStatistici.js';

/**
 * Rata de neonorare a unui utilizator; fara rezervari terminate nu exista.
 * @param {object} props
 * @param {number | null} props.rata
 */
function RataNeonorare({ rata }) {
  if (rata === null) {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">nicio rezervare terminată</span>
      </>
    );
  }
  return formatProcent(rata);
}

/**
 * Tabelul utilizatorilor cu cele mai multe rezervari din perioada.
 * @param {object} props
 * @param {import('../../api/statisticiApi.js').StatisticaUtilizator[]}
 *   props.utilizatori Raspunsul GET /statistici/utilizatori.
 */
export default function TopUtilizatori({ utilizatori }) {
  if (utilizatori.length === 0) {
    return <p className="text-muted">Nicio rezervare în perioada aleasă.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="tabel">
        <caption className="sr-only">
          Topul utilizatorilor după rezervări
        </caption>
        <thead>
          <tr>
            <th scope="col">Utilizator</th>
            <th scope="col">E-mail</th>
            <th scope="col">Rezervări</th>
            <th scope="col">Neonorate</th>
            <th scope="col">Rată de neonorare</th>
          </tr>
        </thead>
        <tbody>
          {utilizatori.map((rand) => (
            <tr key={rand.id_utilizator}>
              <th scope="row">{rand.nume}</th>
              <td className="break-all">{rand.email}</td>
              <td>{rand.numar_rezervari}</td>
              <td>{rand.numar_neonorate}</td>
              <td>
                <RataNeonorare rata={rand.rata_neonorare} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
