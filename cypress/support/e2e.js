// Se incarca inaintea fiecarui fisier de test: interogarile Testing Library
// (findByRole, findByLabelText...), aceleasi ca in testele Vitest.
import '@testing-library/cypress/add-commands';

/**
 * Autentifica utilizatorul din formularul paginii /autentificare si asteapta
 * revenirea pe pagina principala. Datele contului vin din `env` (Cypress 16:
 * `cy.env`), cu cheile `<prefix>_EMAIL` si `<prefix>_PAROLA`.
 * @param {'ADMIN' | 'STUDENT'} prefix
 */
function autentifica(prefix) {
  const cheieEmail = `${prefix}_EMAIL`;
  const cheieParola = `${prefix}_PAROLA`;
  cy.env([cheieEmail, cheieParola]).then((cont) => {
    cy.visit('/autentificare');
    cy.findByLabelText('E-mail').type(cont[cheieEmail]);
    cy.findByLabelText('Parolă').type(cont[cheieParola], { log: false });
    cy.findByRole('button', { name: 'Autentifică-te' }).click();
    cy.location('pathname').should('eq', '/facilitati');
  });
}

Cypress.Commands.add('autentificaAdministrator', () => autentifica('ADMIN'));

Cypress.Commands.add('autentificaStudent', () => autentifica('STUDENT'));
