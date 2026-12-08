import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getFacilitati } from '../../api/facilitatiApi.js';
import { salveazaToken } from '../../api/httpClient.js';
import { deleteInscriere, getInscrieri } from '../../api/listaAsteptareApi.js';
import { getRezervari } from '../../api/rezervariApi.js';
import { getProfil } from '../../api/utilizatoriApi.js';
import { FACILITATI, inscriere } from '../../test/listaAsteptare.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import RezervariPage from './RezervariPage.jsx';

vi.mock('../../api/rezervariApi.js', () => ({
  getRezervari: vi.fn(),
  cancelRezervare: vi.fn(),
}));
vi.mock('../../api/listaAsteptareApi.js', () => ({
  getInscrieri: vi.fn(),
  deleteInscriere: vi.fn(),
  acceptOferta: vi.fn(),
}));
vi.mock('../../api/facilitatiApi.js', () => ({ getFacilitati: vi.fn() }));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));

const ACUM = new Date('2026-11-20T12:00:00+02:00');

const ANA = {
  id_utilizator: 1,
  nume: 'Ana Pop',
  email: 'ana.pop@student.usv.ro',
  categorie: 'Student',
  rol: 'Utilizator',
};

const RUTE = <Route path="/rezervari" element={<RezervariPage />} />;

describe('RezervariPage, listele de asteptare', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ACUM);
    salveazaToken('token-ana');
    vi.mocked(getProfil).mockResolvedValue(ANA);
    vi.mocked(getRezervari).mockReset().mockResolvedValue([]);
    vi.mocked(getFacilitati).mockReset().mockResolvedValue(FACILITATI);
    vi.mocked(getInscrieri).mockReset();
    vi.mocked(deleteInscriere).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('arata inscrierile cu facilitatea, intervalul si pozitia', async () => {
    vi.mocked(getInscrieri).mockResolvedValue([
      inscriere(1, 3, '2026-11-21T10:00:00+02:00', 2),
      inscriere(2, 4, '2026-11-22T18:00:00+02:00', 1),
    ]);

    renderAplicatia('/rezervari', RUTE);

    const sectiune = await screen.findByRole('region', {
      name: 'Liste de așteptare',
    });
    await within(sectiune).findByText('Bazin olimpic');
    const randuri = within(sectiune).getAllByRole('listitem');
    expect(randuri.map((rand) => rand.textContent)).toEqual([
      expect.stringMatching(
        /Teren tenis.*21 noiembrie.*10:00 – 11:00.*Poziția 2/,
      ),
      expect.stringMatching(
        /Bazin olimpic.*22 noiembrie.*18:00 – 19:00.*Poziția 1/,
      ),
    ]);
  });

  it('retrage utilizatorul de pe lista si reincarca inscrierile', async () => {
    vi.mocked(getInscrieri)
      .mockResolvedValueOnce([
        inscriere(1, 3, '2026-11-21T10:00:00+02:00', 2),
        inscriere(2, 4, '2026-11-22T18:00:00+02:00', 1),
      ])
      .mockResolvedValue([inscriere(2, 4, '2026-11-22T18:00:00+02:00', 1)]);
    vi.mocked(deleteInscriere).mockResolvedValue();

    const user = renderAplicatia('/rezervari', RUTE);

    await user.click(
      await screen.findByRole('button', {
        name: 'Retrage-te de pe lista Teren tenis, sâmbătă, 21 noiembrie, 10:00',
      }),
    );
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Retrage-te',
      }),
    );

    expect(deleteInscriere).toHaveBeenCalledWith(1);
    await vi.waitFor(() =>
      expect(screen.queryByText(/Teren tenis/)).not.toBeInTheDocument(),
    );
    expect(screen.getByText(/Bazin olimpic/)).toBeInTheDocument();
  });

  it('renuntarea la retragere nu trimite nicio cerere', async () => {
    vi.mocked(getInscrieri).mockResolvedValue([
      inscriere(1, 3, '2026-11-21T10:00:00+02:00', 2),
    ]);

    const user = renderAplicatia('/rezervari', RUTE);

    await user.click(
      await screen.findByRole('button', { name: /Retrage-te de pe lista/ }),
    );
    await user.click(screen.getByRole('button', { name: 'Renunță' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(deleteInscriere).not.toHaveBeenCalled();
  });

  it('arata eroarea cand inscrierile nu se pot incarca', async () => {
    vi.mocked(getInscrieri).mockRejectedValue({ request: {} });

    renderAplicatia('/rezervari', RUTE);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Serverul nu răspunde',
    );
  });
});
