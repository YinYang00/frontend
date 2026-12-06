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

// Tokenul unui cont de demo ('administrator' sau 'student'), cerut direct de
// la backend: `cy.getToken('student').then((token) => ...)`.
Cypress.Commands.add('getToken', (cont) => {
  const { email, parola } = CONTURI[cont];
  return cy.env([email, parola]).then((env) =>
    cy
      .request('POST', `${API_URL}/auth/login`, {
        email: env[email],
        parola: env[parola],
      })
      .its('body.token'),
  );
});

// Se asigura ca facilitatea de demo cu denumirea data are sloturi in ziua
// data: daca nu are, le genereaza ca administrator (08:00–22:00, cate o ora).
// Intoarce id-ul facilitatii:
// `cy.ensureSloturi('Bazin de inot', '2026-12-07').then((id) => ...)`.
Cypress.Commands.add('ensureSloturi', (denumire, zi) =>
  cy.request(`${API_URL}/facilitati`).then(({ body: facilitati }) => {
    const facilitate = facilitati.find((item) => item.denumire === denumire);
    if (!facilitate) {
      throw new Error(`Lipseste facilitatea de demo „${denumire}”.`);
    }
    const id = facilitate.id_facilitate;
    return cy
      .request(`${API_URL}/facilitati/${id}/sloturi?data=${zi}`)
      .then(({ body: sloturi }) => {
        if (sloturi.length > 0) {
          return id;
        }
        return cy.getToken('administrator').then((token) =>
          cy
            .request({
              method: 'POST',
              url: `${API_URL}/facilitati/${id}/sloturi`,
              headers: { Authorization: `Bearer ${token}` },
              body: {
                data: zi,
                ora_inceput: '08:00',
                ora_sfarsit: '22:00',
                durata_minute: 60,
              },
            })
            .then(() => id),
        );
      });
  }),
);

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
