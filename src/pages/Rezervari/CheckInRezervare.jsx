import { QRCodeSVG } from 'qrcode.react';
import { useId } from 'react';

import { formatOra } from '../../utils/oraRomania.js';

import { getFereastraCheckIn } from './fereastraCheckIn.js';

/**
 * Codul QR al unei rezervari confirmate, mare si pe fond alb, ca sa se
 * scaneze usor de pe ecranul telefonului, si butonul "Check-in", care
 * confirma prezenta cu acest cod. Butonul e activ doar in fereastra de
 * check-in, afisata sub el.
 * @param {object} props
 * @param {object} props.rezervare Rezervarea, cu `id_rezervare` si `cod_qr`.
 * @param {number} props.acum Momentul de acum, in milisecunde.
 * @param {import('@tanstack/react-query').UseMutationResult} props.checkIn
 *   Mutatia din useCheckInRezervare, tinuta de pagina, ca mesajele ei sa
 *   ramana dupa ce codul dispare.
 */
export default function CheckInRezervare({ rezervare, acum, checkIn }) {
  const idFereastra = useId();
  const { deschidere, inchidere } = getFereastraCheckIn(rezervare);
  const inFereastra = deschidere <= acum && acum <= inchidere;
  return (
    <section className="flex flex-col items-center gap-4">
      <div className="card bg-white p-4">
        <QRCodeSVG
          value={rezervare.cod_qr}
          size={240}
          marginSize={2}
          role="img"
          aria-label="Codul QR al rezervării"
          className="h-auto w-full max-w-60"
        />
      </div>
      <button
        type="button"
        className="btn btn-primar"
        aria-describedby={idFereastra}
        disabled={!inFereastra || checkIn.isPending}
        onClick={() => checkIn.mutate(rezervare)}
      >
        Check-in
      </button>
      <p id={idFereastra} className="text-sm text-muted">
        {acum > inchidere ? (
          <>
            Check-in-ul s-a putut face până la{' '}
            <span className="tabular-nums">{formatOra(inchidere)}</span>.
          </>
        ) : (
          <>
            Check-in-ul se poate face între{' '}
            <span className="tabular-nums">{formatOra(deschidere)}</span> și{' '}
            <span className="tabular-nums">{formatOra(inchidere)}</span>.
          </>
        )}
      </p>
    </section>
  );
}
