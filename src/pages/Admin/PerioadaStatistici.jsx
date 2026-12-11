import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { getZilePerioada } from '../../utils/oraRomania.js';
import { zodResolver } from '../../utils/zodResolver.js';

// Aceeasi limita ca validarea din backend (YT-97).
const MAX_ZILE_PERIOADA = 366;
const FORMAT_ZI = /^\d{4}-\d{2}-\d{2}$/;

const schemaZi = z.string().regex(FORMAT_ZI, 'Alege o dată.');

const schema = z
  .object({ de_la: schemaZi, pana_la: schemaZi })
  .superRefine(({ de_la: deLa, pana_la: panaLa }, context) => {
    if (panaLa < deLa) {
      context.addIssue({
        code: 'custom',
        path: ['pana_la'],
        message: 'Data de sfârșit nu poate fi înainte de data de început.',
      });
    } else if (getZilePerioada(deLa, panaLa) > MAX_ZILE_PERIOADA) {
      context.addIssue({
        code: 'custom',
        path: ['pana_la'],
        message: `Perioada poate avea cel mult ${MAX_ZILE_PERIOADA} de zile.`,
      });
    }
  });

const CAMPURI = [
  { camp: 'de_la', label: 'De la' },
  { camp: 'pana_la', label: 'Până la' },
];

/**
 * Alegerea perioadei statisticilor: doua zile, capete incluse.
 * @param {object} props
 * @param {import('../../api/statisticiApi.js').Perioada} props.perioada
 *   Perioada aratata acum.
 * @param {(perioada: import('../../api/statisticiApi.js').Perioada) => void}
 *   props.onSchimbare Primeste perioada valida aleasa.
 */
export default function PerioadaStatistici({ perioada, onSchimbare }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: perioada });
  const prefix = useId();

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSchimbare)}
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
    >
      {CAMPURI.map(({ camp, label }) => {
        const id = `${prefix}-${camp}`;
        const eroare = errors[camp];
        return (
          <div key={camp} className="flex flex-col gap-1">
            <label htmlFor={id} className="text-sm font-medium text-ink">
              {label}
            </label>
            <input
              id={id}
              type="date"
              className="camp"
              aria-invalid={eroare ? 'true' : 'false'}
              aria-describedby={eroare ? `${id}-eroare` : undefined}
              {...register(camp)}
            />
            {eroare && (
              <span
                id={`${id}-eroare`}
                role="alert"
                className="text-xs text-red-700"
              >
                {eroare.message}
              </span>
            )}
          </div>
        );
      })}
      <button type="submit" className="btn btn-primar sm:mt-6">
        Arată statisticile
      </button>
    </form>
  );
}
