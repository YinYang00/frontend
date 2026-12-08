// Imaginea unei facilitati (YT-110, YT-111): limitele fisierului, aceleasi ca
// in backend, si adresa imaginii salvate pe server.
import { API_BASE_URL } from '../api/httpClient.js';

export const TIPURI_IMAGINE = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGINE_MB = 5;
const OCTETI_PE_MB = 1024 * 1024;

/**
 * Verifica fisierul ales, cu aceleasi limite ca backend-ul.
 * @param {File} fisier
 * @returns {string | null} Mesajul de eroare sau null daca fisierul e bun.
 */
export function getEroareImagine(fisier) {
  if (!TIPURI_IMAGINE.includes(fisier.type)) {
    return 'Imaginea trebuie să fie JPG, PNG sau WebP.';
  }
  if (fisier.size > MAX_IMAGINE_MB * OCTETI_PE_MB) {
    return `Imaginea poate avea cel mult ${MAX_IMAGINE_MB} MB.`;
  }
  return null;
}

/**
 * Adresa completa a unei imagini incarcate pe server. Backend-ul trimite
 * calea publica (`/api/v1/uploads/...`), care se afla pe acelasi server ca
 * API-ul.
 * @param {string | null | undefined} imagine Campul `imagine` din API.
 * @returns {string | undefined} Adresa imaginii sau undefined daca nu exista.
 */
export function getAdresaImagine(imagine) {
  if (!imagine) {
    return undefined;
  }
  const server = new URL(API_BASE_URL, window.location.origin);
  return new URL(imagine, server).href;
}
