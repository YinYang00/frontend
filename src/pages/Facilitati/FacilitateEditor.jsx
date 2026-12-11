import { useEffect, useRef } from 'react';

import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';

import FacilitateForm from './FacilitateForm.jsx';

/**
 * Panoul cu formularul de adaugare sau editare si eroarea trimisa de server.
 * La fiecare deschidere pagina se deruleaza la panou si focusul trece pe
 * titlul lui, ca formularul sa fie vizibil si cand e deschis de pe un card
 * de la finalul listei.
 * @param {object} props
 * @param {object} [props.facilitate] Facilitatea editata; lipseste la adaugare.
 * @param {number} props.cheieFormular Se schimba cand formularul trebuie
 *   golit (la fiecare deschidere).
 * @param {import('@tanstack/react-query').UseMutationResult} props.salvare
 *   Mutatia folosita pentru salvare (creare sau modificare).
 * @param {import('@tanstack/react-query').UseMutationResult} props.incarcare
 *   Mutatia care incarca imaginea, dupa salvare.
 * @param {(date: object, imagine: File | null) => void} props.onSubmit
 * @param {() => void} props.onCancel
 */
export default function FacilitateEditor({
  facilitate,
  cheieFormular,
  salvare,
  incarcare,
  onSubmit,
  onCancel,
}) {
  const titluRef = useRef(null);

  useEffect(() => {
    const titlu = titluRef.current;
    const miscareRedusa = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    titlu.scrollIntoView({
      behavior: miscareRedusa ? 'auto' : 'smooth',
      block: 'start',
    });
    // Fara preventScroll, focusul ar sari instant la titlu si ar anula
    // derularea lina.
    titlu.focus({ preventScroll: true });
  }, [cheieFormular]);

  return (
    <div className="flex flex-col gap-4 card p-5">
      <h2
        ref={titluRef}
        tabIndex={-1}
        className="scroll-mt-4 text-lg font-semibold text-ink focus:outline-none"
      >
        {facilitate ? `Editează ${facilitate.denumire}` : 'Facilitate nouă'}
      </h2>
      {salvare.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(salvare.error)}
        </StatusMessage>
      )}
      {incarcare.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(incarcare.error)}
        </StatusMessage>
      )}
      <FacilitateForm
        key={cheieFormular}
        facilitate={facilitate}
        isSaving={salvare.isPending || incarcare.isPending}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    </div>
  );
}
