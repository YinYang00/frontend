// Paginile unui utilizator autentificat (contul de demo al studentului):
// rezervarea unui slot, „Rezervările mele”, detaliile si anularea rezervarii.
// Rezervarea facuta aici e anulata la final, ca testele sa poata rula oricand.

import { API, getZiRomania } from '../support/date.js';

const FACILITATE = 'Bazin de inot';

describe('Rezervarea unui slot si anularea ei', () => {
  const maine = getZiRomania(1);
  let idFacilitate;
  let idRezervare;

  before(() => {
    cy.asiguraSloturi(FACILITATE, maine).then((id) => {
      idFacilitate = id;
    });
  });

  // Daca un test a cazut la jumatate, rezervarea ramasa activa se anuleaza,
  // ca sa nu consume orele saptamanale ale studentului de demo.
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

  it('studentul rezerva un slot liber de maine', () => {
    cy.visitAutentificat(`/facilitati/${idFacilitate}?zi=${maine}`, 'student');
    cy.contains('h1', FACILITATE).should('be.visible');

    cy.contains('button', 'Rezervă').first().click();
    cy.get('[role="dialog"]').within(() => {
      cy.contains('h2', 'Rezervă slotul').should('be.visible');
      cy.contains(FACILITATE).should('be.visible');
      cy.contains('button', 'Rezervă locul').click();
      cy.contains('Rezervare confirmată').should('be.visible');
      cy.contains('a', 'Vezi detaliile rezervării').click();
    });

    cy.location('pathname')
      .should('match', /^\/rezervari\/\d+$/)
      .then((adresa) => {
        idRezervare = adresa.split('/').pop();
      });
  });

  it('detaliile rezervarii arata facilitatea, starea si codul', () => {
    cy.visitAutentificat(`/rezervari/${idRezervare}`, 'student');
    cy.contains('h1', FACILITATE).should('be.visible');
    cy.contains('dt', 'Ziua').should('be.visible');
    cy.contains('dt', 'Interval').should('be.visible');
    cy.contains('dt', 'Stare').next().should('have.text', 'Confirmată');
    cy.contains('dt', 'Codul rezervării')
      .next()
      .invoke('text')
      .should('not.be.empty');
  });

  it('rezervarea apare la „Viitoare” in Rezervările mele', () => {
    cy.visitAutentificat('/rezervari', 'student');
    cy.contains('h1', 'Rezervările mele').should('be.visible');
    cy.contains('h2', 'Viitoare')
      .parent()
      .find(`a[href="/rezervari/${idRezervare}"]`)
      .should('contain', FACILITATE);
  });

  it('„Renunță” in dialogul de anulare nu anuleaza rezervarea', () => {
    cy.visitAutentificat(`/rezervari/${idRezervare}`, 'student');
    cy.contains('button', 'Anulează').click();
    cy.get('[role="alertdialog"]').within(() => {
      cy.contains('Anulezi rezervarea?').should('be.visible');
      cy.contains('button', 'Renunță').click();
    });
    cy.get('[role="alertdialog"]').should('not.exist');
    cy.contains('dt', 'Stare').next().should('have.text', 'Confirmată');
  });

  it('studentul anuleaza rezervarea', () => {
    cy.visitAutentificat(`/rezervari/${idRezervare}`, 'student');
    cy.contains('button', 'Anulează').click();
    cy.get('[role="alertdialog"]').within(() => {
      cy.contains('button', 'Anulează').click();
    });
    cy.contains('dt', 'Stare').next().should('have.text', 'Anulată');
    cy.contains('button', 'Anulează').should('not.exist');
  });

  it('rezervarea anulata trece la „Istoric”', () => {
    cy.visitAutentificat('/rezervari', 'student');
    cy.contains('h2', 'Istoric')
      .parent()
      .find(`a[href="/rezervari/${idRezervare}"]`)
      .closest('li')
      .should('contain', 'Anulată');
  });
});

describe('Pagini interzise sau inexistente pentru student', () => {
  it('o rezervare inexistenta arata „Rezervarea nu există.”', () => {
    cy.visitAutentificat('/rezervari/999999', 'student');
    cy.contains('Rezervarea nu există.').should('be.visible');
    cy.contains('a', 'Înapoi la rezervări').click();
    cy.location('pathname').should('eq', '/rezervari');
  });

  it('un id care nu e numar arata tot „Rezervarea nu există.”', () => {
    cy.visitAutentificat('/rezervari/abc', 'student');
    cy.contains('Rezervarea nu există.').should('be.visible');
  });

  it('studentul nu are acces la administrare', () => {
    cy.visitAutentificat('/admin/facilitati', 'student');
    cy.contains('h1', 'Nu ai acces la această pagină').should('be.visible');
    cy.contains('a', 'Înapoi la facilități').click();
    cy.location('pathname').should('eq', '/facilitati');
  });
});
