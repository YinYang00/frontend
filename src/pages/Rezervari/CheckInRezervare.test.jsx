import { act, screen } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { salveazaToken } from '../../api/httpClient.js';
import { checkInRezervare, getRezervare } from '../../api/rezervariApi.js';
import { getProfil } from '../../api/utilizatoriApi.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import RezervarePage from './RezervarePage.jsx';

// Check-in-ul se testeaza pe pagina rezervarii, unde il vede utilizatorul;
// cand apare codul QR se testeaza in RezervarePage.test.jsx.

vi.mock('../../api/rezervariApi.js', () => ({
  getRezervare: vi.fn(),
  cancelRezervare: vi.fn(),
  checkInRezervare: vi.fn(),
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

// O rezervare ca in raspunsul GET /rezervari/{id_rezervare}, pentru slotul
// de miercuri 25 noiembrie, 10:00 - 11:00.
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

describe('CheckInRezervare', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ACUM);
    salveazaToken('token-ana');
    vi.mocked(getProfil).mockResolvedValue(ANA);
    vi.mocked(getRezervare).mockReset();
    vi.mocked(checkInRezervare).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('check-in', () => {
    const CHECK_IN = { name: 'Check-in' };

    /**
     * Muta ceasul la ora data (ora Romaniei), in ziua rezervarii.
     * @param {string} ora `HH:MM:SS`
     */
    function setOra(ora) {
      vi.setSystemTime(new Date(`2026-11-25T${ora}+02:00`));
    }

    it('confirma prezenta in fereastra si arata starea noua', async () => {
      setOra('09:55:00');
      const prezenta = { ...REZERVARE, stare_rezervare: 'PrezentaConfirmata' };
      vi.mocked(getRezervare)
        .mockResolvedValueOnce(REZERVARE)
        .mockResolvedValue(prezenta);
      vi.mocked(checkInRezervare).mockResolvedValue(prezenta);

      const user = renderAplicatia('/rezervari/7', RUTE);
      await user.click(await screen.findByRole('button', CHECK_IN));

      expect(checkInRezervare).toHaveBeenCalledWith(7, 'a1b2c3d4-e5f6');
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Prezența ta a fost confirmată.',
      );
      expect(
        await screen.findByText('Prezență confirmată'),
      ).toBeInTheDocument();
      expect(screen.queryByRole('button', CHECK_IN)).not.toBeInTheDocument();
      expect(
        screen.queryByRole('img', { name: 'Codul QR al rezervării' }),
      ).not.toBeInTheDocument();
    });

    it('dupa check-in in timpul slotului confirma prezenta printr-un mesaj', async () => {
      setOra('10:05:00');
      const prezenta = { ...REZERVARE, stare_rezervare: 'PrezentaConfirmata' };
      vi.mocked(getRezervare)
        .mockResolvedValueOnce(REZERVARE)
        .mockResolvedValue(prezenta);
      vi.mocked(checkInRezervare).mockResolvedValue(prezenta);

      const user = renderAplicatia('/rezervari/7', RUTE);
      expect(await screen.findByText('În desfășurare')).toBeInTheDocument();
      await user.click(screen.getByRole('button', CHECK_IN));

      // Eticheta ramane "In desfasurare", ca in lista rezervarilor; mesajul
      // spune ca check-in-ul a reusit.
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Prezența ta a fost confirmată.',
      );
      expect(screen.queryByRole('button', CHECK_IN)).not.toBeInTheDocument();
    });

    it.each([
      [
        'check-in tarziu',
        409,
        'CHECK_IN_TARZIU',
        'Check-in-ul s-a putut face pana la 25 noiembrie 10:15.',
      ],
      [
        'cod gresit',
        400,
        'COD_QR_GRESIT',
        'Codul QR nu corespunde rezervarii.',
      ],
    ])('arata eroarea serverului: %s', async (_caz, status, cod, mesaj) => {
      setOra('10:10:00');
      vi.mocked(getRezervare).mockResolvedValue(REZERVARE);
      vi.mocked(checkInRezervare).mockRejectedValue({
        response: { status, data: { cod, mesaj } },
      });

      const user = renderAplicatia('/rezervari/7', RUTE);
      await user.click(await screen.findByRole('button', CHECK_IN));

      expect(await screen.findByRole('alert')).toHaveTextContent(mesaj);
      expect(screen.getByRole('button', CHECK_IN)).toBeEnabled();
    });

    // Ora, momentul rezervarii, starea butonului si fereastra afisata.
    it.each([
      [
        '09:49:59',
        '10:00',
        'toBeDisabled',
        'se poate face între 09:50 și 10:15',
      ],
      [
        '09:50:00',
        '10:00',
        'toBeEnabled',
        'se poate face între 09:50 și 10:15',
      ],
      [
        '10:15:00',
        '10:00',
        'toBeEnabled',
        'se poate face între 09:50 și 10:15',
      ],
      ['10:15:01', '10:00', 'toBeDisabled', 's-a putut face până la 10:15'],
      // Rezervare facuta in timpul slotului, din oferta.
      [
        '10:35:00',
        '10:20',
        'toBeEnabled',
        'se poate face între 10:20 și 10:35',
      ],
      ['10:35:01', '10:20', 'toBeDisabled', 's-a putut face până la 10:35'],
      // Rezervare facuta la sfarsitul slotului: fereastra se inchide cu el.
      [
        '10:55:00',
        '10:55',
        'toBeEnabled',
        'se poate face între 10:55 și 11:00',
      ],
    ])(
      'la %s, pentru o rezervare facuta la %s, butonul e %s',
      async (ora, creare, stareButon, fereastra) => {
        setOra(ora);
        // Rezervarile facute inainte de 09:50 au fereastra obisnuita.
        const dataCrearii =
          creare === '10:00'
            ? REZERVARE.data_crearii
            : `2026-11-25T${creare}:00+02:00`;
        vi.mocked(getRezervare).mockResolvedValue({
          ...REZERVARE,
          data_crearii: dataCrearii,
        });

        renderAplicatia('/rezervari/7', RUTE);

        const buton = await screen.findByRole('button', CHECK_IN);
        expect(buton)[stareButon]();
        expect(buton).toHaveAccessibleDescription(`Check-in-ul ${fereastra}.`);
      },
    );

    it('activeaza butonul cand se deschide fereastra, fara reincarcare', async () => {
      vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
      setOra('09:49:30');
      vi.mocked(getRezervare).mockResolvedValue(REZERVARE);

      renderAplicatia('/rezervari/7', RUTE);
      const buton = await screen.findByRole('button', CHECK_IN);
      expect(buton).toBeDisabled();
      act(() => vi.advanceTimersByTime(30_000));

      expect(buton).toBeEnabled();
    });

    it('pastreaza eroarea cand rezervarea nu mai e activa', async () => {
      setOra('10:10:00');
      vi.mocked(getRezervare)
        .mockResolvedValueOnce(REZERVARE)
        .mockResolvedValue({ ...REZERVARE, stare_rezervare: 'Neonorata' });
      vi.mocked(checkInRezervare).mockRejectedValue({
        response: {
          status: 409,
          data: {
            cod: 'REZERVARE_INACTIVA',
            mesaj: 'Rezervarea nu mai este activa.',
          },
        },
      });

      const user = renderAplicatia('/rezervari/7', RUTE);
      await user.click(await screen.findByRole('button', CHECK_IN));

      expect(await screen.findByText('Neonorată')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Rezervarea nu mai este activa.',
      );
    });

    it('ascunde codul imediat dupa check-in, fara sa astepte reincarcarea', async () => {
      setOra('09:55:00');
      vi.mocked(getRezervare)
        .mockResolvedValueOnce(REZERVARE)
        .mockReturnValue(new Promise(() => {}));
      vi.mocked(checkInRezervare).mockResolvedValue({
        ...REZERVARE,
        stare_rezervare: 'PrezentaConfirmata',
      });

      const user = renderAplicatia('/rezervari/7', RUTE);
      await user.click(await screen.findByRole('button', CHECK_IN));

      expect(
        await screen.findByText('Prezență confirmată'),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('img', { name: 'Codul QR al rezervării' }),
      ).not.toBeInTheDocument();
    });
  });
});
