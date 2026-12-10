// Hook-urile TanStack Query pentru politica de anulare si penalizari.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getSetariPenalizari,
  updateSetariPenalizari,
} from '../api/setariPenalizariApi.js';

const SETARI_PENALIZARI_KEY = ['setari-penalizari'];

/**
 * Politica de anulare in vigoare: termenul de anulare gratuita, pragul de
 * penalizari si durata restrictiei.
 * @returns {import('@tanstack/react-query').UseQueryResult<
 *   import('../api/setariPenalizariApi.js').SetariPenalizari>}
 */
export function useSetariPenalizari() {
  return useQuery({
    queryKey: SETARI_PENALIZARI_KEY,
    queryFn: getSetariPenalizari,
  });
}

/**
 * Inlocuieste politica de anulare; setarile salvate intra in cache, ca
 * avertizarea de la anulare sa le foloseasca imediat.
 * @returns {import('@tanstack/react-query').UseMutationResult<
 *   import('../api/setariPenalizariApi.js').SetariPenalizari>}
 */
export function useUpdateSetariPenalizari() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (setari) => updateSetariPenalizari(setari),
    onSuccess: (salvate) =>
      queryClient.setQueryData(SETARI_PENALIZARI_KEY, salvate),
  });
}
