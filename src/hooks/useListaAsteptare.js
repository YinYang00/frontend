// Hook-urile TanStack Query pentru lista de asteptare.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { ascultaEvenimentele } from '../api/evenimenteApi.js';
import {
  acceptOferta,
  createInscriere,
  deleteInscriere,
  getInscrieri,
} from '../api/listaAsteptareApi.js';

import { useFacilitati } from './useFacilitati.js';
import { REZERVARI_KEY } from './useRezervari.js';
import { SLOTURI_KEY } from './useSloturi.js';

export const LISTA_ASTEPTARE_KEY = ['lista-asteptare'];

// Dupa termen, serverul are nevoie de un moment ca sa treaca oferta mai departe.
const MARJA_EXPIRARE_MS = 500;

/**
 * Inscrierile utilizatorului autentificat pe listele de asteptare.
 * @param {object} [optiuni]
 * @param {boolean} [optiuni.enabled] `false` pentru guest.
 * @returns {import('@tanstack/react-query').UseQueryResult<object[]>}
 */
export function useInscrieri({ enabled = true } = {}) {
  return useQuery({
    queryKey: LISTA_ASTEPTARE_KEY,
    queryFn: getInscrieri,
    enabled,
  });
}

/**
 * Tine la zi inscrierile utilizatorului cat timp componenta e pe ecran: se
 * reincarca la fiecare conectare si la ofertele noi pentru inscrierile lui.
 * Inscrierile se citesc din cache la sosirea evenimentului, ca schimbarea
 * lor sa nu refaca conexiunea.
 */
export function useOferteInTimpReal() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const filtru = { queryKey: LISTA_ASTEPTARE_KEY };
    // Ca la sloturi: o incarcare in curs s-ar termina cu datele de dinaintea
    // evenimentului, iar invalidarea singura nu o reia.
    const reincarca = async () => {
      await queryClient.cancelQueries(filtru);
      await queryClient.invalidateQueries(filtru);
    };
    return ascultaEvenimentele({
      onConectare: reincarca,
      onOfertaNoua: (eveniment) => {
        const inscrieri = queryClient.getQueryData(LISTA_ASTEPTARE_KEY) ?? [];
        if (
          inscrieri.some(
            (inscriere) => inscriere.id_inscriere === eveniment.id_inscriere,
          )
        ) {
          reincarca();
        }
      },
    });
  }, [queryClient]);
}

/**
 * Reincarca inscrierile cand trece termenul celei mai apropiate oferte:
 * serverul scoate atunci inscrierea de pe lista si muta pozitiile. Daca
 * serverul intoarce aceeasi oferta (ceasul telefonului e inainte), nu se mai
 * reincarca pana la o oferta noua.
 * @param {object[]} inscrieri
 */
export function useReincarcareLaExpirare(inscrieri) {
  const queryClient = useQueryClient();
  const expirari = inscrieri
    .map(({ expirare_oferta: expirare }) => expirare)
    .filter(Boolean)
    .map(Date.parse);
  const primaExpirare = expirari.length > 0 ? Math.min(...expirari) : null;

  useEffect(() => {
    if (primaExpirare === null) {
      return undefined;
    }
    const temporizator = setTimeout(
      () => queryClient.invalidateQueries({ queryKey: LISTA_ASTEPTARE_KEY }),
      Math.max(0, primaExpirare - Date.now()) + MARJA_EXPIRARE_MS,
    );
    return () => clearTimeout(temporizator);
  }, [queryClient, primaExpirare]);
}

/**
 * Denumirile facilitatilor, dupa id. Inscrierile aduc doar `id_facilitate`,
 * deci denumirea vine din lista publica a facilitatilor.
 * @param {boolean} enabled `false` cat timp nu e nimic de afisat.
 * @returns {(idFacilitate: number) => string}
 */
export function useDenumireFacilitate(enabled) {
  const { data: facilitati = [] } = useFacilitati({ enabled });
  return (idFacilitate) =>
    facilitati.find((facilitate) => facilitate.id_facilitate === idFacilitate)
      ?.denumire ?? 'Facilitate';
}

/**
 * Inscrie utilizatorul pe lista unui slot ocupat; primeste `id_slot`.
 * Inscrierile si sloturile se reincarca oricum s-a terminat cererea: un
 * refuz (409) inseamna de obicei ca slotul afisat nu mai e cel real.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateInscriere() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idSlot) => createInscriere(idSlot),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: LISTA_ASTEPTARE_KEY }),
        queryClient.invalidateQueries({ queryKey: SLOTURI_KEY }),
      ]),
  });
}

/**
 * Retrage utilizatorul de pe o lista; primeste `id_inscriere`. Inscrierile se
 * reincarca oricum s-a terminat cererea.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useDeleteInscriere() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idInscriere) => deleteInscriere(idInscriere),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: LISTA_ASTEPTARE_KEY }),
  });
}

/**
 * Accepta oferta unei inscrieri; primeste `id_inscriere`. Inscrierile,
 * rezervarile si sloturile se reincarca oricum s-a terminat cererea: dupa
 * succes exista o rezervare noua, iar dupa 410 oferta a trecut la altcineva.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useAcceptOferta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (idInscriere) => acceptOferta(idInscriere),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: LISTA_ASTEPTARE_KEY }),
        queryClient.invalidateQueries({ queryKey: REZERVARI_KEY }),
        queryClient.invalidateQueries({ queryKey: SLOTURI_KEY }),
      ]),
  });
}
