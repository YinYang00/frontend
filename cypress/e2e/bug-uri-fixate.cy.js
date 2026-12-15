// Testul automat TA-04 (Testiny, folderul „5. Test automat (E2E)”, YT-126):
// versiunea 1.0, cu bug-urile raportate la testarea MVP fixate.
// - YT-125: dupa inregistrare, pagina de autentificare cere confirmarea
//   adresei, iar link-ul de confirmare anunta ca adresa e confirmata.
// - YT-120: in calendar, un slot deja inceput apare „Început”, fara butonul
//   „Rezervă”, chiar daca API-ul il intoarce inca „Liber”.

import { API, formatOra, getZiRomania } from '../support/date.js';

const FACILITATE = 'Teren fotbal';

/**
 * Intervalul afisat pentru un slot, ca in aplicatie.
 * @param {{ora_inceput: string, ora_sfarsit: string}} slot
 * @returns {string}
 */
function formatInterval(slot) {
  return `${formatOra(slot.ora_inceput)} – ${formatOra(slot.ora_sfarsit)}`;
}

/**
 * Randul unui slot din lista zilei, dupa interval.
 * @param {string} interval
 * @returns {Cypress.Chainable}
 */
function getRandSlot(interval) {
  return cy
    .findByRole('list', { name: 'Sloturile zilei' })
    .findByText(interval)
    .closest('li');
}

describe('TA-04: bug-urile fixate in versiunea 1.0', () => {
  it('YT-125: dupa inregistrare se cere confirmarea e-mailului', () => {
    // E-mail unic, ca testul sa poata rula de mai multe ori la rand.
    const email = `ta04.${Date.now()}@student.usv.ro`;

    cy.visit('/inregistrare');
    cy.findByLabelText('Nume').type('Test TA-04');
    cy.findByLabelText('E-mail').type(email);
    cy.findByLabelText('Parolă').type('ParolaTest2026', { log: false });
    cy.findByRole('button', { name: 'Creează cont' }).click();

    cy.location('pathname').should('eq', '/autentificare');
    cy.findByLabelText('E-mail').should('have.value', email);
    cy.findByText(
      `Contul a fost creat. Ți-am trimis pe ${email} un link de confirmare: deschide-l, apoi autentifică-te.`,
    ).should('be.visible');

    // Link-ul de confirmare din e-mail trimite aici, cu `?confirmat=1`.
    cy.visit('/autentificare?confirmat=1');
    cy.findByText(
      'Adresa de e-mail a fost confirmată. Acum te poți autentifica.',
    ).should('be.visible');
  });

  it('YT-120: sloturile incepute azi nu se mai pot rezerva', () => {
    const azi = getZiRomania(0);

    cy.ensureSloturi(FACILITATE, azi).then((idFacilitate) => {
      cy.request(`${API}/facilitati/${idFacilitate}/sloturi?data=${azi}`).then(
        ({ body: sloturi }) => {
          const acum = Date.now();
          const incepute = sloturi.filter(
            (slot) => Date.parse(slot.ora_inceput) <= acum,
          );
          const viitorLiber = sloturi.find(
            (slot) =>
              slot.stare === 'Liber' &&
              Date.parse(slot.ora_inceput) > acum + 5 * 60 * 1000,
          );
          // Sloturile sunt intre 08:00 si 22:00: testul are nevoie de cel
          // putin un slot inceput, deci ruleaza dupa ora 08:00.
          if (incepute.length === 0) {
            throw new Error(`Niciun slot inceput azi la ${FACILITATE}.`);
          }

          cy.loginStudent();
          cy.findByRole('link', { name: new RegExp(FACILITATE) }).click();
          cy.findByRole('heading', { level: 1, name: FACILITATE }).should(
            'be.visible',
          );
          cy.location('search').should('be.oneOf', ['', `?zi=${azi}`]);

          incepute.forEach((slot) => {
            const interval = formatInterval(slot);
            getRandSlot(interval).within(() => {
              cy.findByText('Început').should('be.visible');
              cy.findByRole('button', { name: /Rezervă|Înscrie/ }).should(
                'not.exist',
              );
            });
          });

          if (viitorLiber) {
            const interval = formatInterval(viitorLiber);
            getRandSlot(interval).within(() => {
              cy.findByText('Liber').should('be.visible');
              cy.findByRole('button', { name: `Rezervă ${interval}` }).should(
                'be.visible',
              );
            });
          }
        },
      );
    });
  });
});
