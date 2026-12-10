import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { salveazaToken } from '../../api/httpClient.js';
import { cancelRezervare, getRezervari } from '../../api/rezervariApi.js';
import { getSetariPenalizari } from '../../api/setariPenalizariApi.js';
import { getProfil } from '../../api/utilizatoriApi.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import RezervariPage from './RezervariPage.jsx';

vi.mock('../../api/rezervariApi.js', () => ({
  getRezervari: vi.fn(),
  cancelRezervare: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));
vi.mock('../../api/setariPenalizariApi.js', () => ({
  getSetariPenalizari: vi.fn(),
}));
vi.mock('../../api/listaAsteptareApi.js', () => ({
  getInscrieri: vi.fn().mockResolvedValue([]),
}));

const ACUM = new Date('2026-11-20T12:00:00+02:00');

const SETARI = {
  termen_anulare_ore: 24,
  prag_penalizari: 3,
  durata_restrictie_zile: 7,
};

const ANA = {
  id_utilizator: 1,
  nume: 'Ana Pop',
  email: 'ana.pop@student.usv.ro',
  categorie: 'Student',
  rol: 'Utilizator',
};

/**
 * O rezervare ca in raspunsul GET /rezervari.
 * @param {number} id
 * @param {string} stare
 * @param {string} inceput Ora de inceput, ISO 8601; slotul tine o ora.
 * @param {string} denumire
 */
function rezervare(id, stare, inceput, denumire) {
  const ora = new Date(inceput);
  return {
    id_rezervare: id,
    id_utilizator: 1,
    stare_rezervare: stare,
    cod_qr: `qr-${id}`,
    data_crearii: '2026-11-10T09:00:00+02:00',
    slot: {
      id_slot: id,
      ora_inceput: ora.toISOString(),
      ora_sfarsit: new Date(ora.getTime() + 60 * 60 * 1000).toISOString(),
    },
    facilitate: { id_facilitate: id, denumire },
  };
}

const RUTE = <Route path="/rezervari" element={<RezervariPage />} />;

/**
 * Textele randurilor dintr-o sectiune a paginii.
 * @param {string} titlu
 * @returns {string[]}
 */
function getRanduri(titlu) {
  return within(screen.getByRole('region', { name: titlu }))
    .getAllByRole('listitem')
    .map((rand) => rand.textContent);
}

describe('RezervariPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ACUM);
    salveazaToken('token-ana');
    vi.mocked(getProfil).mockResolvedValue(ANA);
    vi.mocked(getRezervari).mockReset();
    vi.mocked(cancelRezervare).mockReset();
    vi.mocked(getSetariPenalizari).mockResolvedValue(SETARI);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('imparte rezervarile in Viitoare si Istoric, cu etichetele starilor', async () => {
    vi.mocked(getRezervari).mockResolvedValue([
      rezervare(1, 'Confirmata', '2026-11-25T10:00:00+02:00', 'Teren tenis'),
      rezervare(2, 'Confirmata', '2026-11-19T10:00:00+02:00', 'Sala fitness'),
      rezervare(3, 'Anulata', '2026-11-22T10:00:00+02:00', 'Bazin'),
      rezervare(
        4,
        'PrezentaConfirmata',
        '2026-11-20T11:30:00+02:00',
        'Sala box',
      ),
      rezervare(5, 'Neonorata', '2026-11-18T10:00:00+02:00', 'Teren fotbal'),
      rezervare(
        6,
        'PrezentaConfirmata',
        '2026-11-21T08:00:00+02:00',
        'Sala yoga',
      ),
      rezervare(7, 'Confirmata', '2026-11-21T10:00:00+02:00', 'Teren baschet'),
    ]);

    renderAplicatia('/rezervari', RUTE);

    await screen.findByRole('region', { name: 'Viitoare' });
    const viitoare = getRanduri('Viitoare');
    expect(viitoare).toHaveLength(4);
    expect(viitoare[0]).toMatch(/Sala box.*11:30 – 12:30.*În desfășurare/);
    expect(viitoare[1]).toMatch(
      /Sala yoga.*08:00 – 09:00.*Prezență confirmată/,
    );
    expect(viitoare[2]).toMatch(/Teren baschet.*Confirmată/);
    expect(viitoare[3]).toMatch(/Teren tenis.*25 noiembrie.*Confirmată/);

    const istoric = getRanduri('Istoric');
    expect(istoric).toHaveLength(3);
    expect(istoric[0]).toMatch(/Bazin.*Anulată/);
    expect(istoric[1]).toMatch(/Sala fitness.*Finalizată/);
    expect(istoric[2]).toMatch(/Teren fotbal.*Neonorată/);

    expect(screen.getByRole('link', { name: /Bazin/ })).toHaveAttribute(
      'href',
      '/rezervari/3',
    );
  });

  it('cand nu exista rezervari trimite spre facilitati', async () => {
    vi.mocked(getRezervari).mockResolvedValue([]);

    renderAplicatia('/rezervari', RUTE);

    expect(
      await screen.findByText(/Nu ai încă nicio rezervare/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Vezi facilitățile' }),
    ).toHaveAttribute('href', '/facilitati');
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('arata mesajul de eroare cand serverul nu raspunde', async () => {
    vi.mocked(getRezervari).mockRejectedValue({ request: {} });

    renderAplicatia('/rezervari', RUTE);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Serverul nu răspunde',
    );
  });

  it('anuleaza doar rezervarile active neincepute, dupa confirmare', async () => {
    const tenis = rezervare(
      1,
      'Confirmata',
      '2026-11-25T10:00:00+02:00',
      'Teren tenis',
    );
    vi.mocked(getRezervari)
      .mockResolvedValueOnce([
        tenis,
        rezervare(
          4,
          'PrezentaConfirmata',
          '2026-11-20T11:30:00+02:00',
          'Sala box',
        ),
        rezervare(3, 'Anulata', '2026-11-22T10:00:00+02:00', 'Bazin'),
      ])
      .mockResolvedValue([{ ...tenis, stare_rezervare: 'Anulata' }]);
    vi.mocked(cancelRezervare).mockResolvedValue({
      ...tenis,
      stare_rezervare: 'Anulata',
    });

    const user = renderAplicatia('/rezervari', RUTE);

    const butoane = await screen.findAllByRole('button', { name: /Anulează/ });
    expect(butoane).toHaveLength(1);
    expect(butoane[0]).toHaveAccessibleName(/Teren tenis/);

    await user.click(butoane[0]);
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Anulează',
      }),
    );

    expect(cancelRezervare).toHaveBeenCalledWith(1);
    await screen.findByRole('region', { name: 'Istoric' });
    expect(getRanduri('Istoric')[0]).toMatch(/Teren tenis.*Anulată/);
    expect(
      screen.queryByRole('region', { name: 'Viitoare' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('renuntarea in dialog nu trimite nicio cerere', async () => {
    vi.mocked(getRezervari).mockResolvedValue([
      rezervare(1, 'Confirmata', '2026-11-25T10:00:00+02:00', 'Teren tenis'),
    ]);

    const user = renderAplicatia('/rezervari', RUTE);

    await user.click(await screen.findByRole('button', { name: /Anulează/ }));
    await user.click(screen.getByRole('button', { name: 'Renunță' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(cancelRezervare).not.toHaveBeenCalled();
  });

  it('la 409 arata mesajul serverului si reincarca lista', async () => {
    vi.mocked(getRezervari).mockResolvedValue([
      rezervare(1, 'Confirmata', '2026-11-25T10:00:00+02:00', 'Teren tenis'),
    ]);
    vi.mocked(cancelRezervare).mockRejectedValue({
      response: {
        status: 409,
        data: {
          cod: 'ANULARE_TARZIE',
          mesaj: 'Rezervarea nu se mai poate anula: slotul a inceput deja.',
        },
      },
    });

    const user = renderAplicatia('/rezervari', RUTE);

    await user.click(await screen.findByRole('button', { name: /Anulează/ }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Anulează',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'slotul a inceput deja',
    );
    expect(getRezervari).toHaveBeenCalledTimes(2);
  });

  it('dupa un 409 ascunde Anuleaza daca slotul a inceput intre timp', async () => {
    vi.mocked(getRezervari).mockResolvedValue([
      rezervare(1, 'Confirmata', '2026-11-20T12:30:00+02:00', 'Teren tenis'),
    ]);
    vi.mocked(cancelRezervare).mockRejectedValue({
      response: {
        status: 409,
        data: {
          cod: 'ANULARE_TARZIE',
          mesaj: 'Rezervarea nu se mai poate anula: slotul a inceput deja.',
        },
      },
    });

    const user = renderAplicatia('/rezervari', RUTE);

    await user.click(await screen.findByRole('button', { name: /Anulează/ }));
    vi.setSystemTime(new Date('2026-11-20T12:31:00+02:00'));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Anulează',
      }),
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(getRanduri('Viitoare')[0]).toMatch(/În desfășurare/);
    expect(
      screen.queryByRole('button', { name: /Anulează/ }),
    ).not.toBeInTheDocument();
  });
});
