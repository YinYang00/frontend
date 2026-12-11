import { screen, within } from '@testing-library/react';
import { Route } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { salveazaToken } from '../api/httpClient.js';
import { getNotificari, markCitita } from '../api/notificariApi.js';
import { getProfil } from '../api/utilizatoriApi.js';
import { emiteNotificareNoua } from '../test/eventSourceFals.js';
import { renderAplicatia } from '../test/renderAplicatia.jsx';

vi.mock('../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));
vi.mock('../api/notificariApi.js', () => ({
  getNotificari: vi.fn(),
  markCitita: vi.fn(),
}));

const ANA = {
  id_utilizator: 1,
  nume: 'Ana Pop',
  email: 'ana.pop@student.usv.ro',
  categorie: 'Student',
  rol: 'Utilizator',
};

/**
 * O notificare ca in raspunsul GET /notificari.
 * @param {number} id
 * @param {string} mesaj
 * @param {boolean} citita
 * @returns {object}
 */
function notificare(id, mesaj, citita) {
  return {
    id_notificare: id,
    tip: 'Confirmare',
    mesaj,
    data_trimiterii: '2026-12-09T10:30:00+02:00',
    citita,
  };
}

const CONFIRMARE = notificare(
  3,
  'Rezervarea la Teren tenis, 10:00-11:00, a fost confirmata.',
  false,
);
const ANULARE = notificare(
  2,
  'Rezervarea la Bazin olimpic, 12:00-13:00, a fost anulata.',
  false,
);
const VECHE = notificare(1, 'Rezervarea veche a fost confirmata.', true);

/**
 * Randeaza aplicatia cu Ana autentificata si notificarile date.
 * @param {object[]} notificari Raspunsul GET /notificari.
 * @returns {Promise<import('@testing-library/user-event').UserEvent>}
 */
async function renderCuNotificari(notificari) {
  salveazaToken('abc.def.ghi');
  vi.mocked(getProfil).mockResolvedValue(ANA);
  vi.mocked(getNotificari).mockResolvedValue(notificari);
  const user = renderAplicatia(
    '/',
    <>
      <Route path="/" element={<p>Acasă</p>} />
      <Route path="/rezervari" element={<p>Lista rezervărilor</p>} />
    </>,
  );
  await within(screen.getByRole('banner')).findByText(ANA.nume);
  return user;
}

describe('CentruNotificari', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(getProfil).mockReset();
    vi.mocked(getNotificari).mockReset();
    vi.mocked(markCitita).mockReset();
  });

  it('Guest nu vede clopotelul', () => {
    renderAplicatia('/', <Route path="/" element={<p>Acasă</p>} />);

    expect(
      screen.queryByRole('button', { name: /Notificări/ }),
    ).not.toBeInTheDocument();
    expect(getNotificari).not.toHaveBeenCalled();
  });

  it('clopotelul arata numarul notificarilor necitite', async () => {
    await renderCuNotificari([CONFIRMARE, ANULARE, VECHE]);

    expect(
      await screen.findByRole('button', { name: 'Notificări, 2 necitite' }),
    ).toBeInTheDocument();
  });

  it('marcarea ca citita scade numarul necititelor', async () => {
    const user = await renderCuNotificari([CONFIRMARE, ANULARE, VECHE]);
    vi.mocked(markCitita).mockResolvedValue();

    await user.click(
      await screen.findByRole('button', { name: 'Notificări, 2 necitite' }),
    );
    const lista = screen.getByRole('list', { name: 'Notificări' });
    // Starea fiecarei notificari se aude, nu doar se vede.
    expect(
      within(lista)
        .getAllByRole('listitem')
        .map((element) => within(element).getByRole('link').textContent),
    ).toEqual([
      `Necitită: ${CONFIRMARE.mesaj}`,
      `Necitită: ${ANULARE.mesaj}`,
      `Citită: ${VECHE.mesaj}`,
    ]);
    const [primul, , ultimul] = within(lista).getAllByRole('listitem');
    expect(
      within(ultimul).queryByRole('button', { name: 'Marchează ca citită' }),
    ).not.toBeInTheDocument();

    vi.mocked(getNotificari).mockResolvedValue([
      { ...CONFIRMARE, citita: true },
      ANULARE,
      VECHE,
    ]);
    const marcare = within(primul).getByRole('button', {
      name: 'Marchează ca citită',
    });
    expect(marcare).toHaveAccessibleDescription(CONFIRMARE.mesaj);
    await user.click(marcare);

    expect(markCitita).toHaveBeenCalledWith(CONFIRMARE.id_notificare);
    expect(
      await screen.findByRole('button', { name: 'Notificări, 1 necitită' }),
    ).toBeInTheDocument();
    // Butonul dispare, deci focusul ramane pe notificare, nu se pierde.
    expect(within(primul).getByRole('link')).toHaveFocus();
  });

  it('o notificare duce la rezervarile utilizatorului', async () => {
    const user = await renderCuNotificari([CONFIRMARE]);

    await user.click(
      await screen.findByRole('button', { name: 'Notificări, 1 necitită' }),
    );
    await user.click(
      screen.getByRole('link', { name: `Necitită: ${CONFIRMARE.mesaj}` }),
    );

    expect(screen.getByText('Lista rezervărilor')).toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: 'Notificări' }),
    ).not.toBeInTheDocument();
  });

  it('o notificare noua creste numarul necititelor fara reincarcare', async () => {
    await renderCuNotificari([ANULARE, VECHE]);
    await screen.findByRole('button', { name: 'Notificări, 1 necitită' });

    vi.mocked(getNotificari).mockResolvedValue([CONFIRMARE, ANULARE, VECHE]);
    emiteNotificareNoua({ id_notificare: CONFIRMARE.id_notificare });

    expect(
      await screen.findByRole('button', { name: 'Notificări, 2 necitite' }),
    ).toBeInTheDocument();
  });

  it('o notificare noua se anunta cititorului de ecran', async () => {
    await renderCuNotificari([ANULARE, VECHE]);
    await screen.findByRole('button', { name: 'Notificări, 1 necitită' });
    // La prima incarcare nu se anunta nimic.
    expect(screen.queryByText(/Notificare nouă/)).not.toBeInTheDocument();

    vi.mocked(getNotificari).mockResolvedValue([CONFIRMARE, ANULARE, VECHE]);
    emiteNotificareNoua({ id_notificare: CONFIRMARE.id_notificare });

    expect(
      await screen.findByText(`Notificare nouă: ${CONFIRMARE.mesaj}`),
    ).toBeInTheDocument();
    const regiune = screen.getByText(
      `Notificare nouă: ${CONFIRMARE.mesaj}`,
    ).parentElement;
    expect(regiune).toHaveAttribute('aria-live', 'polite');
  });

  it('panoul se deschide si se inchide de la tastatura', async () => {
    const user = await renderCuNotificari([CONFIRMARE]);
    const clopotel = await screen.findByRole('button', {
      name: 'Notificări, 1 necitită',
    });
    expect(clopotel).toHaveAttribute('aria-expanded', 'false');

    clopotel.focus();
    await user.keyboard('{Enter}');
    expect(clopotel).toHaveAttribute('aria-expanded', 'true');
    await user.tab();
    expect(
      screen.getByRole('link', { name: `Necitită: ${CONFIRMARE.mesaj}` }),
    ).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(clopotel).toHaveAttribute('aria-expanded', 'false');
    expect(clopotel).toHaveFocus();
  });

  it('fara notificari, lista spune ca nu exista', async () => {
    const user = await renderCuNotificari([]);

    await user.click(screen.getByRole('button', { name: 'Notificări' }));

    expect(await screen.findByText('Nu ai notificări.')).toBeInTheDocument();
  });

  it('daca notificarile nu se incarca, panoul arata eroarea', async () => {
    salveazaToken('abc.def.ghi');
    vi.mocked(getProfil).mockResolvedValue(ANA);
    vi.mocked(getNotificari).mockRejectedValue({
      response: { data: { mesaj: 'Eroare la notificari.' } },
    });
    const user = renderAplicatia(
      '/',
      <Route path="/" element={<p>Acasă</p>} />,
    );

    await user.click(await screen.findByRole('button', { name: 'Notificări' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Eroare la notificari.',
    );
  });
});
