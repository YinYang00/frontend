import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';
import {
  useSetariPenalizari,
  useUpdateSetariPenalizari,
} from '../../hooks/useSetariPenalizari.js';
import { zodResolver } from '../../utils/zodResolver.js';

/**
 * Schema unui camp intreg obligatoriu intre `minim` si `maxim`; acelasi mesaj
 * pentru orice valoare gresita. Se accepta doar cifre: `Number` ar citi si
 * `1e1`.
 * @param {string} subiect Inceputul mesajului.
 * @param {number} minim
 * @param {number} maxim
 * @returns {z.ZodType}
 */
function schemaIntreg(subiect, minim, maxim) {
  const mesaj = `${subiect} trebuie să fie un număr întreg între ${minim} și ${maxim}.`;
  return z
    .string()
    .trim()
    .regex(/^\d+$/, mesaj)
    .transform(Number)
    .pipe(z.number().min(minim, mesaj).max(maxim, mesaj));
}

// Aceleasi limite ca validarea din backend (YT-95); 168 sunt orele unei
// saptamani. Cu termenul zero nicio anulare nu se numara: un slot inceput nu
// se mai poate anula.
const CAMPURI = [
  {
    camp: 'termen_anulare_ore',
    label: 'Termen de anulare gratuită (ore)',
    schema: schemaIntreg('Termenul', 0, 168),
  },
  {
    camp: 'prag_penalizari',
    label: 'Prag de penalizări',
    schema: schemaIntreg('Pragul', 1, 20),
  },
  {
    camp: 'durata_restrictie_zile',
    label: 'Durata restricției (zile)',
    schema: schemaIntreg('Durata', 1, 90),
  },
];

const schema = z.object(
  Object.fromEntries(
    CAMPURI.map(({ camp, schema: schemaCamp }) => [camp, schemaCamp]),
  ),
);

/**
 * Valorile formularului (texte) pentru setarile primite de la API.
 * @param {import('../../api/setariPenalizariApi.js').SetariPenalizari} setari
 * @returns {Record<string, string>}
 */
function getValori(setari) {
  return Object.fromEntries(
    CAMPURI.map(({ camp }) => [camp, String(setari[camp])]),
  );
}

/**
 * Formularul politicii de anulare, completat cu setarile in vigoare.
 * @param {object} props
 * @param {import('../../api/setariPenalizariApi.js').SetariPenalizari} props.setari
 *   Raspunsul GET /setari/penalizari.
 */
function PoliticaAnulareForm({ setari }) {
  const salvare = useUpdateSetariPenalizari();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: getValori(setari),
  });

  const handleSalvare = handleSubmit((valori) =>
    salvare.mutate(valori, {
      // Formularul arata exact ce e salvat pe server.
      onSuccess: (salvate) => reset(getValori(salvate)),
    }),
  );

  return (
    <form
      noValidate
      onSubmit={(event) => {
        salvare.reset();
        handleSalvare(event);
      }}
      className="flex flex-col gap-4"
    >
      {salvare.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(salvare.error)}
        </StatusMessage>
      )}
      {salvare.isSuccess && (
        <StatusMessage varianta="succes">
          Politica de anulare a fost salvată.
        </StatusMessage>
      )}
      <fieldset
        disabled={salvare.isPending}
        className="grid gap-4 sm:grid-cols-3"
      >
        {CAMPURI.map(({ camp, label }) => {
          const id = `politica-${camp}`;
          const eroare = errors[camp];
          return (
            <div key={camp} className="flex flex-col gap-1">
              <label htmlFor={id} className="text-sm font-medium text-ink">
                {label}
              </label>
              <input
                id={id}
                type="text"
                inputMode="numeric"
                className="camp"
                aria-invalid={eroare ? 'true' : 'false'}
                aria-describedby={eroare ? `${id}-eroare` : undefined}
                {...register(camp)}
              />
              {eroare && (
                <span id={`${id}-eroare`} className="text-xs text-red-700">
                  {eroare.message}
                </span>
              )}
            </div>
          );
        })}
      </fieldset>
      <div className="flex justify-end">
        <button
          type="submit"
          className="btn btn-primar"
          disabled={salvare.isPending}
        >
          {salvare.isPending ? 'Se salvează…' : 'Salvează politica'}
        </button>
      </div>
    </form>
  );
}

/**
 * Sectiunea cu politica de anulare si penalizari, pe pagina de administrare.
 * Formularul apare doar cu setarile citite, ca sa nu salveze valori goale.
 */
export default function PoliticaAnulare() {
  const {
    data: setari,
    isPending,
    isError,
    isSuccess,
    error,
    refetch,
  } = useSetariPenalizari();

  return (
    <section
      aria-labelledby="politica-anulare"
      className="flex flex-col gap-4 card p-5"
    >
      <h2 id="politica-anulare" className="text-lg font-semibold text-ink">
        Politica de anulare
      </h2>
      <p className="text-sm text-muted">
        O anulare făcută după termenul gratuit sau o rezervare neonorată se
        numără la penalizări. La prag, utilizatorul nu mai poate rezerva pe
        durata restricției.
      </p>
      {isPending && (
        <StatusMessage varianta="info">Se încarcă politica…</StatusMessage>
      )}
      {isError && (
        <div className="flex flex-col items-start gap-3">
          <StatusMessage varianta="eroare">
            {getErrorMessage(error)}
          </StatusMessage>
          <button
            type="button"
            className="btn btn-secundar"
            onClick={() => refetch()}
          >
            Încearcă din nou
          </button>
        </div>
      )}
      {isSuccess && <PoliticaAnulareForm setari={setari} />}
    </section>
  );
}
