// Testul automat TA-03 (Testiny, folderul „5. Test automat (E2E)”, YT-103):
// actualizarea sloturilor in timp real (Server-Sent Events, YT-64). Ce face
// administratorul se vede pe ecranul studentului fara reincarcarea paginii.
// Administratorul actioneaza prin API, ca un utilizator de pe alt dispozitiv.

import { API, formatOra, getZiRomania } from '../support/date.js';

// Facilitate cu un singur loc: un slot „Liber” nu are nicio rezervare, deci
// blocarea lui nu anuleaza rezervarile altcuiva. Alta decat cea din TA-01.
const FACILITATE = 'Teren tenis';

/**
 * Blocheaza sau deblocheaza un slot, ca administrator (PATCH /sloturi/:id).
 * @param {number} idSlot
 * @param {'Mentenanta' | 'Liber'} stare
 */
function setStareSlot(idSlot, stare) {
  cy.getToken('administrator').then((token) =>
    cy.request({
      method: 'PATCH',
      url: `${API}/sloturi/${idSlot}`,
      headers: { Authorization: `Bearer ${token}` },
      body: { stare },
    }),
  );
}

/**
 * Sloturile zilei afisate pe pagina facilitatii.
 * @returns {Cypress.Chainable}
 */
function getListaSloturi() {
  return cy.findByRole('list', { name: 'Sloturile zilei' });
}

describe('TA-03: sloturile se actualizeaza in timp real', () => {
  const maine = getZiRomania(1);
  let idFacilitate;
  let slot;
  let interval;

  before(() => {
    cy.ensureSloturi(FACILITATE, maine).then((id) => {
      idFacilitate = id;
      // Ultimul slot liber de maine, departe de cele alese de alte teste.
      cy.request(`${API}/facilitati/${id}/sloturi?data=${maine}`).then(
        ({ body: sloturi }) => {
          slot = sloturi
            .filter((altul) => altul.stare === 'Liber')
            .sort(
              (unu, altul) =>
                Date.parse(altul.ora_inceput) - Date.parse(unu.ora_inceput),
            )
            .at(0);
          if (!slot) {
            throw new Error(`Nu exista niciun slot liber pe ${maine}.`);
          }
          interval = `${formatOra(slot.ora_inceput)} – ${formatOra(slot.ora_sfarsit)}`;
        },
      );
    });
  });

  beforeEach(() => {
    cy.loginStudent();
    cy.visit(`/facilitati/${idFacilitate}?zi=${maine}`);
    cy.findByRole('heading', { level: 1, name: FACILITATE }).should(
      'be.visible',
    );
    // Marcaj pe fereastra: dispare daca pagina se reincarca.
    cy.window().then((fereastra) => {
      fereastra.faraReincarcare = true;
    });
  });

  // Slotul ramane liber dupa fiecare test, chiar si dupa o cadere.
  afterEach(() => {
    if (slot) {
      setStareSlot(slot.id_slot, 'Liber');
    }
  });

  it('slotul blocat de administrator apare ca „Mentenanță”, apoi redevine liber', () => {
    getListaSloturi()
      .contains('li', interval)
      .should('contain', 'Liber')
      .findByRole('button', { name: `Rezervă ${interval}` })
      .should('be.visible');

    setStareSlot(slot.id_slot, 'Mentenanta');
    getListaSloturi()
      .contains('li', interval)
      .should('contain', 'Mentenanță')
      .within(() => {
        cy.findByRole('button', { name: `Rezervă ${interval}` }).should(
          'not.exist',
        );
      });

    setStareSlot(slot.id_slot, 'Liber');
    getListaSloturi()
      .contains('li', interval)
      .should('contain', 'Liber')
      .findByRole('button', { name: `Rezervă ${interval}` })
      .should('be.visible');

    cy.window().its('faraReincarcare').should('eq', true);
  });

  it('dialogul de rezervare deschis anunta slotul blocat intre timp', () => {
    cy.findByRole('button', { name: `Rezervă ${interval}` }).click();
    cy.findByRole('dialog').within(() => {
      cy.findByRole('button', { name: 'Rezervă locul' }).should('be.enabled');
    });

    setStareSlot(slot.id_slot, 'Mentenanta');
    cy.findByRole('dialog').within(() => {
      cy.findByText('Slotul tocmai a fost ocupat').should('be.visible');
      cy.findByRole('button', { name: 'Rezervă locul' }).should('be.disabled');
      cy.findByRole('button', { name: 'Închide' }).click();
    });
    cy.findByRole('dialog').should('not.exist');

    cy.window().its('faraReincarcare').should('eq', true);
  });
});
