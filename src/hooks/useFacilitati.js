// Hook-urile TanStack Query pentru facilitati. Dupa fiecare modificare lista
// este reincarcata de la server, deci interfata arata mereu datele reale.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createFacilitate,
  deleteFacilitate,
  getFacilitate,
  getFacilitati,
  updateFacilitate,
  updateImagineFacilitate,
} from '../api/facilitatiApi.js';

export const FACILITATI_KEY = ['facilitati'];

/**
 * Lista facilitatilor de la server.
 * @param {object} [optiuni]
 * @param {boolean} [optiuni.enabled] `false` cand cererea nu trebuie trimisa.
 * @returns {import('@tanstack/react-query').UseQueryResult<object[]>}
 */
export function useFacilitati({ enabled = true } = {}) {
  return useQuery({
    queryKey: FACILITATI_KEY,
    queryFn: getFacilitati,
    enabled,
  });
}

/**
 * O facilitate de la server. Cheia incepe cu FACILITATI_KEY, deci si ea se
 * reincarca dupa orice modificare.
 * @param {string} id Id-ul din adresa paginii.
 * @returns {import('@tanstack/react-query').UseQueryResult<object>}
 */
export function useFacilitate(id) {
  return useQuery({
    queryKey: [...FACILITATI_KEY, id],
    queryFn: () => getFacilitate(id),
  });
}

/**
 * Creeaza o mutatie care reincarca lista dupa succes.
 * @param {(variabile: unknown) => Promise<unknown>} mutationFn
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
function useFacilitateMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: FACILITATI_KEY }),
  });
}

/**
 * Adauga o facilitate.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateFacilitate() {
  return useFacilitateMutation(createFacilitate);
}

/**
 * Modifica o facilitate; primeste { id, date }.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateFacilitate() {
  return useFacilitateMutation(({ id, date }) => updateFacilitate(id, date));
}

/**
 * Incarca imaginea unei facilitati; primeste { id, imagine }.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateImagineFacilitate() {
  return useFacilitateMutation(({ id, imagine }) =>
    updateImagineFacilitate(id, imagine),
  );
}

/**
 * Sterge o facilitate; primeste id-ul.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useDeleteFacilitate() {
  return useFacilitateMutation(deleteFacilitate);
}

/**
 * Salvarea din formular: creeaza sau modifica facilitatea, apoi, daca s-a ales
 * o imagine, o incarca. Imaginea are nevoie de id-ul facilitatii, deci se
 * trimite dupa salvare. Daca incarcarea esueaza, formularul trece pe
 * facilitatea salvata, ca o noua salvare sa o modifice, nu sa o creeze din nou.
 * @param {object | undefined} editata Facilitatea editata; lipseste la adaugare.
 * @param {object} callbacks
 * @param {(salvata: object) => void} callbacks.onSalvata
 * @param {(salvata: object) => void} callbacks.onEsecImagine
 * @returns {{salvare: object, incarcare: object, reset: () => void,
 *   handleSubmit: (date: object, imagine: File | null) => void}}
 */
export function useSalvareFacilitate(editata, { onSalvata, onEsecImagine }) {
  const creare = useCreateFacilitate();
  const modificare = useUpdateFacilitate();
  const incarcare = useUpdateImagineFacilitate();

  const reset = () => {
    creare.reset();
    modificare.reset();
    incarcare.reset();
  };

  const handleSubmit = (date, imagine) => {
    // O eroare veche nu ramane afisata langa rezultatul noii salvari.
    reset();
    const onSuccess = (salvata) => {
      if (!imagine) {
        onSalvata(salvata);
        return;
      }
      incarcare.mutate(
        { id: salvata.id_facilitate, imagine },
        { onSuccess: onSalvata, onError: () => onEsecImagine(salvata) },
      );
    };
    if (editata) {
      modificare.mutate({ id: editata.id_facilitate, date }, { onSuccess });
      return;
    }
    creare.mutate(date, { onSuccess });
  };

  return {
    salvare: editata ? modificare : creare,
    incarcare,
    handleSubmit,
    reset,
  };
}
