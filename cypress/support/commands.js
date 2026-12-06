// Comenzile comune testelor E2E.

import { API, CONTURI } from './date.js';

/**
 * Tokenul unui cont de demo, cerut direct de la backend.
 * `cy.getToken('admin').then((token) => ...)`
 */
Cypress.Commands.add('getToken', (cont) =>
  cy.request('POST', `${API}/auth/login`, CONTURI[cont]).its('body.token'),
);

/**
 * Se asigura ca facilitatea de demo cu denumirea data are sloturi in ziua
 * data: daca nu are, le genereaza ca administrator (08:00–22:00, cate o ora).
 * Intoarce id-ul facilitatii.
 * `cy.asiguraSloturi('Bazin de inot', '2026-12-07').then((id) => ...)`
 */
Cypress.Commands.add('asiguraSloturi', (denumire, zi) =>
  cy.request(`${API}/facilitati`).then(({ body: facilitati }) => {
    const facilitate = facilitati.find((item) => item.denumire === denumire);
    expect(facilitate, `facilitatea de demo „${denumire}”`).to.exist;
    const id = facilitate.id_facilitate;
    return cy
      .request(`${API}/facilitati/${id}/sloturi?data=${zi}`)
      .then(({ body: sloturi }) => {
        if (sloturi.length > 0) {
          return id;
        }
        return cy.getToken('admin').then((token) =>
          cy
            .request({
              method: 'POST',
              url: `${API}/facilitati/${id}/sloturi`,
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

/**
 * Deschide o pagina deja autentificat cu un cont de demo: tokenul se pune in
 * localStorage inainte sa porneasca aplicatia, ca dupa un login real.
 * `cy.visitAutentificat('/rezervari', 'student')`
 */
Cypress.Commands.add('visitAutentificat', (adresa, cont) =>
  cy.getToken(cont).then((token) =>
    cy.visit(adresa, {
      onBeforeLoad(win) {
        win.localStorage.setItem('token', token);
      },
    }),
  ),
);
