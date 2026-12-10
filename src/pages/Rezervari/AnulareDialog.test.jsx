import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { salveazaToken } from '../../api/httpClient.js';
import { getRezervare, getRezervari } from '../../api/rezervariApi.js';
import { getSetariPenalizari } from '../../api/setariPenalizariApi.js';
import { getProfil } from '../../api/utilizatoriApi.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import RezervarePage from './RezervarePage.jsx';
import RezervariPage from './RezervariPage.jsx';

vi.mock('../../api/rezervariApi.js', () => ({
  getRezervare: vi.fn(),
  getRezervari: vi.fn(),
  cancelRezervare: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));
vi.mock('../../api/listaAsteptareApi.js', () => ({
  getInscrieri: vi.fn().mockResolvedValue([]),
}));
vi.mock('../../api/setariPenalizariApi.js', () => ({
  getSetariPenalizari: vi.fn(),
}));

const ACUM = new Date('2026-11-20T12:00:00+02:00');
const ORA_MS = 60 * 60 * 1000;
const AVERTIZARE = /Anularea este tardivă/;

const ANA = {
  id_utilizator: 1,
  nume: 'Ana Pop',
  email: 'ana.pop@student.usv.ro',
  categorie: 'Student',
  rol: 'Utilizator',
};

const RUTE = (
  <>
    <Route path="/rezervari" element={<RezervariPage />} />
    <Route path="/rezervari/:id" element={<RezervarePage />} />
  </>
);

/**
 * Rezervarea Anei la tenis, ca in raspunsurile GET /rezervari.
 * @param {string} inceput ISO 8601; slotul tine o ora.
 * @returns {object}
 */
function rezervareAna(inceput) {
  const ora = new Date(inceput);
  return {
    id_rezervare: 1,
    id_utilizator: 1,
    stare_rezervare: 'Confirmata',
    cod_qr: 'qr-1',
    data_crearii: '2026-11-10T09:00:00+02:00',
    slot: {
      id_slot: 1,
      ora_inceput: ora.toISOString(),
      ora_sfarsit: new Date(ora.getTime() + ORA_MS).toISOString(),
    },
    facilitate: { id_facilitate: 1, denumire: 'Teren tenis' },
  };
}

/**
 * Deschide dialogul de anulare de pe pagina data.
 * @param {string} ruta
 * @returns {Promise<HTMLElement>} Dialogul.
 */
async function deschideDialogul(ruta) {
  const user = renderAplicatia(ruta, RUTE);
  await user.click(await screen.findByRole('button', { name: /Anulează/ }));
  return screen.getByRole('alertdialog');
}

/**
 * Deschide, din lista Anei, dialogul de anulare al rezervarii ei la tenis.
 * @param {string} inceput ISO 8601.
 * @returns {Promise<HTMLElement>} Dialogul.
 */
function deschideAnularea(inceput) {
  vi.mocked(getRezervari).mockResolvedValue([rezervareAna(inceput)]);
  return deschideDialogul('/rezervari');
}

describe('AnulareDialog, avertizarea anularii tardive', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ACUM);
    salveazaToken('token-ana');
    vi.mocked(getProfil).mockResolvedValue(ANA);
    vi.mocked(getSetariPenalizari).mockReset().mockResolvedValue({
      termen_anulare_ore: 24,
      prag_penalizari: 3,
      durata_restrictie_zile: 7,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('avertizeaza dupa termenul de anulare gratuita ca anularea se numara', async () => {
    // Slotul incepe peste 23 de ore; termenul gratuit e de 24 de ore.
    const dialog = await deschideAnularea('2026-11-21T11:00:00+02:00');

    expect(await within(dialog).findByText(AVERTIZARE)).toHaveTextContent(
      'Anularea este tardivă: cu mai puțin de 24 de ore înainte se numără la penalizări. La 3 penalizări nu mai poți rezerva timp de 7 zile.',
    );
    expect(dialog).toHaveAccessibleDescription(AVERTIZARE);
  });

  it('nu avertizeaza cat anularea e inca gratuita', async () => {
    // Exact la termen anularea e inca gratuita, ca la backend.
    const dialog = await deschideAnularea('2026-11-21T12:00:00+02:00');

    await vi.waitFor(() => expect(getSetariPenalizari).toHaveBeenCalled());
    expect(within(dialog).queryByText(AVERTIZARE)).not.toBeInTheDocument();
  });

  it('acorda numerele: 1 oră, 1 penalizare, 1 zi', async () => {
    vi.mocked(getSetariPenalizari).mockResolvedValue({
      termen_anulare_ore: 1,
      prag_penalizari: 1,
      durata_restrictie_zile: 1,
    });
    const dialog = await deschideAnularea('2026-11-20T12:30:00+02:00');

    expect(await within(dialog).findByText(AVERTIZARE)).toHaveTextContent(
      'cu mai puțin de 1 oră înainte se numără la penalizări. La 1 penalizare nu mai poți rezerva timp de 1 zi.',
    );
  });

  it('nu avertizeaza administratorul care anuleaza rezervarea altcuiva', async () => {
    vi.mocked(getProfil).mockResolvedValue({
      ...ANA,
      id_utilizator: 2,
      rol: 'Administrator',
    });
    vi.mocked(getRezervare).mockResolvedValue(
      rezervareAna('2026-11-21T11:00:00+02:00'),
    );

    const dialog = await deschideDialogul('/rezervari/1');

    await vi.waitFor(() => expect(getSetariPenalizari).toHaveBeenCalled());
    expect(within(dialog).queryByText(AVERTIZARE)).not.toBeInTheDocument();
  });
});
