// Adauga matcher-ele jest-dom (toBeInTheDocument etc.), opreste cererile HTTP
// nemock-uite, pune EventSource-ul fals, derularea si matchMedia inlocuite si
// curata DOM-ul dupa fiecare test.
// Antetul cere notificarile oricarui utilizator autentificat, deci implicit
// serverul nu are notificari; testele centrului de notificari isi dau
// propriul mock.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import { httpClient } from '../api/httpClient.js';

import { EventSourceFals, reseteazaConexiunile } from './eventSourceFals.js';

// O cerere uitata nemock-uita nu ajunge la backend-ul pornit local: acolo
// tokenul fals din teste primea 401 si incheia sesiunea, deci testele picau
// doar pe calculatoarele cu backend-ul pornit (YT-127). Cererea esueaza ca
// fara server, iar testele care verifica clientul HTTP isi pun adaptorul lor.
httpClient.defaults.adapter = async (config) => {
  throw new Error(
    `Cerere HTTP nemock-uită în test: ${config.method.toUpperCase()} ${config.url}`,
  );
};

vi.mock('../api/notificariApi.js', () => ({
  getNotificari: vi.fn(async () => []),
  markCitita: vi.fn(async () => {}),
}));

globalThis.EventSource = EventSourceFals;

// jsdom nu deruleaza pagina si nu are window.matchMedia; testele care
// verifica derularea le urmaresc cu vi.spyOn. Testele din scripts/ ruleaza
// fara DOM, deci acolo nu exista Element.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = () => {};
  window.matchMedia = (interogare) => ({
    matches: false,
    media: interogare,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
}

afterEach(() => {
  cleanup();
  reseteazaConexiunile();
});
