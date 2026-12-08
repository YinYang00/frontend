import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';

import FacilitateForm from './FacilitateForm.jsx';

/**
 * Panoul cu formularul de adaugare sau editare si eroarea trimisa de server.
 * @param {object} props
 * @param {object} [props.facilitate] Facilitatea editata; lipseste la adaugare.
 * @param {import('@tanstack/react-query').UseMutationResult} props.salvare
 *   Mutatia folosita pentru salvare (creare sau modificare).
 * @param {import('@tanstack/react-query').UseMutationResult} props.incarcare
 *   Mutatia care incarca imaginea, dupa salvare.
 * @param {(date: object, imagine: File | null) => void} props.onSubmit
 * @param {() => void} props.onCancel
 */
export default function FacilitateEditor({
  facilitate,
  salvare,
  incarcare,
  onSubmit,
  onCancel,
}) {
  return (
    <div className="flex flex-col gap-4 card p-5">
      <h2 className="text-lg font-semibold text-ink">
        {facilitate ? `Editează ${facilitate.denumire}` : 'Facilitate nouă'}
      </h2>
      {[salvare, incarcare]
        .filter((mutatie) => mutatie.isError)
        .map((mutatie) => (
          <StatusMessage
            key={mutatie === salvare ? 'salvare' : 'incarcare'}
            varianta="eroare"
          >
            {getErrorMessage(mutatie.error)}
          </StatusMessage>
        ))}
      <FacilitateForm
        key={facilitate?.id_facilitate ?? 'nou'}
        facilitate={facilitate}
        isSaving={salvare.isPending || incarcare.isPending}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    </div>
  );
}
