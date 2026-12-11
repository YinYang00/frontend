import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';
import { useExportOcupareCsv } from '../../hooks/useStatistici.js';

/**
 * Salveaza un fisier primit de la server pe dispozitivul utilizatorului.
 * @param {Blob} fisier
 * @param {string} nume Numele propus fisierului.
 */
function descarca(fisier, nume) {
  const url = URL.createObjectURL(fisier);
  const link = document.createElement('a');
  link.href = url;
  link.download = nume;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Butonul care descarca ocuparea perioadei ca fisier CSV.
 * @param {object} props
 * @param {import('../../api/statisticiApi.js').Perioada} props.perioada
 */
export default function ExportOcupareCsv({ perioada }) {
  const exportare = useExportOcupareCsv(perioada);
  const exporta = () =>
    exportare.mutate(undefined, {
      onSuccess: (fisier) =>
        descarca(fisier, `ocupare-${perioada.de_la}-${perioada.pana_la}.csv`),
    });

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        className="btn btn-secundar text-sm"
        disabled={exportare.isPending}
        onClick={exporta}
      >
        {exportare.isPending ? 'Se exportă…' : 'Exportă CSV'}
      </button>
      {exportare.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(exportare.error)}
        </StatusMessage>
      )}
    </div>
  );
}
