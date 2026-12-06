// Testul automat TA-01 (Testiny, folderul „5. Test automat (E2E)”, YT-77):
// studentul se autentifica, alege o facilitate, rezerva un slot liber si vede
// rezervarea in „Rezervările mele”, cu starea Confirmată.
// Slotul: primul slot liber de azi care nu a inceput inca; daca azi nu mai
// exista unul (seara), primul slot liber de maine.

import { API, CONTURI, formatOra, getZiRomania } from '../support/date.js';

const FACILITATE = 'Bazin de inot';

// Un slot care incepe in mai putin de atat nu se alege: pana apasa testul
// butonul, ar putea incepe, iar backend-ul l-ar refuza (409).
const MARJA_MS = 5 * 60 * 1000;

/**
 * Primul slot liber al facilitatii, in ziua data, care nu incepe in
 * urmatoarele minute.
 * @param {number} idFacilitate
 * @param {string} zi Data `AAAA-LL-ZZ`.
 * @returns {Cypress.Chainable<object | null>}
 */
function getPrimulSlotLiber(idFacilitate, zi) {
  return cy
    .request(`${API}/facilitati/${idFacilitate}/sloturi?data=${zi}`)
    .then(
      ({ body: sloturi }) =>
        sloturi
          .filter(
            (slot) =>
              slot.stare === 'Liber' &&
              Date.parse(slot.ora_inceput) > Date.now() + MARJA_MS,
          )
          .sort(
            (unu, altul) =>
              Date.parse(unu.ora_inceput) - Date.parse(altul.ora_inceput),
          )
          .at(0) ?? null,
    );
}

/**
 * Ziua si intervalul slotului pe care il rezerva testul: azi, daca mai are un
 * slot liber viitor, altfel maine.
 * @param {number} idFacilitate
 * @returns {Cypress.Chainable<{zi: string, interval: string}>}
 */
function getSlotDeRezervat(idFacilitate) {
  const azi = getZiRomania(0);
  const maine = getZiRomania(1);
  return getPrimulSlotLiber(idFacilitate, azi)
    .then((slotAzi) => {
      if (slotAzi) {
        return { zi: azi, slot: slotAzi };
      }
      return getPrimulSlotLiber(idFacilitate, maine).then((slotMaine) => {
        expect(slotMaine, `un slot liber pe ${maine}`).to.exist;
        return { zi: maine, slot: slotMaine };
      });
    })
    .then(({ zi, slot }) => ({
      zi,
      interval: `${formatOra(slot.ora_inceput)} – ${formatOra(slot.ora_sfarsit)}`,
    }));
}

describe('TA-01: rezervarea unui slot de catre student', () => {
  let slotDeRezervat;
  let idRezervare;

  before(() => {
    cy.ensureSloturi(FACILITATE, getZiRomania(1))
      .then((id) => getSlotDeRezervat(id))
      .then((slot) => {
        slotDeRezervat = slot;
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
    const { zi, interval } = slotDeRezervat;

    // 1. Autentificarea, din formular.
    cy.visit('/autentificare');
    cy.findByLabelText('E-mail').type(CONTURI.student.email);
    cy.findByLabelText('Parolă').type(CONTURI.student.parola, { log: false });
    cy.findByRole('button', { name: 'Autentifică-te' }).click();
    cy.location('pathname').should('eq', '/facilitati');

    // 2. Alegerea facilitatii din lista.
    cy.findByRole('link', { name: new RegExp(FACILITATE) }).click();
    cy.findByRole('heading', { level: 1, name: FACILITATE }).should(
      'be.visible',
    );

    // 3. Alegerea zilei si rezervarea slotului ales mai sus.
    cy.findByRole('group', { name: 'Alege ziua' })
      .findAllByRole('button')
      .eq(zi === getZiRomania(0) ? 0 : 1)
      .click();
    cy.location('search').should('eq', `?zi=${zi}`);
    cy.findByRole('button', { name: `Rezervă ${interval}` }).click();
    cy.findByRole('dialog').within(() => {
      cy.findByRole('button', { name: 'Rezervă locul' }).click();
      cy.findByText('Rezervare confirmată').should('be.visible');
      cy.findByRole('link', { name: 'Vezi detaliile rezervării' })
        .invoke('attr', 'href')
        .then((adresa) => {
          idRezervare = adresa.split('/').pop();
        });
      cy.findByRole('button', { name: 'Închide' }).click();
    });

    // 4. Rezervarea apare in „Rezervările mele”, la Viitoare, Confirmată.
    cy.findByRole('navigation', { name: 'Meniu principal' })
      .findByRole('link', { name: 'Rezervările mele' })
      .click();
    cy.findByRole('heading', { level: 1, name: 'Rezervările mele' }).should(
      'be.visible',
    );
    cy.then(() => {
      cy.findByRole('heading', { level: 2, name: 'Viitoare' })
        .parent()
        .find(`a[href="/rezervari/${idRezervare}"]`)
        .closest('li')
        .should('contain', FACILITATE)
        .and('contain', interval)
        .and('contain', 'Confirmată');
    });
  });
});
