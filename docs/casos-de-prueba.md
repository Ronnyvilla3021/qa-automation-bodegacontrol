# Casos de prueba - BodegaControl Pro

Resultado real obtenido en la ejecución de `npx cypress run` (22 de 22 pruebas pasando, 30/11/2026).

| ID | Descripción | Pasos | Resultado esperado | Resultado real | Automatizado en |
|----|-------------|-------|--------------------|----------------|-----------------|
| CP-W01 | Mostrar el formulario de login | 1. Abrir /login | Se ve el título "Bodega Control Pro", los campos de correo y contraseña y el botón "Ingresar" | Pasa | login.cy.js |
| CP-W02 | Iniciar sesión con credenciales válidas | 1. Abrir /login 2. Escribir correo y contraseña del administrador 3. Pulsar "Ingresar" | Redirige a /dashboard | Pasa | login.cy.js |
| CP-W03 | Rechazar contraseña incorrecta | 1. Abrir /login 2. Escribir un correo válido y una contraseña incorrecta 3. Pulsar "Ingresar" | Muestra "Credenciales inválidas" y permanece en /login | Pasa | login.cy.js |
| CP-W05 | No enviar el formulario con campos vacíos | 1. Abrir /login 2. Pulsar "Ingresar" sin escribir nada | No envía el formulario y marca el correo como inválido | Pasa | login.cy.js |
| CP-W09 | Proteger rutas sin sesión | 1. Sin iniciar sesión, abrir /inventario | Redirige a /login | Pasa | login.cy.js |
| CP-W13 | Crear un cliente | 1. Iniciar sesión 2. Ir a /clientes 3. Pulsar "Nuevo Cliente" 4. Llenar nombre, teléfono, correo y dirección 5. Pulsar "Crear cliente" | La API responde 200 o 201 y el cliente aparece en la tabla | Pasa | clientes.cy.js |
| CP-W16 | Validar campos obligatorios al crear un producto | 1. Iniciar sesión 2. Ir a /inventario 3. Pulsar "Nuevo Producto" 4. Pulsar "Guardar producto" sin llenar nada | No guarda y marca código, nombre, precio y categoría como inválidos | Pasa | inventario.cy.js |
| CP-W17 | Crear un producto | 1. Iniciar sesión 2. Ir a /inventario 3. Pulsar "Nuevo Producto" 4. Llenar código, nombre, precio, stock y categoría 5. Pulsar "Guardar producto" | La API responde 200 o 201 y el producto aparece en la tabla | Pasa | inventario.cy.js |
| CP-A01 | Login por API devuelve token | 1. POST /auth/login con credenciales válidas | Estado 200 o 201, incluye access_token y el usuario con rol ADMINISTRADOR | Pasa | api-auth.cy.js |
| CP-A03 | Ruta protegida sin token | 1. GET /productos sin encabezado Authorization | Estado 401 | Pasa | api-auth.cy.js |
