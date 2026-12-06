// Se incarca inaintea fiecarui fisier de test: interogarile Testing Library
// (findByRole, findByLabelText...), aceleasi ca in testele Vitest, si
// comenzile de autentificare cu conturile de demo.
import '@testing-library/cypress/add-commands';

const API_URL = 'http://localhost:3000/api/v1';

// Cheile din `env` (cypress.config.js) pentru fiecare cont de demo.
const CONTURI = {
  administrator: { email: 'ADMIN_EMAIL', parola: 'ADMIN_PAROLA' },
  student: { email: 'STUDENT_EMAIL', parola: 'STUDENT_PAROLA' },
};

/**
 * Autentifica contul din formularul paginii /autentificare si asteapta
 * revenirea pe pagina principala.
 * @param {{email: string, parola: string}} chei Cheile contului din `env`.
 */
function login(chei) {
  cy.env([chei.email, chei.parola]).then((env) => {
    cy.visit('/autentificare');
    cy.findByLabelText('E-mail').type(env[chei.email]);
    cy.findByLabelText('Parolă').type(env[chei.parola], { log: false });
    cy.findByRole('button', { name: 'Autentifică-te' }).click();
    cy.location('pathname').should('eq', '/facilitati');
  });
}

Cypress.Commands.add('loginAdministrator', () => login(CONTURI.administrator));

Cypress.Commands.add('loginStudent', () => login(CONTURI.student));

// Sterge prin API facilitatile a caror denumire incepe cu prefixul dat, ca un
// test oprit la jumatate sa nu lase date in urma.
Cypress.Commands.add('deleteFacilitatiDeTest', (prefix) => {
  const { email, parola } = CONTURI.administrator;
  cy.env([email, parola]).then((env) => {
    cy.request('POST', `${API_URL}/auth/login`, {
      email: env[email],
      parola: env[parola],
    }).then(({ body: { token } }) => {
      cy.request(`${API_URL}/facilitati`).then(({ body: facilitati }) => {
        facilitati
          .filter(({ denumire }) => denumire.startsWith(prefix))
          .forEach(({ id_facilitate: id }) =>
            cy.request({
              method: 'DELETE',
              url: `${API_URL}/facilitati/${id}`,
              headers: { Authorization: `Bearer ${token}` },
            }),
          );
      });
    });
  });
});
