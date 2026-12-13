// Formatarea cifrelor din statistici, in romana.

const FORMATTER_PROCENT = new Intl.NumberFormat('ro-RO', {
  style: 'percent',
  maximumFractionDigits: 1,
});
const FORMATTER_ORE = new Intl.NumberFormat('ro-RO', {
  maximumFractionDigits: 2,
});

/**
 * O rata intre 0 si 1, ca procent.
 * @param {number} rata
 * @returns {string} De exemplu `50 %`.
 */
export function formatProcent(rata) {
  return FORMATTER_PROCENT.format(rata);
}

/**
 * Un numar de ore.
 * @param {number} ore
 * @returns {string} De exemplu `3,5 h`.
 */
export function formatOre(ore) {
  return `${FORMATTER_ORE.format(ore)} h`;
}
