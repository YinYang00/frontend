import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getFacilitati } from '../../api/facilitatiApi.js';
import { salveazaToken } from '../../api/httpClient.js';
import { acceptOferta, getInscrieri } from '../../api/listaAsteptareApi.js';
import { getRezervari } from '../../api/rezervariApi.js';
import { getProfil } from '../../api/utilizatoriApi.js';
import { FACILITATI, cuOferta, inscriere } from '../../test/listaAsteptare.js';
import { emiteOfertaNoua } from '../../test/eventSourceFals.js';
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

describe('RezervariPage, ofertele primite', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ACUM);
    salveazaToken('token-ana');
    vi.mocked(getProfil).mockResolvedValue(ANA);
    vi.mocked(getRezervari).mockReset().mockResolvedValue([]);
    vi.mocked(getFacilitati).mockReset().mockResolvedValue(FACILITATI);
    vi.mocked(getInscrieri).mockReset();
    vi.mocked(acceptOferta).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('arata oferta primita cu termenul ramas si o accepta', async () => {
    const oferta = cuOferta(
      inscriere(1, 3, '2026-11-20T18:00:00+02:00', 1),
      '2026-11-20T12:45:00+02:00',
    );
    vi.mocked(getInscrieri)
      .mockResolvedValueOnce([oferta])
      .mockResolvedValue([]);
    vi.mocked(acceptOferta).mockResolvedValue({ id_rezervare: 9 });
    vi.mocked(getRezervari)
      .mockResolvedValueOnce([])
      .mockResolvedValue([
        {
          id_rezervare: 9,
          stare_rezervare: 'Confirmata',
          slot: oferta.slot,
          facilitate: { id_facilitate: 3, denumire: 'Teren tenis' },
        },
      ]);

    const user = renderAplicatia('/rezervari', RUTE);

    const banner = await screen.findByRole('region', {
      name: 'Ofertă: Teren tenis',
    });
    expect(banner).toHaveTextContent(
      /vineri, 20 noiembrie, 18:00 – 19:00.*Mai ai 45 min.*până la 12:45/,
    );
    await user.click(within(banner).getByRole('button', { name: 'Acceptă' }));

    expect(acceptOferta).toHaveBeenCalledWith(1);
    expect(
      await screen.findByRole('region', { name: 'Viitoare' }),
    ).toHaveTextContent(/Teren tenis.*Confirmată/);
    expect(
      screen.queryByRole('region', { name: /Ofertă/ }),
    ).not.toBeInTheDocument();
  });

  it('nu arata oferte pentru inscrierile fara oferta', async () => {
    vi.mocked(getInscrieri).mockResolvedValue([
      inscriere(1, 3, '2026-11-21T10:00:00+02:00', 2),
    ]);

    renderAplicatia('/rezervari', RUTE);

    await screen.findByRole('region', { name: 'Liste de așteptare' });
    expect(
      screen.queryByRole('button', { name: 'Acceptă' }),
    ).not.toBeInTheDocument();
  });

  it('la oferta expirata arata mesajul serverului si reincarca listele', async () => {
    vi.mocked(getInscrieri).mockResolvedValue([
      cuOferta(
        inscriere(1, 3, '2026-11-20T18:00:00+02:00', 1),
        '2026-11-20T12:45:00+02:00',
      ),
    ]);
    vi.mocked(acceptOferta).mockRejectedValue({
      response: {
        status: 410,
        data: {
          cod: 'OFERTA_EXPIRATA',
          mesaj: 'Oferta a expirat si a trecut la urmatorul utilizator.',
        },
      },
    });

    const user = renderAplicatia('/rezervari', RUTE);

    await user.click(await screen.findByRole('button', { name: 'Acceptă' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Oferta a expirat',
    );
    expect(getInscrieri).toHaveBeenCalledTimes(2);
  });

  it('la acceptarea ofertei arata utilizatorului restrictionat data de final', async () => {
    vi.mocked(getInscrieri).mockResolvedValue([
      cuOferta(
        inscriere(1, 3, '2026-11-20T18:00:00+02:00', 1),
        '2026-11-20T12:45:00+02:00',
      ),
    ]);
    vi.mocked(acceptOferta).mockRejectedValue({
      response: {
        status: 403,
        data: {
          cod: 'RESTRICTIE_REZERVARE',
          mesaj:
            'Nu poti face rezervari pana la 1 decembrie 2026, 10:00: ai atins pragul de anulari tardive si rezervari neonorate.',
        },
      },
    });

    const user = renderAplicatia('/rezervari', RUTE);

    await user.click(await screen.findByRole('button', { name: 'Acceptă' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nu poti face rezervari pana la 1 decembrie 2026, 10:00',
    );
  });

  it('arata oferta noua primita pe fluxul de evenimente', async () => {
    const fara = inscriere(1, 3, '2026-11-20T18:00:00+02:00', 1);
    vi.mocked(getInscrieri)
      .mockResolvedValueOnce([fara])
      .mockResolvedValue([cuOferta(fara, '2026-11-20T12:30:00+02:00')]);

    renderAplicatia('/rezervari', RUTE);
    await screen.findByRole('region', { name: 'Liste de așteptare' });

    // Oferta altui utilizator nu reincarca lista.
    emiteOfertaNoua({
      id_inscriere: 7,
      id_slot: 70,
      expirare_oferta: '2026-11-20T12:30:00+02:00',
    });
    expect(getInscrieri).toHaveBeenCalledTimes(1);

    emiteOfertaNoua({
      id_inscriere: 1,
      id_slot: 10,
      expirare_oferta: '2026-11-20T12:30:00+02:00',
    });

    expect(
      await screen.findByRole('region', { name: 'Ofertă: Teren tenis' }),
    ).toHaveTextContent('Mai ai 30 min');
  });

  it('reincarca inscrierile cand termenul ofertei trece', async () => {
    vi.mocked(getInscrieri)
      .mockResolvedValueOnce([
        cuOferta(
          inscriere(1, 3, '2026-11-20T18:00:00+02:00', 1),
          '2026-11-20T11:59:59+02:00',
        ),
      ])
      .mockResolvedValue([]);

    renderAplicatia('/rezervari', RUTE);

    await vi.waitFor(() => expect(getInscrieri).toHaveBeenCalledTimes(2), {
      timeout: 3000,
    });
    await vi.waitFor(() =>
      expect(
        screen.queryByRole('region', { name: 'Liste de așteptare' }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByRole('button', { name: 'Acceptă' }),
    ).not.toBeInTheDocument();
  });
});
