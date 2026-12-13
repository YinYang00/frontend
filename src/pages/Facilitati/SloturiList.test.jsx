import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getFacilitate, getSloturi } from '../../api/facilitatiApi.js';
import { salveazaToken } from '../../api/httpClient.js';
import { getProfil } from '../../api/utilizatoriApi.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import FacilitatePage from './FacilitatePage.jsx';

vi.mock('../../api/facilitatiApi.js', () => ({
  getFacilitate: vi.fn(),
  getSloturi: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));
vi.mock('../../api/listaAsteptareApi.js', () => ({
  getInscrieri: vi.fn(async () => []),
  createInscriere: vi.fn(),
}));

const TENIS = {
  id_facilitate: 7,
  denumire: 'Teren tenis',
  tip: 'Tenis',
  capacitate_maxima: 1,
  locatie: 'Complex sportiv',
};

// Marti, 24 noiembrie 2026, 10:00 in Romania (+02:00).
const ACUM = new Date('2026-11-24T08:00:00Z');

/**
 * Un slot de o ora de pe 24 noiembrie 2026.
 * @param {number} id
 * @param {string} inceput ora de inceput, UTC
 * @param {string} sfarsit ora de sfarsit, UTC
 * @param {string} [stare]
 * @returns {object}
 */
function createSlot(id, inceput, sfarsit, stare = 'Liber') {
  return {
    id_slot: id,
    id_facilitate: 7,
    ora_inceput: `2026-11-24T${inceput}:00Z`,
    ora_sfarsit: `2026-11-24T${sfarsit}:00Z`,
    stare,
    locuri_libere: stare === 'Liber' ? 1 : 0,
  };
}

const RUTE = <Route path="/facilitati/:id" element={<FacilitatePage />} />;

/**
 * Deschide pagina facilitatii ca utilizator autentificat si intoarce
 * sloturile zilei de azi, in ordine.
 * @returns {Promise<HTMLElement[]>}
 */
async function getSloturiAfisate() {
  salveazaToken('abc.def.ghi');
  renderAplicatia('/facilitati/7', RUTE);
  return within(
    await screen.findByRole('list', { name: 'Sloturile zilei' }),
  ).getAllByRole('listitem');
}

describe('Actiunile pe sloturi', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(ACUM);
    vi.mocked(getFacilitate).mockReset().mockResolvedValue(TENIS);
    vi.mocked(getProfil).mockReset().mockResolvedValue({
      id_utilizator: 1,
      nume: 'Ana Pop',
      email: 'ana.pop@student.usv.ro',
      categorie: 'Student',
      rol: 'Utilizator',
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('nu ofera rezervarea pe sloturile Ocupat si Mentenanta', async () => {
    vi.mocked(getSloturi).mockResolvedValue([
      createSlot(42, '16:00', '17:00', 'Ocupat'),
      createSlot(43, '17:00', '18:00', 'Mentenanta'),
    ]);

    await getSloturiAfisate();

    expect(screen.getByText('Ocupat')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Rezervă/ }),
    ).not.toBeInTheDocument();
  });

  it('marcheaza sloturile incepute „Început”, fara rezervare', async () => {
    // La 10:00 in Romania, slotul 09:00 – 10:00 s-a terminat, iar cel
    // 09:30 – 10:30 e in desfasurare; amandoua au inceput.
    vi.mocked(getSloturi).mockResolvedValue([
      createSlot(44, '07:00', '08:00'),
      createSlot(45, '07:30', '08:30'),
      createSlot(41, '16:00', '17:00'),
    ]);

    const sloturi = await getSloturiAfisate();

    expect(sloturi.map((element) => element.textContent)).toEqual([
      expect.stringMatching(/09:00 – 10:00.*Început/),
      expect.stringMatching(/09:30 – 10:30.*Început/),
      expect.stringMatching(/18:00 – 19:00.*Liber/),
    ]);
    expect(sloturi[0]).not.toHaveTextContent('Liber');
    for (const inceput of sloturi.slice(0, 2)) {
      expect(
        within(inceput).queryByRole('button', { name: /Rezervă/ }),
      ).not.toBeInTheDocument();
    }
    expect(
      within(sloturi[2]).getByRole('button', { name: /Rezervă/ }),
    ).toBeVisible();
  });

  it('nu ofera lista de asteptare pe un slot ocupat inceput', async () => {
    vi.mocked(getSloturi).mockResolvedValue([
      createSlot(45, '07:30', '08:30', 'Ocupat'),
    ]);

    const [inceput] = await getSloturiAfisate();

    expect(inceput).toHaveTextContent('Început');
    expect(within(inceput).queryByRole('button')).not.toBeInTheDocument();
  });
});
