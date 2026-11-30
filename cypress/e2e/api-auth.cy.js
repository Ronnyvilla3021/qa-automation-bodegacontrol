describe("API de autenticacion (cy.request)", () => {
  const api = () => Cypress.expose("apiUrl");

  it("CP-A01 login valido devuelve token y usuario", () => {
    cy.env(["email", "password"]).then(({ email, password }) => {
      cy.request({
        method: "POST",
        url: api() + "/auth/login",
        body: { email, password },
        log: false,
      }).then((res) => {
        expect(res.status).to.be.oneOf([200, 201]);
        expect(res.body).to.have.property("access_token");
        expect(res.body.usuario.rol).to.eq("ADMINISTRADOR");
      });
    });
  });

  it("CP-A02 clave incorrecta devuelve 401", () => {
    cy.env(["email"]).then(({ email }) => {
      cy.request({
        method: "POST",
        url: api() + "/auth/login",
        body: { email, password: "mala" },
        failOnStatusCode: false,
        log: false,
      }).its("status").should("eq", 401);
    });
  });

  it("CP-A03 ruta protegida sin token devuelve 401", () => {
    cy.request({ url: api() + "/productos", failOnStatusCode: false })
      .its("status").should("eq", 401);
  });

  it("CP-A04 ruta protegida con token devuelve 200", () => {
    cy.env(["email", "password"]).then(({ email, password }) => {
      cy.request({
        method: "POST",
        url: api() + "/auth/login",
        body: { email, password },
        log: false,
      }).then((login) => {
        cy.request({
          url: api() + "/productos",
          headers: { Authorization: "Bearer " + login.body.access_token },
          log: false,
        }).then((res) => {
          expect(res.status).to.eq(200);
          expect(res.body).to.be.an("array");
        });
      });
    });
  });
});
