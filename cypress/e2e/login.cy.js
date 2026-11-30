describe("Login - interfaz", () => {
  beforeEach(() => {
    cy.visit("/login");
  });

  it("CP-W01 muestra el formulario de login", () => {
    cy.contains("h1", "Bodega Control Pro").should("be.visible");
    cy.get("input[type=email]").should("be.visible");
    cy.get("input[type=password]").should("be.visible");
    cy.contains("button", "Ingresar").should("be.visible");
  });

  it("CP-W02 inicia sesion con credenciales validas", () => {
    cy.llenarLoginAdmin();
    cy.get("button[type=submit]").click();
    cy.url().should("include", "/dashboard");
  });

  it("CP-W03 rechaza una contrasena incorrecta", () => {
    cy.env(["email"]).then(({ email }) => {
      cy.llenarLogin(email, "clave-incorrecta");
    });
    cy.get("button[type=submit]").click();
    cy.contains(/Credenciales inv.lidas/).should("be.visible");
    cy.url().should("include", "/login");
  });

  it("CP-W04 rechaza un correo que no existe", () => {
    cy.llenarLogin("no.existe@test.com", "Qa12345!");
    cy.get("button[type=submit]").click();
    cy.contains(/Credenciales inv.lidas/).should("be.visible");
    cy.url().should("include", "/login");
  });

  it("CP-W05 no envia el formulario con campos vacios", () => {
    cy.get("button[type=submit]").click();
    cy.url().should("include", "/login");
    cy.get("input[type=email]:invalid").should("exist");
  });

  it("CP-W06 no envia un correo con formato invalido", () => {
    cy.llenarLogin("no-es-correo", "123456");
    cy.get("button[type=submit]").click();
    cy.url().should("include", "/login");
    cy.get("input[type=email]:invalid").should("exist");
  });

  it("CP-W07 mensaje de error cuando la API falla (cy.intercept 500)", () => {
    cy.intercept("POST", "**/auth/login", {
      statusCode: 500,
      body: { message: "Error interno simulado" },
    }).as("loginFalla");
    cy.llenarLoginAdmin();
    cy.get("button[type=submit]").click();
    cy.wait("@loginFalla");
    cy.contains("Error interno simulado").should("be.visible");
  });

  it("CP-W08 el boton se bloquea mientras carga (cy.intercept con demora)", () => {
    cy.intercept("POST", "**/auth/login", (req) => {
      req.reply({ delay: 1500, statusCode: 401, body: { message: "Respuesta simulada" } });
    }).as("loginLento");
    cy.llenarLoginAdmin();
    cy.get("button[type=submit]").click();
    cy.contains("button", "Ingresando...").should("be.disabled");
    cy.wait("@loginLento");
  });
});

describe("Rutas protegidas", () => {
  it("CP-W09 redirige a /login si se entra a /inventario sin sesion", () => {
    cy.visit("/inventario");
    cy.url().should("include", "/login");
  });

  it("CP-W10 redirige a /login si la ruta no existe", () => {
    cy.visit("/ruta-que-no-existe");
    cy.url().should("include", "/login");
  });

  it("CP-W11 con sesion iniciada se puede entrar a /clientes", () => {
    cy.sesionAdmin();
    cy.visit("/clientes");
    cy.url().should("include", "/clientes");
    cy.contains("h1", "Clientes").should("be.visible");
  });
});
