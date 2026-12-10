import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { salveazaToken } from '../../api/httpClient.js';
import { creeazaQueryClient } from '../../api/queryClient.js';
import { cancelRezervare, getRezervare } from '../../api/rezervariApi.js';
import { getProfil } from '../../api/utilizatoriApi.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import RezervarePage from './RezervarePage.jsx';

vi.mock('../../api/rezervariApi.js', () => ({
  getRezervare: vi.fn(),
  cancelRezervare: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));

const ACUM = new Date('2026-11-20T12:00:00+02:00');

const ANA = {
  id_utilizator: 1,
  nume: 'Ana Pop',
  email: 'ana.pop@student.usv.ro',
  categorie: 'Student',
  rol: 'Utilizator',
};

// O rezervare ca in raspunsul GET /rezervari/{id_rezervare}.
const REZERVARE = {
  id_rezervare: 7,
  stare_rezervare: 'Confirmata',
  cod_qr: 'a1b2c3d4-e5f6',
  data_crearii: '2026-11-10T09:00:00+02:00',
  slot: {
    id_slot: 12,
    ora_inceput: '2026-11-25T10:00:00+02:00',
    ora_sfarsit: '2026-11-25T11:00:00+02:00',
  },
  facilitate: { id_facilitate: 3, denumire: 'Teren tenis' },
};

const RUTE = <Route path="/rezervari/:id" element={<RezervarePage />} />;

const EROARE_NEGASITA = {
  response: {
    status: 404,
    data: {
      cod: 'REZERVARE_NEGASITA',
      mesaj: 'Rezervarea cu id 99 nu exista.',
    },
  },
};

/**
 * Randeaza pagina cu clientul aplicatiei, deci cu politica ei de
 * reincercare, fara pauza intre incercari.
 * @param {string} ruta
 */
function renderCuReincercari(ruta) {
  renderAplicatia(ruta, RUTE, {
    queryClient: creeazaQueryClient({ retryDelay: 0 }),
  });
}

describe('RezervarePage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ACUM);
    salveazaToken('token-ana');
    vi.mocked(getProfil).mockResolvedValue(ANA);
    vi.mocked(getRezervare).mockReset();
    vi.mocked(cancelRezervare).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('arata facilitatea, ziua, intervalul, starea si codul rezervarii', async () => {
    vi.mocked(getRezervare).mockResolvedValue(REZERVARE);

    renderAplicatia('/rezervari/7', RUTE);

    expect(
      await screen.findByRole('heading', { name: 'Teren tenis' }),
    ).toBeInTheDocument();
    expect(getRezervare).toHaveBeenCalledWith('7');
    expect(screen.getByText(/25 noiembrie/)).toBeInTheDocument();
    expect(screen.getByText('10:00 – 11:00')).toBeInTheDocument();
    expect(screen.getByText('Confirmată')).toBeInTheDocument();
    expect(screen.getByText('a1b2c3d4-e5f6')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Înapoi la rezervări/ }),
    ).toHaveAttribute('href', '/rezervari');
  });

  it('la 404 spune ca rezervarea nu exista si trimite inapoi la rezervari', async () => {
    vi.mocked(getRezervare).mockRejectedValue({
      response: {
        status: 404,
        data: {
          cod: 'REZERVARE_NEGASITA',
          mesaj: 'Rezervarea cu id 99 nu exista.',
        },
      },
    });

    renderAplicatia('/rezervari/99', RUTE);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Rezervarea nu există',
    );
    expect(
      screen.getByRole('link', { name: /Înapoi la rezervări/ }),
    ).toHaveAttribute('href', '/rezervari');
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('arata mesajul de eroare cand serverul nu raspunde', async () => {
    vi.mocked(getRezervare).mockRejectedValue({ request: {} });

    renderAplicatia('/rezervari/7', RUTE);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Serverul nu răspunde',
    );
  });

  it('la 404 spune ca rezervarea nu exista dupa o singura cerere', async () => {
    vi.mocked(getRezervare).mockRejectedValue(EROARE_NEGASITA);

    renderCuReincercari('/rezervari/99');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Rezervarea nu există',
    );
    expect(getRezervare).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['serverul nu raspunde', { request: {} }],
    [
      'serverul da 500',
      { response: { status: 500, data: { mesaj: 'Eroare interna.' } } },
    ],
  ])('reincearca o data cand %s', async (_caz, eroare) => {
    vi.mocked(getRezervare).mockRejectedValue(eroare);

    renderCuReincercari('/rezervari/7');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(getRezervare).toHaveBeenCalledTimes(2);
  });

  it.each(['abc', '0'])(
    'la /rezervari/%s spune ca rezervarea nu exista, fara cerere',
    async (id) => {
      renderAplicatia(`/rezervari/${id}`, RUTE);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Rezervarea nu există',
      );
      expect(
        screen.getByRole('link', { name: /Înapoi la rezervări/ }),
      ).toHaveAttribute('href', '/rezervari');
      expect(getRezervare).not.toHaveBeenCalled();
    },
  );

  it('anuleaza rezervarea dupa confirmare, apoi o arata Anulata', async () => {
    vi.mocked(getRezervare)
      .mockResolvedValueOnce(REZERVARE)
      .mockResolvedValue({ ...REZERVARE, stare_rezervare: 'Anulata' });
    vi.mocked(cancelRezervare).mockResolvedValue({
      ...REZERVARE,
      stare_rezervare: 'Anulata',
    });

    const user = renderAplicatia('/rezervari/7', RUTE);

    await user.click(await screen.findByRole('button', { name: 'Anulează' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Anulează',
      }),
    );

    expect(cancelRezervare).toHaveBeenCalledWith(7);
    expect(await screen.findByText('Anulată')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Anulează' }),
    ).not.toBeInTheDocument();
  });

  it('nu arata Anuleaza cand slotul a inceput', async () => {
    vi.mocked(getRezervare).mockResolvedValue({
      ...REZERVARE,
      slot: {
        ...REZERVARE.slot,
        ora_inceput: '2026-11-20T11:30:00+02:00',
        ora_sfarsit: '2026-11-20T12:30:00+02:00',
      },
    });

    renderAplicatia('/rezervari/7', RUTE);

    expect(await screen.findByText('În desfășurare')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Anulează' }),
    ).not.toBeInTheDocument();
  });

  describe('codul QR', () => {
    it('arata codul QR al unei rezervari confirmate viitoare', async () => {
      vi.mocked(getRezervare).mockResolvedValue(REZERVARE);

      renderAplicatia('/rezervari/7', RUTE);

      expect(
        await screen.findByRole('img', { name: 'Codul QR al rezervării' }),
      ).toBeInTheDocument();
    });

    it('arata codul QR si in timpul slotului', async () => {
      vi.mocked(getRezervare).mockResolvedValue({
        ...REZERVARE,
        slot: {
          ...REZERVARE.slot,
          ora_inceput: '2026-11-20T11:30:00+02:00',
          ora_sfarsit: '2026-11-20T12:30:00+02:00',
        },
      });

      renderAplicatia('/rezervari/7', RUTE);

      expect(
        await screen.findByRole('img', { name: 'Codul QR al rezervării' }),
      ).toBeInTheDocument();
    });

    it.each([
      ['anulata', { stare_rezervare: 'Anulata' }],
      ['neonorata', { stare_rezervare: 'Neonorata' }],
      ['cu prezenta confirmata', { stare_rezervare: 'PrezentaConfirmata' }],
      [
        'finalizata',
        {
          slot: {
            ...REZERVARE.slot,
            ora_inceput: '2026-11-20T10:00:00+02:00',
            ora_sfarsit: '2026-11-20T11:00:00+02:00',
          },
        },
      ],
    ])('nu arata codul QR la o rezervare %s', async (_caz, schimbare) => {
      vi.mocked(getRezervare).mockResolvedValue({
        ...REZERVARE,
        ...schimbare,
      });

      renderAplicatia('/rezervari/7', RUTE);

      expect(
        await screen.findByRole('heading', { name: 'Teren tenis' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('img', { name: 'Codul QR al rezervării' }),
      ).not.toBeInTheDocument();
    });
  });
});
