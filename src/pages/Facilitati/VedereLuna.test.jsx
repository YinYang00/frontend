import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getFacilitate,
  getSloturi,
  getSloturiInterval,
} from '../../api/facilitatiApi.js';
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

describe('Calendarul pe luna', () => {
  it('marcheaza zilele cu locuri libere si deschide ziua aleasa', async () => {
    vi.mocked(getSloturiInterval).mockResolvedValue([
      slot(1, '2026-11-25T18:00:00+02:00'),
      slot(2, '2026-11-25T19:00:00+02:00'),
      slot(3, '2026-11-26T08:00:00+02:00', 'Ocupat'),
    ]);
    const user = renderAplicatia('/facilitati/7', RUTE);

    await alegeVederea(user, 'Lună');

    // Doar zilele lunii care sunt in fereastra de rezervare.
    expect(getSloturiInterval).toHaveBeenCalledWith(
      7,
      '2026-11-24',
      '2026-11-30',
    );
    const luna = await screen.findByRole('table', { name: 'noiembrie 2026' });
    const miercuri = within(luna).getByRole('button', {
      name: 'miercuri, 25 noiembrie, 2 sloturi libere',
    });
    // O zi fara locuri libere se poate deschide (administratorul vede si
    // sloturile ocupate); o zi fara sloturi si o zi trecuta, nu.
    expect(
      within(luna).getByRole('button', {
        name: 'joi, 26 noiembrie, niciun slot liber',
      }),
    ).toBeInTheDocument();
    expect(
      within(luna).queryByRole('button', { name: /27 noiembrie/ }),
    ).not.toBeInTheDocument();
    expect(
      within(luna).queryByRole('button', { name: /10 noiembrie/ }),
    ).not.toBeInTheDocument();

    await user.click(miercuri);

    expect(getSloturi).toHaveBeenLastCalledWith(7, '2026-11-25');
    expect(screen.getByRole('button', { name: /25 nov/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('trece doar la lunile din fereastra de rezervare', async () => {
    const user = renderAplicatia('/facilitati/7', RUTE);
    await alegeVederea(user, 'Lună');

    const anterioara = await screen.findByRole('button', {
      name: 'Luna anterioară',
    });
    const urmatoare = screen.getByRole('button', { name: 'Luna următoare' });
    expect(anterioara).toBeDisabled();

    await user.click(urmatoare);

    expect(
      await screen.findByRole('table', { name: 'decembrie 2026' }),
    ).toBeInTheDocument();
    expect(getSloturiInterval).toHaveBeenLastCalledWith(
      7,
      '2026-12-01',
      '2026-12-07',
    );
    expect(urmatoare).toBeDisabled();
    expect(anterioara).toBeEnabled();
  });

  it('pastreaza vederea in adresa, ca la revenirea de la autentificare', async () => {
    renderAplicatia('/facilitati/7?vedere=luna&zi=2026-12-03', RUTE);

    expect(
      await screen.findByRole('table', { name: 'decembrie 2026' }),
    ).toBeInTheDocument();
  });
});
