import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SesiuneProvider from '../../components/SesiuneProvider.jsx';

import AutentificarePage from './AutentificarePage.jsx';

vi.mock('../../api/authApi.js', () => ({
  loginUtilizator: vi.fn(),
  registerUtilizator: vi.fn(),
}));
vi.mock('../../api/utilizatoriApi.js', () => ({ getProfil: vi.fn() }));

/**
 * Randeaza pagina de autentificare, cu sesiunea, pornind de la `ruta`.
 * @param {string | object} ruta Intrarea initiala din istoric.
 */
function renderPagina(ruta) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[ruta]}>
        <SesiuneProvider>
          <Routes>
            <Route path="/autentificare" element={<AutentificarePage />} />
          </Routes>
        </SesiuneProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AutentificarePage – confirmarea e-mailului', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('dupa inregistrare cere confirmarea e-mailului primit', () => {
    renderPagina({
      pathname: '/autentificare',
      state: { email: 'ana.pop@student.usv.ro' },
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Contul a fost creat. Ți-am trimis pe ana.pop@student.usv.ro un link de confirmare: deschide-l, apoi autentifică-te.',
    );
    expect(screen.getByLabelText('E-mail')).toHaveValue(
      'ana.pop@student.usv.ro',
    );
  });

  it('dupa link-ul de confirmare anunta ca adresa e confirmata', () => {
    renderPagina('/autentificare?confirmat=1');

    expect(screen.getByRole('status')).toHaveTextContent(
      'Adresa de e-mail a fost confirmată. Acum te poți autentifica.',
    );
  });

  it('fara inregistrare sau confirmare nu arata niciun mesaj', () => {
    renderPagina('/autentificare');

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
