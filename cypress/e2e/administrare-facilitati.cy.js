// TA-02 (Testiny): administrarea facilitatilor, de la formularul
// administratorului pana la pagina publica, si refuzul paginii pentru student.

describe('TA-02 Administrarea facilitatilor', () => {
  it('administratorul adauga o facilitate, o vede in lista publica si o sterge', () => {
    // Denumire unica, ca testul sa se poata rula de mai multe ori.
    const denumire = `Teren test E2E ${Date.now()}`;

    cy.autentificaAdministrator();
    cy.visit('/admin/facilitati');
    cy.findByRole('heading', { name: 'Administrarea facilităților' });

    cy.findByRole('button', { name: 'Adaugă facilitate' }).click();
    cy.findByRole('form', { name: 'Adaugă facilitate' }).within(() => {
      cy.findByLabelText('Denumire').type(denumire);
      cy.findByLabelText('Tip').type('Tenis');
      cy.findByLabelText('Capacitate maximă').type('4');
      cy.findByLabelText('Locație').type('Complex sportiv USV');
      cy.findByRole('button', { name: 'Salvează' }).click();
    });
    cy.findByText(`Facilitatea „${denumire}" a fost salvată.`);

    cy.visit('/facilitati');
    cy.findByRole('link', { name: denumire }).click();
    cy.findByRole('heading', { name: denumire });

    cy.visit('/admin/facilitati');
    cy.findByRole('button', { name: `Șterge ${denumire}` }).click();
    cy.findByRole('alertdialog', { name: 'Ștergi facilitatea?' }).within(() => {
      cy.findByRole('button', { name: 'Șterge' }).click();
    });
    cy.findByText(`Facilitatea „${denumire}" a fost ștearsă.`);

    cy.visit('/facilitati');
    cy.findByRole('heading', { name: 'Facilități' });
    cy.findAllByRole('listitem').should('have.length.greaterThan', 0);
    cy.findByRole('link', { name: denumire }).should('not.exist');
  });

  it('studentul nu are acces la pagina de administrare', () => {
    cy.autentificaStudent();
    cy.visit('/admin/facilitati');

    cy.findByRole('heading', { name: 'Nu ai acces la această pagină' });
    cy.findByRole('button', { name: 'Adaugă facilitate' }).should('not.exist');
  });
});
