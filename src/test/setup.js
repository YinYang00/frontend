// Adauga matcher-ele jest-dom (toBeInTheDocument etc.), pune EventSource-ul
// fals si curata DOM-ul dupa fiecare test. Antetul cere notificarile oricarui
// utilizator autentificat, deci implicit serverul nu are notificari; testele
// centrului de notificari isi dau propriul mock.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import { EventSourceFals, reseteazaConexiunile } from './eventSourceFals.js';

vi.mock('../api/notificariApi.js', () => ({
  getNotificari: vi.fn(async () => []),
  markCitita: vi.fn(async () => {}),
}));

globalThis.EventSource = EventSourceFals;

afterEach(() => {
  cleanup();
  reseteazaConexiunile();
});
