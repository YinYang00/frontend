// Ce pagini poate deschide un utilizator, dupa rol. Toate paginile de sub
// /admin sunt in App.jsx sub <RutaProtejata rol="Administrator">; restul
// paginilor se deschid cu orice cont.

const PREFIX_ADMIN = '/admin';

/**
 * Daca un utilizator cu rolul dat are acces la pagina, de exemplu la cea pe
 * care revine dupa autentificare.
 * @param {string} cale Calea paginii, eventual cu parametri (`?zi=...`).
 * @param {'Utilizator' | 'Administrator'} rol
 * @returns {boolean}
 */
export function isPaginaPermisa(cale, rol) {
  // React Router potriveste rutele fara sa conteze literele mari, deci si
  // /Admin/... deschide o pagina de admin.
  const caleMica = cale.toLowerCase();
  const isPaginaAdmin =
    caleMica === PREFIX_ADMIN ||
    caleMica.startsWith(`${PREFIX_ADMIN}/`) ||
    caleMica.startsWith(`${PREFIX_ADMIN}?`);
  return !isPaginaAdmin || rol === 'Administrator';
}
