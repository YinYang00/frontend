import { useMemo } from 'react';

import Icon from '../../components/Icon.jsx';
import {
  getAdresaImagine,
  MAX_IMAGINE_MB,
  TIPURI_IMAGINE,
} from '../../utils/imagineFacilitate.js';

/**
 * Previzualizarea fisierului ales sau, pana la alegere, imaginea actuala.
 * @param {object} props
 * @param {File | null} props.fisier
 * @param {string | null} [props.imagineActuala] Campul `imagine` din API.
 */
function Previzualizare({ fisier, imagineActuala }) {
  const adresaFisier = useMemo(
    () => (fisier ? URL.createObjectURL(fisier) : null),
    [fisier],
  );

  const adresa = adresaFisier ?? getAdresaImagine(imagineActuala);
  if (!adresa) {
    return (
      <div className="flex h-24 w-32 items-center justify-center rounded-md bg-placeholder text-muted">
        <Icon nume="imagine" className="size-6" />
      </div>
    );
  }
  return (
    <img
      src={adresa}
      alt={adresaFisier ? 'Previzualizarea imaginii' : 'Imaginea actuală'}
      // Adresa temporara se elibereaza dupa afisare; imaginea ramane pe ecran.
      // Fara efect de curatare, StrictMode nu o poate elibera inainte de afisare.
      onLoad={() => adresaFisier && URL.revokeObjectURL(adresaFisier)}
      className="h-24 w-32 rounded-md object-cover"
    />
  );
}

/**
 * Campul „Adauga imagine” din formularul facilitatii. O imagine noua o
 * inlocuieste, la salvare, pe cea existenta.
 * @param {object} props
 * @param {File | null} props.fisier Imaginea aleasa (valida).
 * @param {string | null} props.eroare
 * @param {string | null} [props.imagineActuala] Campul `imagine` din API.
 * @param {(fisier: File | null) => void} props.onAlege
 */
export default function CampImagine({
  fisier,
  eroare,
  imagineActuala,
  onAlege,
}) {
  return (
    <div className="flex flex-col gap-2 sm:col-span-2">
      <span className="text-sm font-medium text-ink">Imagine</span>
      <div className="flex flex-wrap items-center gap-4">
        <Previzualizare fisier={fisier} imagineActuala={imagineActuala} />
        <div className="flex flex-col items-start gap-1">
          {/* Inputul nativ e ascuns; eticheta lui este butonul vizibil, deci
              un clic sau Enter/Spatiu pe input deschid alegerea fisierului. */}
          <input
            id="imagine"
            type="file"
            accept={TIPURI_IMAGINE.join(',')}
            className="peer sr-only"
            aria-invalid={eroare ? 'true' : 'false'}
            aria-describedby={eroare ? 'imagine-eroare' : 'imagine-ajutor'}
            onChange={(event) => {
              onAlege(event.target.files?.[0] ?? null);
              // Golit, ca acelasi fisier sa poata fi ales din nou.
              event.target.value = '';
            }}
          />
          <label
            htmlFor="imagine"
            className="btn btn-secundar cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-usv peer-focus-visible:ring-offset-2"
          >
            <Icon nume="imagine" className="size-4" />
            Adaugă imagine
          </label>
          {fisier && <span className="text-xs text-ink">{fisier.name}</span>}
          {eroare ? (
            <span
              id="imagine-eroare"
              role="alert"
              className="text-sm text-red-700"
            >
              {eroare}
            </span>
          ) : (
            <span id="imagine-ajutor" className="text-xs text-muted">
              JPG, PNG sau WebP, maximum {MAX_IMAGINE_MB} MB.
              {imagineActuala &&
                ' O imagine nouă o înlocuiește pe cea actuală.'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
