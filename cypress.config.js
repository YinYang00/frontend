// Configuratia testelor end-to-end (Cypress). Testele ruleaza pe interfata
// pornita cu `npm run dev` si pe backend-ul local, cu datele de demo.
import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    // Aceeasi origine ca CORS_ORIGIN din backend: localhost, nu 127.0.0.1.
    baseUrl: 'http://localhost:5173',
    // Ecran de telefon, pentru ca aplicatia este gandita mobile-first.
    viewportWidth: 390,
    viewportHeight: 844,
    video: false,
  },
  // Utilizatorii de demo creati de `npm run setup` in backend (README).
  // Se pot schimba cu variabile de mediu CYPRESS_ADMIN_EMAIL etc.
  env: {
    ADMIN_EMAIL: 'admin.demo@usv.ro',
    ADMIN_PAROLA: 'AdminDemo2026',
    STUDENT_EMAIL: 'student.demo@student.usv.ro',
    STUDENT_PAROLA: 'StudentDemo2026',
  },
});
