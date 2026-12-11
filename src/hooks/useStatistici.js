// Hook-urile TanStack Query pentru statisticile administratorului (YT-98).
import { useMutation, useQuery } from '@tanstack/react-query';

import {
  getOcupare,
  getOcupareCsv,
  getTopUtilizatori,
} from '../api/statisticiApi.js';

const STATISTICI_KEY = 'statistici';

/**
 * Ocuparea pe facilitati in perioada data.
 * @param {import('../api/statisticiApi.js').Perioada} perioada
 * @returns {import('@tanstack/react-query').UseQueryResult<
 *   import('../api/statisticiApi.js').StatisticaOcupare[]>}
 */
export function useOcupare(perioada) {
  return useQuery({
    queryKey: [STATISTICI_KEY, 'ocupare', perioada],
    queryFn: () => getOcupare(perioada),
  });
}

/**
 * Topul utilizatorilor dupa rezervari in perioada data.
 * @param {import('../api/statisticiApi.js').Perioada} perioada
 * @returns {import('@tanstack/react-query').UseQueryResult<
 *   import('../api/statisticiApi.js').StatisticaUtilizator[]>}
 */
export function useTopUtilizatori(perioada) {
  return useQuery({
    queryKey: [STATISTICI_KEY, 'utilizatori', perioada],
    queryFn: () => getTopUtilizatori(perioada),
  });
}

/**
 * Descarca ocuparea perioadei ca fisier CSV; `onSuccess` primeste fisierul.
 * @param {import('../api/statisticiApi.js').Perioada} perioada
 * @returns {import('@tanstack/react-query').UseMutationResult<Blob>}
 */
export function useExportOcupareCsv(perioada) {
  return useMutation({ mutationFn: () => getOcupareCsv(perioada) });
}
