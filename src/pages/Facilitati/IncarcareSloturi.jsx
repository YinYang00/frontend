import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';

/**
 * Starile de incarcare si de eroare ale unei cereri de sloturi, la fel in
 * toate vederile calendarului; dupa incarcare afiseaza `children(sloturi)`.
 * @param {object} props
 * @param {import('@tanstack/react-query').UseQueryResult<object[]>} props.cerere
 * @param {(sloturi: object[]) => import('react').ReactNode} props.children
 */
export default function IncarcareSloturi({ cerere, children }) {
  if (cerere.isPending) {
    return <StatusMessage varianta="info">Se încarcă sloturile…</StatusMessage>;
  }
  if (cerere.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <StatusMessage varianta="eroare">
          {getErrorMessage(cerere.error)}
        </StatusMessage>
        <button
          type="button"
          className="btn btn-secundar"
          onClick={() => cerere.refetch()}
        >
          Încearcă din nou
        </button>
      </div>
    );
  }
  return children(cerere.data);
}
