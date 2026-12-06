// Teste E2E care nu cer backend-ul pornit: navigarea de baza, validarea
// formularului de autentificare si redirectionarea unui Guest.

describe('Navigarea in aplicatie', () => {
  it('pagina principala duce la lista facilitatilor', () => {
    cy.visit('/');
    cy.location('pathname').should('eq', '/facilitati');
    cy.contains('h1', 'Facilități').should('be.visible');
  });

  it('un Guest care deschide rezervarile ajunge la autentificare', () => {
    cy.visit('/rezervari');
    cy.location('pathname').should('eq', '/autentificare');
    cy.contains('h1', 'Autentificare').should('be.visible');
  });
});

describe('Pagina de autentificare', () => {
  beforeEach(() => {
    cy.visit('/autentificare');
  });

  it('arata erorile cand formularul e trimis gol', () => {
    cy.contains('button', 'Autentifică-te').click();
    cy.contains('E-mailul este obligatoriu.').should('be.visible');
    cy.contains('Parola este obligatorie.').should('be.visible');
  });

  it('respinge un e-mail cu format invalid', () => {
    cy.get('#email').type('nu-e-email');
    cy.get('#parola').type('orice');
    cy.contains('button', 'Autentifică-te').click();
    cy.contains('Adresa de e-mail nu are un format valid.').should(
      'be.visible',
    );
  });

  it('linkul „Creează cont” duce la inregistrare', () => {
    cy.contains('a', 'Creează cont').click();
    cy.location('pathname').should('eq', '/inregistrare');
    cy.contains('h1', 'Creează cont').should('be.visible');
  });
});
