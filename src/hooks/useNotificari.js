// Hook-urile TanStack Query pentru notificari.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { ascultaEvenimentele } from '../api/evenimenteApi.js';
import { getNotificari, markCitita } from '../api/notificariApi.js';

export const NOTIFICARI_KEY = ['notificari'];

/**
 * Notificarile utilizatorului autentificat, cele mai noi primele.
 * @returns {import('@tanstack/react-query').UseQueryResult<object[]>}
 */
export function useNotificari() {
  return useQuery({ queryKey: NOTIFICARI_KEY, queryFn: getNotificari });
}

/**
 * Tine la zi notificarile cat timp componenta e pe ecran: se reincarca la
 * fiecare conectare si la fiecare notificare noua. Evenimentul nu spune al
 * cui e notificarea, deci se reincarca la oricare; serverul intoarce oricum
 * doar notificarile utilizatorului.
 */
export function useNotificariInTimpReal() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const filtru = { queryKey: NOTIFICARI_KEY };
    // Ca la sloturi: o incarcare in curs s-ar termina cu datele de dinaintea
    // evenimentului, iar invalidarea singura nu o reia.
    const reincarca = async () => {
      await queryClient.cancelQueries(filtru);
      await queryClient.invalidateQueries(filtru);
    };
    return ascultaEvenimentele({
      onConectare: reincarca,
      onNotificareNoua: reincarca,
    });
  }, [queryClient]);
}

/**
 * Marcheaza o notificare ca citita; primeste `id_notificare`. Notificarile se
 * reincarca oricum s-a terminat cererea: un 404 inseamna ca lista afisata nu
 * mai e cea reala.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useMarkCitita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idNotificare) => markCitita(idNotificare),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: NOTIFICARI_KEY }),
  });
}
