import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import FacilitateForm from './FacilitateForm.jsx';

/**
 * Randeaza formularul cu un onSubmit spionat.
 * @param {object} [facilitate]
 */
function renderForm(facilitate) {
  const onSubmit = vi.fn();
  render(
    <FacilitateForm
      facilitate={facilitate}
      isSaving={false}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  // applyAccept: false, ca testele sa poata alege si fisiere respinse.
  return { onSubmit, user: userEvent.setup({ applyAccept: false }) };
}

describe('FacilitateForm', () => {
  it('arata erorile de validare si nu trimite un formular gol', async () => {
    const { onSubmit, user } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Salvează' }));

    expect(
      await screen.findByText('Denumirea este obligatorie.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Denumire')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('trimite datele validate, cu capacitatea ca numar', async () => {
    const { onSubmit, user } = renderForm();

    await user.type(screen.getByLabelText('Denumire'), '  Teren tenis ');
    await user.type(screen.getByLabelText('Tip'), 'Tenis');
    await user.type(screen.getByLabelText('Capacitate maximă'), '2');
    await user.type(screen.getByLabelText('Locație'), 'Complex sportiv');
    await user.click(screen.getByRole('button', { name: 'Salvează' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toEqual({
      denumire: 'Teren tenis',
      tip: 'Tenis',
      capacitate_maxima: 2,
      locatie: 'Complex sportiv',
    });
  });

  it('respinge o capacitate mai mica decat 1', async () => {
    const { onSubmit, user } = renderForm();

    await user.type(screen.getByLabelText('Capacitate maximă'), '0');
    await user.click(screen.getByRole('button', { name: 'Salvează' }));

    expect(
      await screen.findByText('Capacitatea trebuie să fie cel puțin 1.'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('completeaza campurile la editare', () => {
    renderForm({
      id_facilitate: 3,
      denumire: 'Sala fitness',
      tip: 'Fitness',
      capacitate_maxima: 20,
      locatie: 'Camin 3',
    });

    expect(screen.getByLabelText('Denumire')).toHaveValue('Sala fitness');
    expect(screen.getByLabelText('Capacitate maximă')).toHaveValue(20);
  });

  describe('imaginea facilitatii', () => {
    beforeEach(() => {
      // jsdom nu are URL.createObjectURL, folosit pentru previzualizare.
      URL.createObjectURL = vi.fn(() => 'blob:previzualizare');
      URL.revokeObjectURL = vi.fn();
    });

    afterEach(() => {
      delete URL.createObjectURL;
      delete URL.revokeObjectURL;
    });

    /**
     * Completeaza campurile obligatorii ale formularului.
     * @param {import('@testing-library/user-event').UserEvent} user
     */
    async function completeaza(user) {
      await user.type(screen.getByLabelText('Denumire'), 'Teren tenis');
      await user.type(screen.getByLabelText('Tip'), 'Tenis');
      await user.type(screen.getByLabelText('Capacitate maximă'), '2');
      await user.type(screen.getByLabelText('Locație'), 'Complex sportiv');
    }

    it('trimite imaginea aleasa, cu previzualizare', async () => {
      const { onSubmit, user } = renderForm();
      const imagine = new File(['png'], 'teren.png', { type: 'image/png' });

      await completeaza(user);
      await user.upload(screen.getByLabelText('Adaugă imagine'), imagine);
      await user.click(screen.getByRole('button', { name: 'Salvează' }));

      expect(
        screen.getByRole('img', { name: 'Previzualizarea imaginii' }),
      ).toHaveAttribute('src', 'blob:previzualizare');
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit.mock.calls[0][1]).toBe(imagine);
    });

    it('trimite fara imagine cand nu se alege niciuna', async () => {
      const { onSubmit, user } = renderForm();

      await completeaza(user);
      await user.click(screen.getByRole('button', { name: 'Salvează' }));

      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit.mock.calls[0][1]).toBeNull();
    });

    it('respinge un fisier care nu e JPG, PNG sau WebP', async () => {
      const { onSubmit, user } = renderForm();
      const pdf = new File(['pdf'], 'regulament.pdf', {
        type: 'application/pdf',
      });

      await completeaza(user);
      await user.upload(screen.getByLabelText('Adaugă imagine'), pdf);
      await user.click(screen.getByRole('button', { name: 'Salvează' }));

      expect(
        screen.getByText('Imaginea trebuie să fie JPG, PNG sau WebP.'),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('Adaugă imagine')).toHaveAttribute(
        'aria-invalid',
        'true',
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('respinge o imagine mai mare de 5 MB', async () => {
      const { onSubmit, user } = renderForm();
      const mare = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'mare.jpg', {
        type: 'image/jpeg',
      });

      await completeaza(user);
      await user.upload(screen.getByLabelText('Adaugă imagine'), mare);
      await user.click(screen.getByRole('button', { name: 'Salvează' }));

      expect(
        screen.getByText('Imaginea poate avea cel mult 5 MB.'),
      ).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('arata imaginea existenta la editare', () => {
      renderForm({
        id_facilitate: 3,
        denumire: 'Sala fitness',
        tip: 'Fitness',
        capacitate_maxima: 20,
        locatie: 'Camin 3',
        imagine: '/api/v1/uploads/facilitati/sala.jpg',
      });

      expect(
        screen.getByRole('img', { name: 'Imaginea actuală' }),
      ).toHaveAttribute(
        'src',
        'http://localhost:3000/api/v1/uploads/facilitati/sala.jpg',
      );
    });
  });
});
