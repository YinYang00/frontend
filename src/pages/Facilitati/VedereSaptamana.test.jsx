import { act, screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getFacilitate,
  getSloturi,
  getSloturiInterval,
} from '../../api/facilitatiApi.js';
import { emiteSlotActualizat } from '../../test/eventSourceFals.js';
import { renderAplicatia } from '../../test/renderAplicatia.jsx';

import FacilitatePage from './FacilitatePage.jsx';

vi.mock('../../api/facilitatiApi.js', () => ({
  getFacilitate: vi.fn(),
  getSloturi: vi.fn(),
  getSloturiInterval: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));

const BAZIN = {
  id_facilitate: 7,
  denumire: 'Bazin olimpic',
  tip: 'Înot',
  capacitate_maxima: 30,
  locatie: 'Complex sportiv',
};

// Marti, 24 noiembrie 2026, 10:00 in Romania (+02:00). Fereastra de
// rezervare tine pana luni, 7 decembrie.
const ACUM = new Date('2026-11-24T08:00:00Z');

const RUTE = <Route path="/facilitati/:id" element={<FacilitatePage />} />;

/**
 * Un slot de o ora al bazinului.
 * @param {number} id
 * @param {string} inceput ISO 8601 cu offset.
 * @param {string} stare
 */
function slot(id, inceput, stare = 'Liber') {
  const ora = new Date(inceput);
  return {
    id_slot: id,
    id_facilitate: 7,
    ora_inceput: inceput,
    ora_sfarsit: new Date(ora.getTime() + 3_600_000).toISOString(),
    stare,
    locuri_libere: stare === 'Liber' ? 5 : 0,
  };
}

/**
 * Apasa butonul vederii date din comutator.
 * @param {import('@testing-library/user-event').UserEvent} user
 * @param {string} vedere
 */
async function alegeVederea(user, vedere) {
  const comutator = await screen.findByRole('group', {
    name: 'Vederea calendarului',
  });
  await user.click(within(comutator).getByRole('button', { name: vedere }));
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(ACUM);
  vi.mocked(getFacilitate).mockReset().mockResolvedValue(BAZIN);
  vi.mocked(getSloturi).mockReset().mockResolvedValue([]);
  vi.mocked(getSloturiInterval).mockReset().mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Calendarul pe saptamana', () => {
  it('arata saptamana de luni pana duminica, pe zile, cu starea sloturilor', async () => {
    vi.mocked(getSloturiInterval).mockResolvedValue([
      slot(1, '2026-11-24T18:00:00+02:00'),
      slot(2, '2026-11-26T08:00:00+02:00', 'Ocupat'),
      // Inca duminica, 29 noiembrie, in Romania, desi in UTC e 28.
      slot(3, '2026-11-29T00:30:00+02:00', 'Mentenanta'),
    ]);
    const user = renderAplicatia('/facilitati/7', RUTE);

    await alegeVederea(user, 'Săptămână');

    // Luni, 23 noiembrie, a trecut, deci se cer sloturile de marti incolo.
    expect(getSloturiInterval).toHaveBeenCalledWith(
      7,
      '2026-11-24',
      '2026-11-29',
    );
    const zile = await screen.findAllByRole('region', { name: /noiembrie/ });
    expect(zile).toHaveLength(7);
    expect(zile[0]).toHaveAccessibleName('luni, 23 noiembrie');
    expect(
      within(zile[0]).getByText('În afara ferestrei de rezervare'),
    ).toBeInTheDocument();
    expect(
      within(zile[0]).queryByRole('button', { name: /Vezi ziua/ }),
    ).not.toBeInTheDocument();
    expect(within(zile[1]).getByText('18:00 – 19:00')).toBeInTheDocument();
    expect(within(zile[1]).getByText('Liber')).toBeInTheDocument();
    expect(within(zile[3]).getByText('Ocupat')).toBeInTheDocument();
    expect(within(zile[6]).getByText('00:30 – 01:30')).toBeInTheDocument();
    expect(within(zile[6]).getByText('Mentenanță')).toBeInTheDocument();
    expect(within(zile[2]).getByText('Fără sloturi')).toBeInTheDocument();
  });

  it('trece prin saptamanile ferestrei de rezervare, fara sa iasa din ea', async () => {
    const user = renderAplicatia('/facilitati/7', RUTE);
    await alegeVederea(user, 'Săptămână');

    const anterioara = await screen.findByRole('button', {
      name: 'Săptămâna anterioară',
    });
    const urmatoare = screen.getByRole('button', {
      name: 'Săptămâna următoare',
    });
    expect(anterioara).toBeDisabled();

    await user.click(urmatoare);
    expect(getSloturiInterval).toHaveBeenLastCalledWith(
      7,
      '2026-11-30',
      '2026-12-06',
    );

    // Fereastra se termina luni, 7 decembrie: din ultima saptamana se cere
    // doar ziua aceea.
    await user.click(urmatoare);
    expect(getSloturiInterval).toHaveBeenLastCalledWith(
      7,
      '2026-12-07',
      '2026-12-07',
    );
    expect(
      await screen.findByRole('region', { name: 'luni, 7 decembrie' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'duminică, 13 decembrie' }),
    ).toHaveTextContent('În afara ferestrei de rezervare');
    expect(urmatoare).toBeDisabled();
    expect(anterioara).toBeEnabled();
  });

  it('se actualizeaza in timp real la evenimentele facilitatii', async () => {
    const liber = slot(1, '2026-11-24T18:00:00+02:00');
    vi.mocked(getSloturiInterval).mockResolvedValue([liber]);
    const user = renderAplicatia('/facilitati/7', RUTE);
    await alegeVederea(user, 'Săptămână');
    const marti = await screen.findByRole('region', {
      name: 'marți, 24 noiembrie',
    });
    expect(within(marti).getByText('Liber')).toBeInTheDocument();

    vi.mocked(getSloturiInterval).mockResolvedValue([
      { ...liber, stare: 'Ocupat', locuri_libere: 0 },
    ]);
    act(() =>
      emiteSlotActualizat({
        id_slot: 1,
        id_facilitate: 7,
        stare: 'Ocupat',
        locuri_libere: 0,
      }),
    );

    expect(await within(marti).findByText('Ocupat')).toBeInTheDocument();
  });

  it('deschide ziua aleasa din saptamana in vederea pe zi', async () => {
    const user = renderAplicatia('/facilitati/7', RUTE);
    await alegeVederea(user, 'Săptămână');

    const joi = await screen.findByRole('region', {
      name: 'joi, 26 noiembrie',
    });
    await user.click(within(joi).getByRole('button', { name: /Vezi ziua/ }));

    expect(getSloturi).toHaveBeenLastCalledWith(7, '2026-11-26');
    expect(screen.getByRole('button', { name: /26 nov/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
