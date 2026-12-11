import { screen } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getFacilitati } from '../../api/facilitatiApi.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import AdminFacilitatiPage from '../Admin/AdminFacilitatiPage.jsx';

vi.mock('../../api/facilitatiApi.js', () => ({
  getFacilitati: vi.fn(),
  createFacilitate: vi.fn(),
  updateFacilitate: vi.fn(),
  deleteFacilitate: vi.fn(),
  updateImagineFacilitate: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));
vi.mock('../../api/setariPenalizariApi.js', () => ({
  getSetariPenalizari: vi.fn(async () => ({
    termen_anulare_ore: 24,
    prag_penalizari: 3,
    durata_restrictie_zile: 7,
  })),
  updateSetariPenalizari: vi.fn(),
}));

const FACILITATI = [
  {
    id_facilitate: 7,
    denumire: 'Bazin olimpic',
    tip: 'Înot',
    capacitate_maxima: 30,
    locatie: 'Complex sportiv',
  },
  {
    id_facilitate: 8,
    denumire: 'Teren de tenis',
    tip: 'Tenis',
    capacitate_maxima: 4,
    locatie: 'Corp E',
  },
];

const RUTE = (
  <Route path="/admin/facilitati" element={<AdminFacilitatiPage />} />
);

/**
 * Simuleaza preferinta de miscare redusa a sistemului.
 * @param {boolean} miscareRedusa
 */
function setMiscareRedusa(miscareRedusa) {
  vi.spyOn(window, 'matchMedia').mockImplementation((interogare) => ({
    matches: interogare === '(prefers-reduced-motion: reduce)' && miscareRedusa,
    media: interogare,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

describe('derularea la formularul facilitatii', () => {
  let scrollIntoView;

  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getFacilitati).mockResolvedValue(FACILITATI);
    scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    setMiscareRedusa(false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('muta focusul si deruleaza lin la formular dupa Editeaza', async () => {
    const user = renderAplicatia('/admin/facilitati', RUTE);

    await user.click(
      await screen.findByRole('button', { name: 'Editează Teren de tenis' }),
    );

    const titlu = screen.getByRole('heading', {
      name: 'Editează Teren de tenis',
    });
    expect(titlu).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    });
  });

  it('deruleaza fara animatie cand sistemul cere miscare redusa', async () => {
    setMiscareRedusa(true);
    const user = renderAplicatia('/admin/facilitati', RUTE);

    await user.click(
      await screen.findByRole('button', { name: 'Editează Teren de tenis' }),
    );

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'auto',
      block: 'start',
    });
  });

  it('deruleaza din nou la Editeaza pe alta facilitate cu formularul deschis', async () => {
    const user = renderAplicatia('/admin/facilitati', RUTE);
    await user.click(
      await screen.findByRole('button', { name: 'Editează Bazin olimpic' }),
    );
    scrollIntoView.mockClear();

    await user.click(
      screen.getByRole('button', { name: 'Editează Teren de tenis' }),
    );

    expect(
      screen.getByRole('heading', { name: 'Editează Teren de tenis' }),
    ).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('muta focusul la formular dupa Adauga facilitate', async () => {
    const user = renderAplicatia('/admin/facilitati', RUTE);

    await user.click(
      await screen.findByRole('button', { name: 'Adaugă facilitate' }),
    );

    expect(
      screen.getByRole('heading', { name: 'Facilitate nouă' }),
    ).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });
});
