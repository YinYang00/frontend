import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getFacilitati } from '../../api/facilitatiApi.js';
import {
  getSetariPenalizari,
  updateSetariPenalizari,
} from '../../api/setariPenalizariApi.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import AdminFacilitatiPage from './AdminFacilitatiPage.jsx';

vi.mock('../../api/facilitatiApi.js', () => ({
  getFacilitati: vi.fn(),
  createFacilitate: vi.fn(),
  updateFacilitate: vi.fn(),
  deleteFacilitate: vi.fn(),
  updateImagineFacilitate: vi.fn(),
}));
vi.mock('../../api/setariPenalizariApi.js', () => ({
  getSetariPenalizari: vi.fn(),
  updateSetariPenalizari: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));

// Sectiunea se testeaza pe pagina de administrare, unde o vede utilizatorul.
const RUTE = (
  <Route path="/admin/facilitati" element={<AdminFacilitatiPage />} />
);

const TERMEN = 'Termen de anulare gratuită (ore)';
const PRAG = 'Prag de penalizări';
const DURATA = 'Durata restricției (zile)';

const SETARI = {
  termen_anulare_ore: 24,
  prag_penalizari: 3,
  durata_restrictie_zile: 7,
};

const sectiune = () =>
  within(screen.getByRole('region', { name: 'Politica de anulare' }));

/**
 * Deschide pagina de administrare si asteapta formularul politicii.
 * @returns {Promise<import('@testing-library/user-event').UserEvent>}
 */
async function deschidePolitica() {
  const user = renderAplicatia('/admin/facilitati', RUTE);
  await screen.findByLabelText(TERMEN);
  return user;
}

/**
 * Inlocuieste valoarea unui camp.
 * @param {import('@testing-library/user-event').UserEvent} user
 * @param {string} eticheta
 * @param {string} valoare
 */
async function completeaza(user, eticheta, valoare) {
  const camp = screen.getByLabelText(eticheta);
  await user.clear(camp);
  await user.type(camp, valoare);
}

describe('PoliticaAnulare', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getFacilitati).mockResolvedValue([]);
    vi.mocked(getSetariPenalizari).mockReset().mockResolvedValue(SETARI);
    vi.mocked(updateSetariPenalizari).mockReset();
  });

  it('arata politica in vigoare si salveaza valorile noi', async () => {
    const salvate = {
      termen_anulare_ore: 12,
      prag_penalizari: 2,
      durata_restrictie_zile: 14,
    };
    vi.mocked(updateSetariPenalizari).mockResolvedValue(salvate);
    const user = await deschidePolitica();

    expect(screen.getByLabelText(TERMEN)).toHaveValue('24');
    expect(screen.getByLabelText(PRAG)).toHaveValue('3');
    expect(screen.getByLabelText(DURATA)).toHaveValue('7');

    await completeaza(user, TERMEN, '12');
    await completeaza(user, PRAG, '2');
    await completeaza(user, DURATA, '14');
    await user.click(screen.getByRole('button', { name: 'Salvează politica' }));

    expect(await sectiune().findByRole('status')).toHaveTextContent(
      'Politica de anulare a fost salvată.',
    );
    expect(updateSetariPenalizari).toHaveBeenCalledTimes(1);
    expect(updateSetariPenalizari).toHaveBeenCalledWith(salvate);
  });

  it.each([
    [TERMEN, '169', 'Termenul trebuie să fie un număr întreg între 0 și 168.'],
    [TERMEN, '1.5', 'Termenul trebuie să fie un număr întreg între 0 și 168.'],
    [PRAG, '0', 'Pragul trebuie să fie un număr întreg între 1 și 20.'],
    [PRAG, '21', 'Pragul trebuie să fie un număr întreg între 1 și 20.'],
    [DURATA, '0', 'Durata trebuie să fie un număr întreg între 1 și 90.'],
    [DURATA, '91', 'Durata trebuie să fie un număr întreg între 1 și 90.'],
  ])('nu trimite nimic cand %s este %s', async (eticheta, valoare, mesaj) => {
    const user = await deschidePolitica();

    await completeaza(user, eticheta, valoare);
    await user.click(screen.getByRole('button', { name: 'Salvează politica' }));

    expect(await screen.findByText(mesaj)).toBeInTheDocument();
    expect(screen.getByLabelText(eticheta)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(updateSetariPenalizari).not.toHaveBeenCalled();
  });

  it('accepta termenul zero: nicio anulare nu se numara', async () => {
    vi.mocked(updateSetariPenalizari).mockResolvedValue({
      ...SETARI,
      termen_anulare_ore: 0,
    });
    const user = await deschidePolitica();

    await completeaza(user, TERMEN, '0');
    await user.click(screen.getByRole('button', { name: 'Salvează politica' }));

    await sectiune().findByRole('status');
    expect(updateSetariPenalizari).toHaveBeenCalledWith({
      ...SETARI,
      termen_anulare_ore: 0,
    });
  });

  it('arata eroarea serverului la salvare', async () => {
    vi.mocked(updateSetariPenalizari).mockRejectedValue({
      response: {
        status: 403,
        data: { cod: 'ACCES_INTERZIS', mesaj: 'Doar administratorul.' },
      },
    });
    const user = await deschidePolitica();

    await user.click(screen.getByRole('button', { name: 'Salvează politica' }));

    expect(await sectiune().findByRole('alert')).toHaveTextContent(
      'Doar administratorul.',
    );
  });
});
