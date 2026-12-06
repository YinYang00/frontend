// Testul automat TA-01 (Testiny, folderul „5. Test automat (E2E)”, YT-77):
// studentul se autentifica, alege o facilitate, rezerva un slot liber si vede
// rezervarea in „Rezervările mele”, cu starea Confirmată.
// Ziua: azi, daca mai are un slot liber care nu a inceput; altfel maine
// (seara, sloturile de azi au trecut deja).

import { API, CONTURI, getZiRomania } from '../support/date.js';

const FACILITATE = 'Bazin de inot';

/**
 * Prima zi (azi sau maine) in care facilitatea are un slot liber care nu a
 * inceput inca.
 * @param {number} idFacilitate
 * @returns {Cypress.Chainable<string>} Data `AAAA-LL-ZZ`.
 */
function getZiCuSlotLiber(idFacilitate) {
  const azi = getZiRomania(0);
  return cy
    .request(`${API}/facilitati/${idFacilitate}/sloturi?data=${azi}`)
    .then(({ body: sloturi }) => {
      const areLiber = sloturi.some(
        (slot) =>
          slot.stare === 'Liber' && Date.parse(slot.ora_inceput) > Date.now(),
      );
      return areLiber ? azi : getZiRomania(1);
    });
}

describe('TA-01: rezervarea unui slot de catre student', () => {
  let ziRezervare;
  let idRezervare;

  before(() => {
    cy.asiguraSloturi(FACILITATE, getZiRomania(1))
      .then((id) => getZiCuSlotLiber(id))
      .then((zi) => {
        ziRezervare = zi;
      });
  });

  // Rezervarea facuta de test se anuleaza, ca testul sa poata rula din nou
  // fara sa consume orele saptamanale ale studentului de demo.
  after(() => {
    if (!idRezervare) {
      return;
    }
    cy.getToken('student').then((token) =>
      cy.request({
        method: 'POST',
        url: `${API}/rezervari/${idRezervare}/anulare`,
        headers: { Authorization: `Bearer ${token}` },
        failOnStatusCode: false,
      }),
    );
  });

  it('studentul rezerva un slot liber si il vede in „Rezervările mele”', () => {
    // 1. Autentificarea, din formular.
    cy.visit('/autentificare');
    cy.get('#email').type(CONTURI.student.email);
    cy.get('#parola').type(CONTURI.student.parola, { log: false });
    cy.contains('button', 'Autentifică-te').click();
    cy.location('pathname').should('eq', '/facilitati');

    // 2. Alegerea facilitatii din lista.
    cy.contains('a', FACILITATE).click();
    cy.contains('h1', FACILITATE).should('be.visible');

    // 3. Alegerea zilei si rezervarea primului slot liber.
    cy.get('[aria-label="Alege ziua"] button')
      .eq(ziRezervare === getZiRomania(0) ? 0 : 1)
      .click();
    cy.location('search').should('eq', `?zi=${ziRezervare}`);
    cy.get('button[aria-label^="Rezervă"]').first().click();
    cy.get('[role="dialog"]').within(() => {
      cy.contains('button', 'Rezervă locul').click();
      cy.contains('Rezervare confirmată').should('be.visible');
      cy.contains('a', 'Vezi detaliile rezervării')
        .invoke('attr', 'href')
        .then((adresa) => {
          idRezervare = adresa.split('/').pop();
        });
      cy.contains('button', 'Închide').click();
    });

    // 4. Rezervarea apare in „Rezervările mele”, la Viitoare, Confirmată.
    cy.get('nav[aria-label="Meniu principal"]')
      .contains('a', 'Rezervările mele')
      .click();
    cy.contains('h1', 'Rezervările mele').should('be.visible');
    cy.then(() => {
      cy.contains('h2', 'Viitoare')
        .parent()
        .find(`a[href="/rezervari/${idRezervare}"]`)
        .closest('li')
        .should('contain', FACILITATE)
        .and('contain', 'Confirmată');
    });
  });
});
