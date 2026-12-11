import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { salveazaToken } from '../../api/httpClient.js';
import {
  getOcupare,
  getOcupareCsv,
  getTopUtilizatori,
} from '../../api/statisticiApi.js';
import { getProfil } from '../../api/utilizatoriApi.js';
import RutaProtejata from '../../components/RutaProtejata.jsx';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import AdminStatisticiPage from './AdminStatisticiPage.jsx';

vi.mock('../../api/statisticiApi.js', () => ({
  getOcupare: vi.fn(),
  getOcupareCsv: vi.fn(),
  getTopUtilizatori: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));

const RUTE = (
  <Route element={<RutaProtejata rol="Administrator" />}>
    <Route path="/admin/statistici" element={<AdminStatisticiPage />} />
  </Route>
);

const ADMIN = {
  id_utilizator: 9,
  nume: 'Admin USV',
  email: 'admin@usv.ro',
  categorie: 'PersonalAdministrativ',
  rol: 'Administrator',
};

const OCUPARE = [
  {
    id_facilitate: 1,
    denumire: 'Bazin',
    ore_rezervate: 0,
    ore_disponibile: 0,
    rata_ocupare: 0,
  },
  {
    id_facilitate: 2,
    denumire: 'Teren tenis',
    ore_rezervate: 3,
    ore_disponibile: 6,
    rata_ocupare: 0.5,
  },
];

const TOP = [
  {
    id_utilizator: 4,
    nume: 'Ana Pop',
    email: 'ana.pop@student.usv.ro',
    numar_rezervari: 2,
    numar_neonorate: 1,
    rata_neonorare: 1,
  },
  {
    id_utilizator: 5,
    nume: 'Bogdan Ion',
    email: 'bogdan.ion@student.usv.ro',
    numar_rezervari: 1,
    numar_neonorate: 0,
    rata_neonorare: null,
  },
];

// Azi e 11 decembrie 2026 in Romania; perioada implicita sunt ultimele 30
// de zile, cu azi inclusiv.
const PERIOADA_IMPLICITA = { de_la: '2026-11-12', pana_la: '2026-12-11' };

/**
 * Deschide pagina ca administrator.
 * @returns {import('@testing-library/user-event').UserEvent}
 */
function deschidePagina() {
  salveazaToken('token-admin');
  return renderAplicatia('/admin/statistici', RUTE);
}

describe('AdminStatisticiPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-11T10:00:00+02:00'));
    vi.mocked(getProfil).mockReset().mockResolvedValue(ADMIN);
    vi.mocked(getOcupare).mockReset().mockResolvedValue(OCUPARE);
    vi.mocked(getTopUtilizatori).mockReset().mockResolvedValue(TOP);
    vi.mocked(getOcupareCsv).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('arata ocuparea pe facilitati pentru ultimele 30 de zile, ca tabel', async () => {
    deschidePagina();

    const tabel = await screen.findByRole('table', {
      name: 'Gradul de ocupare pe facilități',
    });
    const randuri = within(tabel).getAllByRole('row');
    expect(randuri[1]).toHaveTextContent('Bazin0 h0 h0 %');
    expect(randuri[2]).toHaveTextContent('Teren tenis3 h6 h50 %');
    expect(getOcupare).toHaveBeenCalledWith(PERIOADA_IMPLICITA);
  });

  it('reincarca statisticile pentru perioada aleasa', async () => {
    const user = deschidePagina();
    await screen.findByRole('table', {
      name: 'Gradul de ocupare pe facilități',
    });

    const deLa = screen.getByLabelText('De la');
    const panaLa = screen.getByLabelText('Până la');
    await user.clear(deLa);
    await user.type(deLa, '2026-10-01');
    await user.clear(panaLa);
    await user.type(panaLa, '2026-10-31');
    await user.click(
      screen.getByRole('button', { name: 'Arată statisticile' }),
    );

    const perioada = { de_la: '2026-10-01', pana_la: '2026-10-31' };
    expect(getOcupare).toHaveBeenLastCalledWith(perioada);
    expect(getTopUtilizatori).toHaveBeenLastCalledWith(perioada);
  });

  it.each([
    [
      '2026-10-31',
      '2026-10-01',
      'Data de sfârșit nu poate fi înainte de data de început.',
    ],
    ['2025-01-01', '2026-10-01', 'Perioada poate avea cel mult 366 de zile.'],
  ])('refuza perioada %s - %s', async (inceput, sfarsit, mesaj) => {
    const user = deschidePagina();
    await screen.findByRole('table', {
      name: 'Gradul de ocupare pe facilități',
    });
    vi.mocked(getOcupare).mockClear();

    const deLa = screen.getByLabelText('De la');
    const panaLa = screen.getByLabelText('Până la');
    await user.clear(deLa);
    await user.type(deLa, inceput);
    await user.clear(panaLa);
    await user.type(panaLa, sfarsit);
    await user.click(
      screen.getByRole('button', { name: 'Arată statisticile' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(mesaj);
    expect(getOcupare).not.toHaveBeenCalled();
  });

  it('arata topul utilizatorilor cu rata de neonorare', async () => {
    deschidePagina();

    const tabel = await screen.findByRole('table', {
      name: 'Topul utilizatorilor după rezervări',
    });
    const randuri = within(tabel).getAllByRole('row');
    expect(randuri[1]).toHaveTextContent(
      'Ana Popana.pop@student.usv.ro21100 %',
    );
    // Fara rezervari terminate rata nu se poate calcula.
    expect(randuri[2]).toHaveTextContent(
      'Bogdan Ionbogdan.ion@student.usv.ro10—nicio rezervare terminată',
    );
    expect(getTopUtilizatori).toHaveBeenCalledWith(PERIOADA_IMPLICITA);
  });

  it('spune cand nu exista rezervari in perioada', async () => {
    vi.mocked(getTopUtilizatori).mockResolvedValue([]);
    deschidePagina();

    expect(
      await screen.findByText('Nicio rezervare în perioada aleasă.'),
    ).toBeInTheDocument();
  });

  it('arata graficul ocuparii, descris de tabelul cu aceleasi valori', async () => {
    deschidePagina();

    const grafic = await screen.findByRole('img', {
      name: 'Grafic cu bare: gradul de ocupare pe facilități',
    });
    expect(grafic).toHaveAccessibleDescription(
      'Valorile sunt în tabelul „Gradul de ocupare pe facilități” de mai jos.',
    );
    expect(
      screen.getByRole('table', { name: 'Gradul de ocupare pe facilități' }),
    ).toBeInTheDocument();
  });

  describe('exportul CSV', () => {
    let descarcari;

    beforeEach(() => {
      // jsdom nu descarca fisiere si nu are URL.createObjectURL.
      URL.createObjectURL = vi.fn(() => 'blob:ocupare');
      URL.revokeObjectURL = vi.fn();
      descarcari = [];
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
        function retine() {
          descarcari.push({ href: this.href, download: this.download });
        },
      );
    });

    afterEach(() => {
      delete URL.createObjectURL;
      delete URL.revokeObjectURL;
      vi.restoreAllMocks();
    });

    it('descarca ocuparea perioadei ca fisier CSV', async () => {
      const fisier = new Blob(['id_facilitate,denumire\r\n'], {
        type: 'text/csv',
      });
      vi.mocked(getOcupareCsv).mockResolvedValue(fisier);
      const user = deschidePagina();

      await user.click(
        await screen.findByRole('button', { name: 'Exportă CSV' }),
      );

      expect(getOcupareCsv).toHaveBeenCalledWith(PERIOADA_IMPLICITA);
      expect(URL.createObjectURL).toHaveBeenCalledWith(fisier);
      expect(descarcari).toEqual([
        {
          href: 'blob:ocupare',
          download: 'ocupare-2026-11-12-2026-12-11.csv',
        },
      ]);
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:ocupare');
    });

    it('arata eroarea cand exportul nu reuseste', async () => {
      vi.mocked(getOcupareCsv).mockRejectedValue({
        response: {
          data: { mesaj: 'Doar un administrator poate face aceasta operatie.' },
        },
      });
      const user = deschidePagina();

      await user.click(
        await screen.findByRole('button', { name: 'Exportă CSV' }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Doar un administrator poate face aceasta operatie.',
      );
      expect(descarcari).toEqual([]);
    });
  });

  it('nu arata statisticile unui utilizator fara rol de administrator', async () => {
    vi.mocked(getProfil).mockResolvedValue({ ...ADMIN, rol: 'Utilizator' });
    deschidePagina();

    expect(
      await screen.findByRole('heading', {
        name: 'Nu ai acces la această pagină',
      }),
    ).toBeInTheDocument();
    expect(getOcupare).not.toHaveBeenCalled();
    expect(getTopUtilizatori).not.toHaveBeenCalled();
  });
});
