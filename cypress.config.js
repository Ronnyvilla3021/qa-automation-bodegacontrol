const { defineConfig } = require("cypress");

module.exports = defineConfig({
  // Valores publicos: se leen con Cypress.expose()
  expose: {
    apiUrl: "http://localhost:3000",
  },
  e2e: {
    baseUrl: "http://localhost:5173",
    video: true,
    screenshotOnRunFailure: true,
    viewportWidth: 1280,
    viewportHeight: 720,
    defaultCommandTimeout: 8000,
  },
});
