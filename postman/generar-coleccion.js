const fs = require("fs");
const UNIQ = 'pm.collectionVariables.set("uniq", Date.now().toString());';
const T = (...l) => l.join("\n");

function mk(name, method, path, o) {
  o = o || {};
  const segs = path.split("/").filter(Boolean);
  const r = { method: method, header: [], url: { raw: "{{baseUrl}}" + path, host: ["{{baseUrl}}"], path: segs } };
  if (o.body !== undefined) {
    r.header.push({ key: "Content-Type", value: "application/json" });
    r.body = { mode: "raw", raw: o.body, options: { raw: { language: "json" } } };
  }
  if (o.auth === "none") r.auth = { type: "noauth" };
  else if (o.auth === "bodeguero") r.auth = { type: "bearer", bearer: [{ key: "token", value: "{{bodegueroToken}}", type: "string" }] };
  const ev = [];
  if (o.pre) ev.push({ listen: "prerequest", script: { type: "text/javascript", exec: o.pre.split("\n") } });
  if (o.tests) ev.push({ listen: "test", script: { type: "text/javascript", exec: o.tests.trim().split("\n") } });
  const item = { name: name, request: r };
  if (ev.length) item.event = ev;
  return item;
}

const st = (c) => Array.isArray(c)
  ? 'pm.test("Status ' + c.join(" o ") + '", () => pm.expect(' + JSON.stringify(c) + ').to.include(pm.response.code));'
  : 'pm.test("Status ' + c + '", () => pm.response.to.have.status(' + c + '));';

const FAST = 'pm.test("Responde en menos de 2s", () => pm.expect(pm.response.responseTime).to.be.below(2000));';
const JSONT = 'pm.test("Responde JSON", () => pm.response.to.be.json);';
const ARR = 'pm.test("Devuelve un arreglo", () => pm.expect(pm.response.json()).to.be.an("array"));';
const VALERR = 'pm.test("Mensaje de validacion (arreglo)", () => pm.expect(pm.response.json().message).to.be.an("array"));';
const NOAUTH401 = T(st(401), JSONT);
const folder = (name, items) => ({ name: name, item: items });

const items = [];

items.push(folder("00 Salud", [
  mk("GET /health", "GET", "/health", { auth: "none", tests: T(st(200), JSONT,
    'pm.test("status es ok", () => pm.expect(pm.response.json().status).to.eql("ok"));', FAST) }),
]));

const L = '{"email":"{{adminEmail}}","password":"{{adminPassword}}"}';
items.push(folder("01 Autenticacion", [
  mk("Login admin valido", "POST", "/auth/login", { body: L, auth: "none", tests: T(st([200, 201]), JSONT,
    'pm.test("Devuelve access_token", () => pm.expect(pm.response.json()).to.have.property("access_token"));',
    'pm.test("Rol es ADMINISTRADOR", () => pm.expect(pm.response.json().usuario.rol).to.eql("ADMINISTRADOR"));',
    'pm.test("No expone la contrasena", () => pm.expect(pm.response.json().usuario).to.not.have.property("password"));',
    'pm.collectionVariables.set("token", pm.response.json().access_token);', FAST) }),
  mk("Login con contrasena incorrecta (401)", "POST", "/auth/login", { auth: "none",
    body: '{"email":"{{adminEmail}}","password":"incorrecta123"}',
    tests: T(st(401), 'pm.test("Mensaje Credenciales invalidas", () => pm.expect(pm.response.json().message).to.eql("Credenciales inv\u00e1lidas"));') }),
  mk("Login con correo de formato invalido (400)", "POST", "/auth/login", { auth: "none",
    body: '{"email":"no-es-correo","password":"123456"}', tests: T(st(400), VALERR) }),
  mk("Login sin contrasena (400)", "POST", "/auth/login", { auth: "none",
    body: '{"email":"{{adminEmail}}"}', tests: T(st(400), VALERR) }),
  mk("Login con campo extra no permitido (400)", "POST", "/auth/login", { auth: "none",
    body: '{"email":"{{adminEmail}}","password":"{{adminPassword}}","esAdmin":true}', tests: T(st(400)) }),
]));

items.push(folder("02 Usuarios y roles", [
  mk("Listar usuarios (admin)", "GET", "/usuarios", { tests: T(st(200), ARR, FAST) }),
  mk("Listar usuarios sin token (401)", "GET", "/usuarios", { auth: "none", tests: NOAUTH401 }),
  mk("Crear usuario con rol invalido (400)", "POST", "/usuarios", { auth: "none", pre: UNIQ,
    body: '{"nombre":"Rol Malo","email":"rolmalo.{{uniq}}@test.com","password":"Qa12345!","rol":"SUPERUSUARIO"}',
    tests: T(st(400), VALERR) }),
  mk("Crear usuario con contrasena corta (400)", "POST", "/usuarios", { auth: "none", pre: UNIQ,
    body: '{"nombre":"Clave Corta","email":"corta.{{uniq}}@test.com","password":"123","rol":"BODEGUERO"}',
    tests: T(st(400), VALERR) }),
  mk("Crear bodeguero de prueba (201)", "POST", "/usuarios", { auth: "none",
    pre: 'pm.collectionVariables.set("bodegueroEmail", "bodeguero." + Date.now() + "@test.com");',
    body: '{"nombre":"Bodeguero QA","email":"{{bodegueroEmail}}","password":"{{bodegueroPassword}}","rol":"BODEGUERO"}',
    tests: T(st(201), JSONT,
      'pm.test("Rol es BODEGUERO", () => pm.expect(pm.response.json().rol).to.eql("BODEGUERO"));',
      'pm.test("No expone la contrasena", () => pm.expect(pm.response.json()).to.not.have.property("password"));') }),
  mk("Login bodeguero", "POST", "/auth/login", { auth: "none",
    body: '{"email":"{{bodegueroEmail}}","password":"{{bodegueroPassword}}"}',
    tests: T(st([200, 201]), 'pm.collectionVariables.set("bodegueroToken", pm.response.json().access_token);') }),
  mk("Bodeguero no puede listar usuarios (403)", "GET", "/usuarios", { auth: "bodeguero", tests: T(st(403)) }),
  mk("BUG-01: crear ADMINISTRADOR sin token debe rechazarse", "POST", "/usuarios", { auth: "none", pre: UNIQ,
    body: '{"nombre":"Intruso","email":"intruso.{{uniq}}@test.com","password":"Qa12345!","rol":"ADMINISTRADOR"}',
    tests: T('// Este test FALLA mientras exista el bug: la API responde 201 sin autenticacion.',
      'pm.test("BUG-01: POST /usuarios sin token debe responder 401 o 403", () => pm.expect([401, 403]).to.include(pm.response.code));') }),
]));

items.push(folder("03 Categorias", [
  mk("Crear categoria (201)", "POST", "/categorias", { pre: UNIQ, body: '{"nombre":"Categoria QA {{uniq}}"}',
    tests: T(st(201), JSONT,
      'pm.test("Tiene id", () => pm.expect(pm.response.json()).to.have.property("id"));',
      'pm.collectionVariables.set("categoriaId", pm.response.json().id);') }),
  mk("Listar categorias", "GET", "/categorias", { tests: T(st(200), ARR, FAST) }),
  mk("Obtener categoria por id", "GET", "/categorias/{{categoriaId}}", { tests: T(st(200),
    'pm.test("El id coincide", () => pm.expect(String(pm.response.json().id)).to.eql(String(pm.collectionVariables.get("categoriaId"))));') }),
  mk("Editar categoria", "PATCH", "/categorias/{{categoriaId}}", { pre: UNIQ,
    body: '{"nombre":"Categoria QA editada {{uniq}}"}', tests: T(st(200)) }),
  mk("Crear categoria sin nombre (400)", "POST", "/categorias", { body: '{}', tests: T(st(400), VALERR) }),
  mk("Obtener categoria inexistente (404)", "GET", "/categorias/999999", { tests: T(st(404)) }),
  mk("Listar categorias sin token (401)", "GET", "/categorias", { auth: "none", tests: NOAUTH401 }),
  mk("Crear categoria temporal", "POST", "/categorias", { pre: UNIQ, body: '{"nombre":"Categoria temporal {{uniq}}"}',
    tests: T(st(201), 'pm.collectionVariables.set("categoriaTmpId", pm.response.json().id);') }),
  mk("Bodeguero no puede eliminar categoria (403)", "DELETE", "/categorias/{{categoriaTmpId}}", { auth: "bodeguero", tests: T(st(403)) }),
  mk("Admin elimina categoria temporal", "DELETE", "/categorias/{{categoriaTmpId}}", { tests: T(st([200, 204])) }),
]));

items.push(folder("04 Productos y kardex", [
  mk("Crear producto (201)", "POST", "/productos", { pre: UNIQ,
    body: '{"codigo":"QA-{{uniq}}","nombre":"Producto QA","precio":12.5,"stock":5,"categoriaId":{{categoriaId}}}',
    tests: T(st(201), JSONT,
      'pm.test("Tiene id", () => pm.expect(pm.response.json()).to.have.property("id"));',
      'pm.collectionVariables.set("productoId", pm.response.json().id);') }),
  mk("Crear producto con precio negativo (400)", "POST", "/productos", { pre: UNIQ,
    body: '{"codigo":"NEG-{{uniq}}","nombre":"Precio negativo","precio":-5,"categoriaId":{{categoriaId}}}', tests: T(st(400), VALERR) }),
  mk("Crear producto sin categoria (400)", "POST", "/productos", { pre: UNIQ,
    body: '{"codigo":"SC-{{uniq}}","nombre":"Sin categoria","precio":5}', tests: T(st(400), VALERR) }),
  mk("Crear producto sin token (401)", "POST", "/productos", { auth: "none",
    body: '{"codigo":"X","nombre":"X","precio":1,"categoriaId":1}', tests: NOAUTH401 }),
  mk("Bodeguero puede crear producto (201)", "POST", "/productos", { auth: "bodeguero", pre: UNIQ,
    body: '{"codigo":"BOD-{{uniq}}","nombre":"Producto del bodeguero","precio":3,"categoriaId":{{categoriaId}}}', tests: T(st(201)) }),
  mk("Listar productos", "GET", "/productos", { tests: T(st(200), ARR, FAST) }),
  mk("Obtener producto por id", "GET", "/productos/{{productoId}}", { tests: T(st(200), JSONT) }),
  mk("Productos con stock bajo", "GET", "/productos/stock-bajo", { tests: T(st(200), ARR) }),
  mk("Movimiento ENTRADA", "POST", "/productos/{{productoId}}/movimiento",
    { body: '{"tipo":"ENTRADA","cantidad":10,"motivo":"Compra QA"}', tests: T(st([200, 201])) }),
  mk("Movimiento SALIDA valido", "POST", "/productos/{{productoId}}/movimiento",
    { body: '{"tipo":"SALIDA","cantidad":3,"motivo":"Venta QA"}', tests: T(st([200, 201])) }),
  mk("Movimiento SALIDA mayor al stock se rechaza", "POST", "/productos/{{productoId}}/movimiento",
    { body: '{"tipo":"SALIDA","cantidad":1000000}',
      tests: T('pm.test("Rechaza salida mayor al stock (4xx)", () => { pm.expect(pm.response.code).to.be.within(400, 499); });') }),
  mk("Movimiento con tipo invalido (400)", "POST", "/productos/{{productoId}}/movimiento",
    { body: '{"tipo":"TRASLADO","cantidad":1}', tests: T(st(400), VALERR) }),
  mk("Movimiento con cantidad cero (400)", "POST", "/productos/{{productoId}}/movimiento",
    { body: '{"tipo":"ENTRADA","cantidad":0}', tests: T(st(400), VALERR) }),
  mk("Kardex del producto", "GET", "/productos/{{productoId}}/kardex", { tests: T(st(200), ARR,
    'pm.test("Registra al menos 2 movimientos", () => pm.expect(pm.response.json().length).to.be.at.least(2));') }),
]));

items.push(folder("05 Clientes", [
  mk("Crear cliente (201)", "POST", "/clientes", { pre: UNIQ,
    body: '{"nombre":"Cliente QA","telefono":"0990000000","email":"cliente.{{uniq}}@test.com"}',
    tests: T(st(201), 'pm.collectionVariables.set("clienteId", pm.response.json().id);') }),
  mk("Crear cliente sin nombre (400)", "POST", "/clientes", { body: '{"telefono":"0990000000"}', tests: T(st(400), VALERR) }),
  mk("Crear cliente con correo invalido (400)", "POST", "/clientes",
    { body: '{"nombre":"Mal correo","email":"no-es-correo"}', tests: T(st(400), VALERR) }),
  mk("Listar clientes", "GET", "/clientes", { tests: T(st(200), ARR) }),
  mk("Obtener cliente por id", "GET", "/clientes/{{clienteId}}", { tests: T(st(200), JSONT) }),
  mk("Editar cliente enviando nombre y telefono (200)", "PATCH", "/clientes/{{clienteId}}", { body: '{"nombre":"Cliente QA editado","telefono":"0991111111"}', tests: T(st(200)) }),
  mk("BUG-02: PATCH parcial solo con telefono debe aceptarse", "PATCH", "/clientes/{{clienteId}}", { body: '{"telefono":"0992222222"}',
    tests: T('// Este test FALLA mientras exista el bug: PATCH exige el nombre porque reutiliza el DTO de creacion.',
      'pm.test("BUG-02: PATCH /clientes/:id con solo telefono debe responder 200", () => pm.response.to.have.status(200));') }),
  mk("Listar clientes sin token (401)", "GET", "/clientes", { auth: "none", tests: NOAUTH401 }),
]));

items.push(folder("06 Dashboard, reportes y notificaciones", [
  mk("Dashboard resumen", "GET", "/dashboard/resumen", { tests: T(st(200), JSONT, FAST) }),
  mk("Reporte de productos en CSV", "GET", "/reportes/productos/csv", { tests: T(st(200),
    'pm.test("Content-Type es CSV", () => pm.expect(pm.response.headers.get("Content-Type")).to.include("csv"));') }),
  mk("Notificaciones (admin)", "GET", "/automatizacion/notificaciones", { tests: T(st(200), ARR) }),
  mk("Reportes sin token (401)", "GET", "/reportes/productos/csv", { auth: "none", tests: T(st(401)) }),
]));

const coll = {
  info: {
    name: "BodegaControl API - QA",
    description: "Suite de pruebas de API de BodegaControl Pro. BUG-01 falla a proposito mientras exista el defecto.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
  },
  auth: { type: "bearer", bearer: [{ key: "token", value: "{{token}}", type: "string" }] },
  variable: [
    { key: "baseUrl", value: "http://localhost:3000" },
    { key: "adminEmail", value: "admin.qa@test.com" },
    { key: "adminPassword", value: "Qa12345!" },
    { key: "bodegueroPassword", value: "Qa12345!" },
    { key: "token", value: "" },
    { key: "bodegueroToken", value: "" },
  ],
  item: items,
};

const out = __dirname + "/bodegacontrol.postman_collection.json";
fs.writeFileSync(out, JSON.stringify(coll, null, 2), "utf8");

let reqs = 0, tests = 0;
items.forEach((f) => f.item.forEach((i) => {
  reqs++;
  (i.event || []).forEach((e) => {
    if (e.listen === "test") e.script.exec.forEach((l) => { if (l.startsWith("pm.test(")) tests++; });
  });
}));
console.log("Coleccion generada: " + reqs + " requests, " + tests + " tests");
