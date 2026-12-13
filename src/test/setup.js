// Adauga matcher-ele jest-dom (toBeInTheDocument etc.), pune EventSource-ul
// fals, derularea si matchMedia inlocuite si curata DOM-ul dupa fiecare test.
// Antetul cere notificarile oricarui utilizator autentificat, deci implicit
// serverul nu are notificari; testele centrului de notificari isi dau
// propriul mock.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import { EventSourceFals, reseteazaConexiunile } from './eventSourceFals.js';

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
