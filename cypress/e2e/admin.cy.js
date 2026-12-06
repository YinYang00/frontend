// Paginile administratorului (contul de demo al administratorului):
// administrarea facilitatilor si pagina de administrare a unei facilitati
// (generare sloturi, mentenanta, reguli de acces). Testele lucreaza pe o
// facilitate noua, creata si stearsa de ele, ca datele de demo sa ramana
// neatinse.

import { API, getSufixUnic, getZiRomania } from '../support/date.js';

describe('Administrarea facilitatilor', () => {
  const denumire = `Teren Cypress ${getSufixUnic()}`;
  const maine = getZiRomania(1);

  /**
   * Cardul facilitatii de test din lista de administrare.
   */
  const cardFacilitate = () => cy.contains('a', denumire).closest('li');

  // Daca un test a cazut inainte de stergere, facilitatea de test se sterge
  // direct din backend.
  after(() => {
    cy.request(`${API}/facilitati`).then(({ body: facilitati }) => {
      const ramasa = facilitati.find(
        (facilitate) => facilitate.denumire === denumire,
      );
      if (!ramasa) {
        return;
      }
      cy.getToken('admin').then((token) =>
        cy.request({
          method: 'DELETE',
          url: `${API}/facilitati/${ramasa.id_facilitate}`,
          headers: { Authorization: `Bearer ${token}` },
          failOnStatusCode: false,
        }),
      );
    });
  });

  // Mocha ruleaza testele unui `describe` inaintea grupurilor din el, deci
  // fiecare pas sta in grupul lui, in ordinea in care trebuie sa ruleze.
  describe('Lista de administrare (/admin/facilitati)', () => {
    it('administratorul vede meniul Administrare si pagina de administrare', () => {
      cy.visitAutentificat('/facilitati', 'admin');
      cy.get('nav[aria-label="Meniu principal"]')
        .contains('a', 'Administrare')
        .click();
      cy.location('pathname').should('eq', '/admin/facilitati');
      cy.contains('h1', 'Administrarea facilităților').should('be.visible');
      cy.contains('button', 'Editează').should('exist');
      cy.contains('button', 'Șterge').should('exist');
    });

    it('formularul de adaugare arata erorile pentru campurile goale', () => {
      cy.visitAutentificat('/admin/facilitati', 'admin');
      cy.contains('button', 'Adaugă facilitate').click();
      cy.get('form[aria-label="Adaugă facilitate"]').within(() => {
        cy.contains('button', 'Salvează').click();
        cy.contains('Denumirea este obligatorie.').should('be.visible');
        cy.contains('Tipul este obligatoriu.').should('be.visible');
        cy.contains('Capacitatea trebuie să fie').should('be.visible');
        cy.contains('Locația este obligatorie.').should('be.visible');
        cy.contains('button', 'Renunță').click();
      });
      cy.get('form[aria-label="Adaugă facilitate"]').should('not.exist');
    });

    it('adauga o facilitate noua', () => {
      cy.visitAutentificat('/admin/facilitati', 'admin');
      cy.contains('button', 'Adaugă facilitate').click();
      cy.get('form[aria-label="Adaugă facilitate"]').within(() => {
        cy.get('#denumire').type(denumire);
        cy.get('#tip').type('Tenis');
        cy.get('#capacitate_maxima').type('2');
        cy.get('#locatie').type('Baza sportiva USV');
        cy.contains('button', 'Salvează').click();
      });
      cy.contains('a fost salvată.').should('be.visible');
      cardFacilitate().should('contain', '2 persoane');
    });

    it('noua facilitate apare si in lista publica', () => {
      cy.visit('/facilitati');
      cy.contains('a', denumire).should('be.visible');
    });

    it('editeaza facilitatea', () => {
      cy.visitAutentificat('/admin/facilitati', 'admin');
      cy.get(`button[aria-label="Editează ${denumire}"]`).click();
      cy.get('form[aria-label="Editează facilitatea"]').within(() => {
        cy.get('#locatie').clear().type('Complex sportiv USV');
        cy.get('#capacitate_maxima').clear().type('4');
        cy.contains('button', 'Salvează').click();
      });
      cy.contains('a fost salvată.').should('be.visible');
      cardFacilitate()
        .should('contain', 'Complex sportiv USV')
        .and('contain', '4 persoane');
    });
  });

  describe('Pagina de administrare a facilitatii (/admin/facilitati/:id)', () => {
    beforeEach(() => {
      cy.visitAutentificat('/admin/facilitati', 'admin');
      cy.contains('a', denumire).click();
      cy.location('pathname').should('match', /^\/admin\/facilitati\/\d+$/);
      cy.contains('h1', denumire).should('be.visible');
    });

    it('are sectiunile Generare sloturi, Mentenanță si Reguli de acces', () => {
      cy.contains('h2', 'Generare sloturi').should('be.visible');
      cy.contains('h2', 'Mentenanță').should('be.visible');
      cy.contains('h2', 'Reguli de acces').should('be.visible');
      cy.contains('Nu există sloturi în această zi.').should('be.visible');
    });

    it('nu genereaza sloturi cand ora de sfarsit e inaintea celei de inceput', () => {
      cy.get('#ora_inceput').clear().type('18:00');
      cy.get('#ora_sfarsit').clear().type('10:00');
      cy.contains('button', 'Generează sloturi').click();
      cy.contains('Ora de sfârșit trebuie să fie după ora de început.').should(
        'be.visible',
      );
    });

    it('genereaza sloturile de maine', () => {
      cy.get('#data').clear().type(maine);
      cy.get('#ora_inceput').clear().type('10:00');
      cy.get('#ora_sfarsit').clear().type('13:00');
      cy.get('#durata_minute').clear().type('60');
      cy.contains('button', 'Generează sloturi').click();
      cy.contains('3 sloturi create').should('be.visible');

      // Sloturile apar si in calendarul de mentenanta, in ziua de maine.
      cy.get('[aria-label="Alege ziua"] button').eq(1).click();
      cy.get('ul[aria-label="Sloturile zilei"] li').should('have.length', 3);
    });

    it('blocheaza un slot pentru mentenanta, apoi il deblocheaza', () => {
      cy.get('[aria-label="Alege ziua"] button').eq(1).click();
      cy.get('button[aria-label^="Blochează"]').first().click();
      cy.get('[role="alertdialog"]').within(() => {
        cy.contains('Blochezi slotul?').should('be.visible');
        cy.contains('button', 'Blochează').click();
      });
      cy.get('ul[aria-label="Sloturile zilei"]')
        .contains('Mentenanță')
        .should('be.visible');

      cy.get('button[aria-label^="Deblochează"]').first().click();
      cy.get('button[aria-label^="Deblochează"]').should('not.exist');
      cy.get('ul[aria-label="Sloturile zilei"]')
        .contains('Mentenanță')
        .should('not.exist');
    });

    it('nu salveaza o regula de acces cu prioritatea in afara limitelor', () => {
      cy.get('#Student-ore_maxim_saptamana').clear().type('10');
      cy.get('#Student-zile_avans_maxim').clear().type('7');
      cy.get('#Student-prioritate').clear().type('9');
      cy.contains('button', 'Salvează regulile').click();
      cy.contains(
        'Prioritatea trebuie să fie un număr întreg între 1 și 5.',
      ).should('be.visible');
    });

    it('salveaza regulile de acces pentru studenti', () => {
      cy.get('#Student-ore_maxim_saptamana').clear().type('10');
      cy.get('#Student-zile_avans_maxim').clear().type('7');
      cy.get('#Student-prioritate').clear().type('2');
      cy.contains('button', 'Salvează regulile').click();
      cy.contains('Regulile au fost salvate.').should('be.visible');

      // Dupa reincarcare, regulile sunt cele salvate pe server.
      cy.reload();
      cy.get('#Student-ore_maxim_saptamana').should('have.value', '10');
      cy.get('#Student-prioritate').should('have.value', '2');
    });
  });

  describe('Stergerea facilitatii', () => {
    it('sterge facilitatea, dupa confirmare', () => {
      cy.visitAutentificat('/admin/facilitati', 'admin');
      cy.get(`button[aria-label="Șterge ${denumire}"]`).click();
      cy.get('[role="alertdialog"]').within(() => {
        cy.contains('Ștergi facilitatea?').should('be.visible');
        cy.contains('button', 'Șterge').click();
      });
      cy.contains('a fost ștearsă.').should('be.visible');
      cy.contains('a', denumire).should('not.exist');
    });
  });
});
