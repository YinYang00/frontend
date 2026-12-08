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
