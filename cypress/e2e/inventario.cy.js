describe("Inventario - interfaz", () => {
  beforeEach(() => {
    cy.sesionAdmin();
    cy.visit("/inventario");
    cy.contains("h1", "Inventario").should("be.visible");
  });

  it("CP-W15 abre y cierra el formulario de nuevo producto", () => {
    cy.contains("button", "Nuevo Producto").click();
    cy.get("input[name=codigo]").should("be.visible");
    cy.contains("button", "Guardar producto").should("be.visible");
    cy.contains("button", "Cancelar").click();
    cy.get("input[name=codigo]").should("not.exist");
  });

  it("CP-W16 no guarda un producto con campos vacios", () => {
    cy.contains("button", "Nuevo Producto").click();
    cy.contains("button", "Guardar producto").click();
    cy.get("input[name=codigo]:invalid").should("exist");
    cy.get("input[name=nombre]:invalid").should("exist");
    cy.get("input[name=precio]:invalid").should("exist");
    cy.get("select[name=categoriaId]:invalid").should("exist");
  });

  it("CP-W17 crea un producto y aparece en la tabla", () => {
    const codigo = "QA-" + Date.now();
    const nombre = "Producto QA " + Date.now();
    cy.intercept("POST", "**/productos").as("crearProducto");

    cy.contains("button", "Nuevo Producto").click();
    cy.get("input[name=codigo]").type(codigo);
    cy.get("input[name=nombre]").type(nombre);
    cy.get("input[name=precio]").type("1500.50");
    cy.get("input[name=stock]").type("10");
    cy.get("select[name=categoriaId]").select(1);
    cy.contains("button", "Guardar producto").click();

    cy.wait("@crearProducto").its("response.statusCode").should("be.oneOf", [200, 201]);
    cy.contains("td", nombre).should("be.visible");
  });

  it("CP-W18 la tabla muestra los productos de la API (cy.intercept con datos simulados)", () => {
    // URL completa del backend: evita interceptar el archivo src/api/productos.ts de Vite
    cy.intercept("GET", Cypress.expose("apiUrl") + "/productos", [
      {
        id: 999,
        codigo: "SIM-001",
        nombre: "Producto Simulado",
        precio: "100",
        stock: 5,
        vencimiento: null,
        categoriaId: 1,
        categoria: { id: 1, nombre: "Categoria Simulada" },
      },
    ]).as("listaSimulada");

    cy.visit("/inventario");
    cy.wait("@listaSimulada");
    cy.contains("td", "Producto Simulado").should("be.visible");
    cy.contains("td", "SIM-001").should("be.visible");
  });
});
