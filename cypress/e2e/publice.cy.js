// Paginile publice, vazute de un Guest: lista facilitatilor, pagina unei
// facilitati, inregistrarea si autentificarea. Cer backend-ul pornit, cu
// datele de demo (`npm run setup` in backend).

import { CONTURI, getSufixUnic, getZiRomania } from '../support/date.js';

const FACILITATE = 'Bazin de inot';

describe('Lista facilitatilor (/facilitati)', () => {
  beforeEach(() => {
    cy.visit('/facilitati');
  });

  it('arata facilitatile de demo citite din backend', () => {
    cy.contains('h1', 'Facilități').should('be.visible');
    [
      'Bazin de inot',
      'Sala fitness',
      'Teren fotbal',
      'Teren baschet',
      'Teren tenis',
    ].forEach((denumire) => {
      cy.contains('a', denumire).should('be.visible');
    });
  });

  it('un card arata locatia si capacitatea facilitatii', () => {
    cy.contains('a', FACILITATE)
      .closest('li')
      .within(() => {
        cy.contains('Complex sportiv USV').should('be.visible');
        cy.contains('6 persoane').should('be.visible');
      });
  });

  it('meniul unui Guest are doar Facilități și butonul Autentificare', () => {
    cy.get('nav[aria-label="Meniu principal"]').within(() => {
      cy.contains('a', 'Facilități').should('be.visible');
      cy.contains('a', 'Autentificare').should('be.visible');
      cy.contains('Rezervările mele').should('not.exist');
      cy.contains('Administrare').should('not.exist');
    });
  });

  it('denumirea unei facilitati deschide pagina ei', () => {
    cy.contains('a', FACILITATE).click();
    cy.location('pathname').should('match', /^\/facilitati\/\d+$/);
    cy.contains('h1', FACILITATE).should('be.visible');
  });
});

describe('Pagina unei facilitati (/facilitati/:id)', () => {
  const maine = getZiRomania(1);
  let idFacilitate;

  before(() => {
    cy.asiguraSloturi(FACILITATE, maine).then((id) => {
      idFacilitate = id;
    });
  });

  it('arata detaliile si banda cu 14 zile', () => {
    cy.visit(`/facilitati/${idFacilitate}`);
    cy.contains('h1', FACILITATE).should('be.visible');
    cy.contains('Inot · Complex sportiv USV').should('be.visible');
    cy.get('[aria-label="Alege ziua"] button').should('have.length', 14);
    cy.get('[aria-label="Alege ziua"] button')
      .first()
      .should('have.attr', 'aria-pressed', 'true');
  });

  it('alegerea zilei de maine arata sloturile ei', () => {
    cy.visit(`/facilitati/${idFacilitate}`);
    cy.get('[aria-label="Alege ziua"] button').eq(1).click();
    cy.location('search').should('eq', `?zi=${maine}`);
    cy.get('ul[aria-label="Sloturile zilei"] li').should(
      'have.length.greaterThan',
      0,
    );
    cy.get('ul[aria-label="Sloturile zilei"]')
      .contains(/Liber|Ocupat|Mentenanță/)
      .should('be.visible');
  });

  it('un Guest care apasa Rezervă ajunge la autentificare, apoi revine', () => {
    cy.visit(`/facilitati/${idFacilitate}?zi=${maine}`);
    cy.contains('button', 'Rezervă').first().click();
    cy.location('pathname').should('eq', '/autentificare');

    cy.get('#email').type(CONTURI.student.email);
    cy.get('#parola').type(CONTURI.student.parola, { log: false });
    cy.contains('button', 'Autentifică-te').click();

    // Revine pe aceeasi facilitate, in aceeasi zi.
    cy.location('pathname').should('eq', `/facilitati/${idFacilitate}`);
    cy.location('search').should('eq', `?zi=${maine}`);
  });

  it('o facilitate inexistenta arata o eroare si linkul inapoi', () => {
    cy.visit('/facilitati/999999');
    cy.get('[role="alert"]').should('be.visible');
    cy.contains('a', 'Înapoi la facilități').click();
    cy.location('pathname').should('eq', '/facilitati');
  });
});

describe('Inregistrare (/inregistrare)', () => {
  beforeEach(() => {
    cy.visit('/inregistrare');
  });

  it('arata erorile cand formularul e trimis gol', () => {
    cy.contains('button', 'Creează cont').click();
    cy.contains('Numele este obligatoriu.').should('be.visible');
    cy.contains('Folosește adresa @student.usv.ro sau @usv.ro.').should(
      'be.visible',
    );
    cy.contains('Parola are minimum 8 caractere.').should('be.visible');
  });

  it('respinge o adresa care nu e de la USV', () => {
    cy.get('#nume').type('Ion Popescu');
    cy.get('#email').type('ion@gmail.com');
    cy.get('#parola').type('parola-de-test');
    cy.contains('button', 'Creează cont').click();
    cy.contains('Folosește adresa @student.usv.ro sau @usv.ro.').should(
      'be.visible',
    );
    cy.location('pathname').should('eq', '/inregistrare');
  });

  it('creeaza un cont nou si trimite la autentificare cu e-mailul completat', () => {
    const email = `cypress.${getSufixUnic()}@student.usv.ro`;
    cy.get('#nume').type('Student Cypress');
    cy.get('#email').type(email);
    cy.get('#parola').type('ParolaCypress2026', { log: false });
    cy.contains('button', 'Creează cont').click();

    cy.location('pathname').should('eq', '/autentificare');
    cy.get('#email').should('have.value', email);
  });

  it('nu permite doua conturi cu acelasi e-mail', () => {
    cy.get('#nume').type('Alt Student');
    cy.get('#email').type(CONTURI.student.email);
    cy.get('#parola').type('ParolaCypress2026', { log: false });
    cy.contains('button', 'Creează cont').click();

    cy.get('[role="alert"]').should('be.visible');
    cy.location('pathname').should('eq', '/inregistrare');
  });
});

describe('Autentificare (/autentificare)', () => {
  beforeEach(() => {
    cy.visit('/autentificare');
  });

  it('o parola gresita arata eroarea serverului', () => {
    cy.get('#email').type(CONTURI.student.email);
    cy.get('#parola').type('parola-gresita');
    cy.contains('button', 'Autentifică-te').click();

    cy.get('[role="alert"]').should('be.visible');
    cy.location('pathname').should('eq', '/autentificare');
  });

  it('studentul se autentifica, vede meniul lui si se deconecteaza', () => {
    cy.get('#email').type(CONTURI.student.email);
    cy.get('#parola').type(CONTURI.student.parola, { log: false });
    cy.contains('button', 'Autentifică-te').click();

    cy.location('pathname').should('eq', '/facilitati');
    cy.get('nav[aria-label="Meniu principal"]').within(() => {
      cy.contains('a', 'Rezervările mele').should('be.visible');
      cy.contains('Administrare').should('not.exist');
      cy.contains('Student').should('be.visible');
      cy.contains('button', 'Deconectare').click();
      cy.contains('a', 'Autentificare').should('be.visible');
    });
  });
});
