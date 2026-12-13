import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';

import { getErrorMessage } from '../../api/httpClient.js';
import StatusMessage from '../../components/StatusMessage.jsx';
import { useAutentificare } from '../../hooks/useAuth.js';
import { isPaginaPermisa } from '../../utils/accesPagina.js';
import { zodResolver } from '../../utils/zodResolver.js';

// Doar formatul adresei: daca e-mailul nu are cont, raspunsul serverului e
// acelasi ca la parola gresita.
const schema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'E-mailul este obligatoriu.')
    .regex(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      'Adresa de e-mail nu are un format valid.',
    ),
  parola: z.string().min(1, 'Parola este obligatorie.'),
});

const CAMPURI = [
  { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'email' },
  {
    name: 'parola',
    label: 'Parolă',
    type: 'password',
    autoComplete: 'current-password',
  },
];

/**
 * Mesajele despre confirmarea adresei: dupa inregistrare cere deschiderea
 * link-ului primit pe e-mail, iar dupa link anunta ca adresa e confirmata.
 * @param {object} props
 * @param {string} [props.email] Adresa contului tocmai creat.
 * @param {boolean} props.confirmat Utilizatorul vine de la link-ul de confirmare.
 */
function MesajeConfirmare({ email, confirmat }) {
  return (
    <>
      {confirmat && (
        <StatusMessage varianta="succes">
          Adresa de e-mail a fost confirmată. Acum te poți autentifica.
        </StatusMessage>
      )}
      {email && (
        <StatusMessage varianta="info">
          Contul a fost creat. Ți-am trimis pe {email} un link de confirmare:
          deschide-l, apoi autentifică-te.
        </StatusMessage>
      )}
    </>
  );
}

/**
 * Pagina de autentificare. Dupa succes intoarce utilizatorul pe pagina de la
 * care a fost trimis aici (`state.dela`), daca are acces la ea, altfel pe
 * pagina principala.
 * Dupa inregistrare (`state.email`) e-mailul vine completat si pagina cere
 * confirmarea adresei; link-ul de confirmare trimite aici cu `?confirmat=1`.
 */
export default function AutentificarePage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [parametri] = useSearchParams();
  const autentificare = useAutentificare();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: state?.email ?? '', parola: '' },
  });

  // Pagina de dinainte poate fi a altui utilizator, de exemplu o pagina de
  // admin pe care a expirat sesiunea administratorului: se revine pe ea doar
  // daca noul utilizator are acces.
  const onSubmit = (date) =>
    autentificare.mutate(date, {
      onSuccess: ({ utilizator }) => {
        const dela = state?.dela;
        const destinatie =
          dela && isPaginaPermisa(dela, utilizator.rol) ? dela : '/';
        navigate(destinatie, { replace: true });
      },
    });

  return (
    <section className="mx-auto flex max-w-md flex-col gap-6">
      <h1 className="text-2xl font-semibold text-ink">Autentificare</h1>
      <MesajeConfirmare
        email={state?.email}
        confirmat={parametri.get('confirmat') === '1'}
      />
      {autentificare.isError && (
        <StatusMessage varianta="eroare">
          {getErrorMessage(autentificare.error)}
        </StatusMessage>
      )}
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-4"
        aria-label="Autentificare"
      >
        {CAMPURI.map(({ name, label, type, autoComplete }) => (
          <div key={name} className="flex flex-col gap-1">
            <label htmlFor={name} className="text-sm font-medium text-ink">
              {label}
            </label>
            <input
              id={name}
              type={type}
              autoComplete={autoComplete}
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
        <button
          type="submit"
          className="btn btn-primar"
          disabled={autentificare.isPending}
        >
          {autentificare.isPending ? 'Se verifică…' : 'Autentifică-te'}
        </button>
      </form>
      <p className="text-sm text-muted">
        Nu ai cont?{' '}
        <Link to="/inregistrare" className="text-usv hover:underline">
          Creează cont
        </Link>
      </p>
    </section>
  );
}
