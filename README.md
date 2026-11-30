# QA Automation - BodegaControl Pro

Portafolio de automatización de pruebas sobre **BodegaControl Pro**, un sistema de gestión de bodega (backend NestJS + frontend React/Vite).

## Qué se prueba

| Capa | Herramienta | Cobertura |
|------|-------------|-----------|
| API | Postman + Newman | Colección con 98 tests, casos positivos y negativos, 2 bugs documentados con evidencia (BUG-01, BUG-02) |
| Web (E2E) | Cypress 16 | 22 pruebas: login, rutas protegidas, API con `cy.request`, clientes e inventario |

### Pruebas web (Cypress)

| Archivo | Tests | Qué cubre |
|---------|-------|-----------|
| `login.cy.js` | 11 | Formulario, login válido e inválido, validación de campos, error 500 y carga lenta con `cy.intercept`, rutas protegidas |
| `api-auth.cy.js` | 4 | Login, 401 con clave incorrecta, ruta protegida con y sin token (`cy.request`) |
| `clientes.cy.js` | 3 | Abrir/cerrar formulario, crear cliente, error simulado de la API |
| `inventario.cy.js` | 4 | Abrir/cerrar formulario, campos obligatorios, crear producto, lista con datos simulados |

## Requisitos

- Node.js 18 o superior
- Backend de BodegaControl corriendo en `http://localhost:3000`
- Frontend de BodegaControl corriendo en `http://localhost:5173`
- Un usuario administrador de prueba en la base de datos

## Instalación

```bash
npm install
cp cypress.env.example.json cypress.env.json
```

Edita `cypress.env.json` con las credenciales del usuario de prueba. Este archivo está en `.gitignore` y no se sube al repositorio.

## Cómo ejecutar

```bash
# Modo consola (genera video en cypress/videos/)
npx cypress run

# Un solo archivo
npx cypress run --spec cypress/e2e/login.cy.js

# Modo interactivo
npx cypress open
```

## Notas técnicas

- Las credenciales se leen con `cy.env()` y la URL de la API con `Cypress.expose()` (Cypress 16).
- La sesión se reutiliza entre pruebas con `cy.session()` mediante el comando `cy.sesionAdmin()`.
- Los tests que crean datos usan valores únicos (`Date.now()`) para no chocar con registros anteriores.
- Evidencia de una corrida completa en `docs/evidencia/`.

## Autor

Ronny Villa

## Documentación de QA

- [Casos de prueba](docs/casos-de-prueba.md): 10 casos con pasos, resultado esperado y resultado real.
- [Reportes de bug](docs/reportes-de-bug.md): BUG-01 (crítico, creación de administrador sin autenticación) y BUG-02 (bajo, PATCH de cliente exige el nombre).
- [Tipos de pruebas y pirámide de automatización](docs/tipos-de-pruebas.md)
- Evidencias de los bugs en `docs/evidencias/` y reporte HTML de Newman en `docs/reportes/`.

## Pruebas móviles (Appium)

| Herramienta | Dispositivo | Cobertura |
|-------------|-------------|-----------|
| Appium 4 + UiAutomator2 + WebdriverIO | Celular Android real (Samsung SM-A546E, Android 16) | 3 pruebas sobre la app Calculadora: multiplicación, división y suma |

- Archivo: `appium/calculadora.test.mjs`
- Selectores: `accessibility id` para los dígitos (`~7`) e `id` de recurso para los operadores (`calc_keypad_btn_mul`).
- Captura de la corrida: `docs/evidencia/calculadora-appium.png`

### Cómo ejecutar

1. Conectar el celular por USB con la Depuración USB activada y comprobar que `adb devices` lo lista como `device`.
2. Iniciar el servidor: `appium`
3. En otra terminal: `npm run test:appium`

Requisitos: JDK 17, Android SDK Platform-Tools (`ANDROID_HOME`) y el driver instalado con `appium driver install uiautomator2`.

### App móvil BodegaControl (Appium)

Pruebas sobre la app Flutter "App de repartidor" instalada en un celular Android real, conectada al backend desplegado.

| ID | Qué verifica |
|----|--------------|
| CP-M04 | Muestra la pantalla de login con sus campos y el botón "Ingresar" |
| CP-M05 | Con los campos vacíos muestra los mensajes de validación |
| CP-M06 | Con credenciales inválidas muestra "Credenciales inválidas" y permanece en el login |
| CP-M07 | Con un repartidor válido entra a "Mis Entregas" |
| CP-M08 | Cierra sesión y vuelve al login |

- Archivo: `appium/bodegacontrol-movil.test.mjs`
- Ejecutar: `npm run test:appium:movil`
- Credenciales: copiar `appium/credenciales.movil.example.json` a `appium/credenciales.movil.json` y completar un usuario REPARTIDOR (este archivo no se sube al repositorio).
- Evidencia: capturas `docs/evidencia/movil-*.png`.
- Flutter no expone ids de recurso, por eso los selectores usan `accessibility id` (`~Ingresar`), la posición de los campos de texto y XPath por texto.
