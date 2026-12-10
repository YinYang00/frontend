/**
 * Titlul perioadei afisate si butoanele spre perioada anterioara si
 * urmatoare; un buton fara actiune e dezactivat, ca navigarea sa nu iasa
 * din fereastra de rezervare.
 * @param {object} props
 * @param {string} props.titlu
 * @param {string} props.perioada `Săptămâna` sau `Luna`, pentru etichete.
 * @param {(() => void) | null} props.onAnterioara
 * @param {(() => void) | null} props.onUrmatoare
 */
export default function NavigarePerioada({
  titlu,
  perioada,
  onAnterioara,
  onUrmatoare,
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        className="btn btn-secundar"
        aria-label={`${perioada} anterioară`}
        disabled={!onAnterioara}
        onClick={onAnterioara ?? undefined}
      >
        ←
      </button>
      <p className="text-center text-sm font-semibold text-ink first-letter:uppercase">
        {titlu}
      </p>
      <button
        type="button"
        className="btn btn-secundar"
        aria-label={`${perioada} următoare`}
        disabled={!onUrmatoare}
        onClick={onUrmatoare ?? undefined}
      >
        →
      </button>
    </div>
  );
}
