import { remote } from "webdriverio";
import fs from "node:fs";

const PKG = "com.example.bodega_control_pro";
const credenciales = JSON.parse(fs.readFileSync("appium/credenciales.movil.json", "utf8"));

const capabilities = {
  platformName: "Android",
  "appium:automationName": "UiAutomator2",
  "appium:deviceName": "SM-A546E",
  "appium:udid": "R5CW51TER5T",
  "appium:appPackage": PKG,
  "appium:appActivity": PKG + ".MainActivity",
  // noReset false: la primera vez arranca con la app limpia (sin sesion guardada)
  "appium:noReset": false,
};

const campoCorreo = 'android=new UiSelector().className("android.widget.EditText").instance(0)';
const campoClave = 'android=new UiSelector().className("android.widget.EditText").instance(1)';
const porTexto = (texto) => `//*[@content-desc="${texto}" or @text="${texto}"]`;

const resultados = [];

async function textosVisibles(driver) {
  const xml = await driver.getPageSource();
  const textos = new Set();
  for (const m of xml.matchAll(/ (?:text|content-desc|hint)="([^"]+)"/g)) textos.add(m[1]);
  return [...textos];
}

async function ocultarTeclado(driver) {
  try {
    await driver.hideKeyboard();
  } catch (e) {
    // si no hay teclado abierto, no pasa nada
  }
}

// Cierra y vuelve a abrir la app para empezar cada prueba desde una pantalla limpia
async function reiniciarApp(driver) {
  await driver.terminateApp(PKG);
  await driver.activateApp(PKG);
  await driver.$("~Bodega Control Pro").waitForDisplayed({ timeout: 20000 });
}

async function escribirLogin(driver, email, password) {
  const correo = await driver.$(campoCorreo);
  await correo.click();
  await correo.setValue(email);
  const clave = await driver.$(campoClave);
  await clave.click();
  await clave.setValue(password);
  await ocultarTeclado(driver);
}

function afirmar(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje);
}

async function caso(nombre, fn) {
  try {
    await fn();
    resultados.push(`OK    ${nombre}`);
  } catch (error) {
    resultados.push(`FALLA ${nombre}: ${error.message.split("\n")[0]}`);
  }
}

const driver = await remote({
  hostname: "127.0.0.1",
  port: 4723,
  path: "/",
  logLevel: "error",
  capabilities,
});

try {
  await driver.$("~Bodega Control Pro").waitForDisplayed({ timeout: 20000 });

  await caso("CP-M04 muestra la pantalla de login", async () => {
    await driver.$("~Bodega Control Pro").waitForDisplayed();
    await driver.$("~App de repartidor").waitForDisplayed();
    await driver.$(campoCorreo).waitForDisplayed();
    await driver.$(campoClave).waitForDisplayed();
    await driver.$("~Ingresar").waitForDisplayed();
    await driver.saveScreenshot("docs/evidencia/movil-login.png");
  });

  await caso("CP-M05 muestra errores de validacion con campos vacios", async () => {
    await reiniciarApp(driver);
    await driver.$("~Ingresar").click();
    await driver.pause(1500);
    const textos = (await textosVisibles(driver)).join(" | ");
    afirmar(textos.includes("Debe ser un correo válido"), "No aparece el mensaje de correo invalido");
    afirmar(textos.includes("La contraseña es obligatoria"), "No aparece el mensaje de contraseña obligatoria");
    await driver.saveScreenshot("docs/evidencia/movil-campos-vacios.png");
  });

  await caso("CP-M06 rechaza credenciales invalidas con el mensaje del servidor", async () => {
    await reiniciarApp(driver);
    await escribirLogin(driver, "no.existe@test.com", "ClaveIncorrecta1");
    const escrito = await driver.$(campoCorreo).getText();
    afirmar(escrito.includes("no.existe@test.com"), "El correo no quedo escrito en el campo: " + escrito);
    await driver.$("~Ingresar").click();
    await driver.$(porTexto("Credenciales inválidas")).waitForDisplayed({
      timeout: 40000,
      timeoutMsg: "No aparecio el mensaje 'Credenciales inválidas'",
    });
    await driver.$("~Ingresar").waitForDisplayed();
    await driver.saveScreenshot("docs/evidencia/movil-credenciales-invalidas.png");
  });

  await caso("CP-M07 inicia sesion con un repartidor valido", async () => {
    await reiniciarApp(driver);
    await escribirLogin(driver, credenciales.email, credenciales.password);
    await driver.$("~Ingresar").click();
    await driver.$(porTexto("Mis Entregas")).waitForDisplayed({
      timeout: 40000,
      timeoutMsg: "No aparecio la pantalla 'Mis Entregas' tras 40 s",
    });
    await driver.$(porTexto("Cerrar sesión")).waitForDisplayed();
    await driver.saveScreenshot("docs/evidencia/movil-login-valido.png");
  });

  await caso("CP-M08 cierra sesion y vuelve al login", async () => {
    // continua desde la sesion iniciada en CP-M07
    await driver.$(porTexto("Cerrar sesión")).click();
    await driver.$("~Ingresar").waitForDisplayed({
      timeout: 15000,
      timeoutMsg: "No volvio a la pantalla de login",
    });
    await driver.$("~Bodega Control Pro").waitForDisplayed();
    await driver.saveScreenshot("docs/evidencia/movil-cerrar-sesion.png");
  });
} finally {
  await driver.deleteSession();
}

console.log("\n=== Resultados Appium - BodegaControl movil ===");
resultados.forEach((r) => console.log(r));
process.exit(resultados.some((r) => r.startsWith("FALLA")) ? 1 : 0);
