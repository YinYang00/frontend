import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    // Interfata pornita cu `npm run dev` (portul fixat in vite.config.js).
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/*.cy.js',
    // La `cypress run` un test cazut se mai incearca o data (backend-ul
    // poate fi inca la pornire); in fereastra Cypress, nu.
    retries: { runMode: 1, openMode: 0 },
  },
});
