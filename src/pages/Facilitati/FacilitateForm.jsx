import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { getEroareImagine } from '../../utils/imagineFacilitate.js';
import { zodResolver } from '../../utils/zodResolver.js';

import CampImagine from './CampImagine.jsx';

// Aceleasi limite ca tabela facilitate si validarea din backend.
const schema = z.object({
  denumire: z
    .string()
    .trim()
    .min(1, 'Denumirea este obligatorie.')
    .max(100, 'Denumirea are maximum 100 de caractere.'),
  tip: z
    .string()
    .trim()
    .min(1, 'Tipul este obligatoriu.')
    .max(50, 'Tipul are maximum 50 de caractere.'),
  capacitate_maxima: z.coerce
    .number({ error: 'Capacitatea trebuie să fie un număr.' })
    .int('Capacitatea trebuie să fie un număr întreg.')
    .min(1, 'Capacitatea trebuie să fie cel puțin 1.'),
  locatie: z
    .string()
    .trim()
    .min(1, 'Locația este obligatorie.')
    .max(150, 'Locația are maximum 150 de caractere.'),
});

const CAMPURI = [
  { name: 'denumire', label: 'Denumire', placeholder: 'Teren tenis' },
  { name: 'tip', label: 'Tip', placeholder: 'Tenis' },
  { name: 'capacitate_maxima', label: 'Capacitate maximă', type: 'number' },
  { name: 'locatie', label: 'Locație', placeholder: 'Complex sportiv' },
];

const VALORI_GOALE = {
  denumire: '',
  tip: '',
  capacitate_maxima: '',
  locatie: '',
};

/**
 * Formularul de adaugare si editare a unei facilitati.
 * @param {object} props
 * @param {object} [props.facilitate] Facilitatea editata; lipseste la adaugare.
 * @param {boolean} props.isSaving True cat timp cererea este in curs.
 * @param {(date: object, imagine: File | null) => void} props.onSubmit
 *   Primeste datele validate si imaginea aleasa (null daca nu s-a ales).
 * @param {() => void} props.onCancel
 */
export default function FacilitateForm({
  facilitate,
  isSaving,
  onSubmit,
  onCancel,
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: facilitate ?? VALORI_GOALE,
  });
  const [imagine, setImagine] = useState({ fisier: null, eroare: null });

  const handleImagineChange = (fisier) =>
    setImagine(
      fisier
        ? { fisier, eroare: getEroareImagine(fisier) }
        : { fisier: null, eroare: null },
    );

  // Un fisier respins blocheaza salvarea pana la alegerea altuia.
  const handleValidSubmit = (date) => {
    if (!imagine.eroare) {
      onSubmit(date, imagine.fisier);
    }
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleValidSubmit)}
      className="grid gap-4 sm:grid-cols-2"
      aria-label={facilitate ? 'Editează facilitatea' : 'Adaugă facilitate'}
    >
      {CAMPURI.map(({ name, label, type = 'text', placeholder }) => (
        <div key={name} className="flex flex-col gap-1">
          <label htmlFor={name} className="text-sm font-medium text-ink">
            {label}
          </label>
          <input
            id={name}
            type={type}
            min={type === 'number' ? 1 : undefined}
            placeholder={placeholder}
            className="camp"
            aria-invalid={errors[name] ? 'true' : 'false'}
            aria-describedby={errors[name] ? `${name}-eroare` : undefined}
            {...register(name)}
          />
          {errors[name] && (
            <span id={`${name}-eroare`} className="text-sm text-red-700">
              {errors[name].message}
            </span>
          )}
        </div>
      ))}
      <CampImagine
        fisier={imagine.eroare ? null : imagine.fisier}
        eroare={imagine.eroare}
        imagineActuala={facilitate?.imagine}
        onAlege={handleImagineChange}
      />
      <div className="flex justify-end gap-3 sm:col-span-2">
        <button type="button" className="btn btn-secundar" onClick={onCancel}>
          Renunță
        </button>
        <button type="submit" className="btn btn-primar" disabled={isSaving}>
          {isSaving ? 'Se salvează…' : 'Salvează'}
        </button>
      </div>
    </form>
  );
}
