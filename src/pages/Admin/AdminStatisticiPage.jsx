import { useState } from 'react';

import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';
import { useOcupare, useTopUtilizatori } from '../../hooks/useStatistici.js';
import { addZile, getAziRomania } from '../../utils/oraRomania.js';

import ExportOcupareCsv from './ExportOcupareCsv.jsx';
import OcupareFacilitati from './OcupareFacilitati.jsx';
import PerioadaStatistici from './PerioadaStatistici.jsx';
import TopUtilizatori from './TopUtilizatori.jsx';

// Perioada aratata la deschidere: ultimele 30 de zile, cu azi inclusiv.
const ZILE_PERIOADA_IMPLICITA = 30;

/**
 * Perioada implicita a statisticilor.
 * @returns {import('../../api/statisticiApi.js').Perioada}
 */
function getPerioadaImplicita() {
  const azi = getAziRomania();
  return { de_la: addZile(azi, 1 - ZILE_PERIOADA_IMPLICITA), pana_la: azi };
}

/**
 * O sectiune a paginii, cu starea cererii ei: se incarca, eroare sau datele.
 * @param {object} props
 * @param {string} props.id Prefixul id-ului titlului.
 * @param {string} props.titlu
 * @param {import('@tanstack/react-query').UseQueryResult} props.cerere
 * @param {(data: unknown) => import('react').ReactNode} props.children
 *   Continutul, randat doar cu datele primite.
 * @param {import('react').ReactNode} [props.actiuni] Butoanele din antet.
 */
function SectiuneStatistici({ id, titlu, cerere, children, actiuni }) {
  return (
    <section
      aria-labelledby={`${id}-titlu`}
      className="card flex flex-col gap-4 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-titlu`} className="text-xl font-semibold text-ink">
          {titlu}
        </h2>
        {actiuni}
      </div>
      {cerere.isPending && (
        <StatusMessage varianta="info">Se încarcă…</StatusMessage>
      )}
      {cerere.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(cerere.error)}
        </StatusMessage>
      )}
      {cerere.isSuccess && children(cerere.data)}
    </section>
  );
}

/**
 * Pagina de statistici a administratorului (YT-98): ocuparea facilitatilor
 * si topul utilizatorilor intr-o perioada.
 */
export default function AdminStatisticiPage() {
  const [perioada, setPerioada] = useState(getPerioadaImplicita);
  const ocupare = useOcupare(perioada);
  const topUtilizatori = useTopUtilizatori(perioada);

  return (
    <section className="flex flex-col gap-8">
      <h1 className="text-3xl font-semibold text-ink">Statistici</h1>
      <PerioadaStatistici perioada={perioada} onSchimbare={setPerioada} />
      <SectiuneStatistici
        id="ocupare"
        titlu="Gradul de ocupare"
        cerere={ocupare}
        actiuni={<ExportOcupareCsv perioada={perioada} />}
      >
        {(data) => <OcupareFacilitati ocupare={data} />}
      </SectiuneStatistici>
      <SectiuneStatistici
        id="utilizatori"
        titlu="Topul utilizatorilor"
        cerere={topUtilizatori}
      >
        {(data) => <TopUtilizatori utilizatori={data} />}
      </SectiuneStatistici>
    </section>
  );
}
