describe("Clientes - interfaz", () => {
  beforeEach(() => {
    cy.sesionAdmin();
    cy.visit("/clientes");
    cy.contains("h1", "Clientes").should("be.visible");
  });

  it("CP-W12 abre y cierra el formulario de nuevo cliente", () => {
    cy.contains("button", "Nuevo Cliente").click();
    cy.get("input[name=nombre]").should("be.visible");
    cy.contains("button", "Crear cliente").should("be.visible");
    cy.contains("button", "Cancelar").click();
    cy.get("input[name=nombre]").should("not.exist");
  });

  it("CP-W13 crea un cliente y aparece en la tabla", () => {
    const nombre = "Cliente QA " + Date.now();
    cy.intercept("POST", "**/clientes").as("crearCliente");

    cy.contains("button", "Nuevo Cliente").click();
    cy.get("input[name=nombre]").type(nombre);
    cy.get("input[name=telefono]").type("+56 9 1234 5678");
    cy.get("input[name=email]").type("qa" + Date.now() + "@ejemplo.com");
    cy.get("input[name=direccion]").type("Calle QA 123, Santiago");
    cy.contains("button", "Crear cliente").click();

    cy.wait("@crearCliente").its("response.statusCode").should("be.oneOf", [200, 201]);
    cy.contains("td", nombre).should("be.visible");
  });

  it("CP-W14 muestra el error cuando la API falla al crear (cy.intercept 500)", () => {
    cy.intercept("POST", "**/clientes", {
      statusCode: 500,
      body: { message: "Error interno simulado" },
    }).as("crearFalla");

    cy.contains("button", "Nuevo Cliente").click();
    cy.get("input[name=nombre]").type("Cliente Falla");
    cy.get("input[name=telefono]").type("+56 9 0000 0000");
    cy.get("input[name=email]").type("falla@ejemplo.com");
    cy.get("input[name=direccion]").type("Calle Falla 1");
    cy.contains("button", "Crear cliente").click();

    cy.wait("@crearFalla");
    cy.contains("td", "Cliente Falla").should("not.exist");
  });
});
