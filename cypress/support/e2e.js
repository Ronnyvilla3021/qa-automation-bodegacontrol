// Comandos de apoyo. Las credenciales se leen con cy.env() (Cypress 16).

Cypress.Commands.add("llenarLogin", (email, password) => {
  cy.get("input[type=email]").type(email);
  cy.get("input[type=password]").type(password, { log: false });
});

Cypress.Commands.add("llenarLoginAdmin", () => {
  cy.env(["email", "password"]).then(({ email, password }) => {
    cy.llenarLogin(email, password);
  });
});

// Inicia sesion por la interfaz y reutiliza la sesion entre pruebas
Cypress.Commands.add("sesionAdmin", () => {
  cy.env(["email", "password"]).then(({ email, password }) => {
    cy.session(["admin", email], () => {
      cy.visit("/login");
      cy.llenarLogin(email, password);
      cy.get("button[type=submit]").click();
      cy.url().should("include", "/dashboard");
    });
  });
});
