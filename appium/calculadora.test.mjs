import { remote } from "webdriverio";
import assert from "node:assert";

const PKG = "com.sec.android.app.popupcalculator";
const id = (nombre) => `id=${PKG}:id/${nombre}`;

const capabilities = {
  platformName: "Android",
  "appium:automationName": "UiAutomator2",
  "appium:deviceName": "SM-A546E",
  "appium:udid": "R5CW51TER5T",
  "appium:appPackage": PKG,
  "appium:noReset": true,
};

const resultados = [];

async function tocarNumero(driver, numero) {
  // Accessibility id: cada digito tiene content-desc igual al numero
  for (const d of String(numero)) {
    await driver.$(`~${d}`).click();
  }
}

async function probarOperacion(driver, nombre, a, operador, b, esperado) {
  try {
    await driver.$("~Borrar").click();
    await tocarNumero(driver, a);
    await driver.$(id(operador)).click();
    await tocarNumero(driver, b);
    await driver.$(id("calc_keypad_btn_equal")).click();

    await driver.waitUntil(
      async () => {
        const formula = await driver.$(id("calc_edt_formula")).getText();
        const resultado = await driver.$(id("calc_tv_result")).getText();
        return (formula + " " + resultado).includes(String(esperado));
      },
      { timeout: 8000, timeoutMsg: `No aparecio el resultado ${esperado}` }
    );
    assert.ok(true);
    resultados.push(`OK    ${nombre}`);
  } catch (error) {
    resultados.push(`FALLA ${nombre}: ${error.message}`);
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
  await probarOperacion(driver, "CP-M01 7 x 8 = 56", 7, "calc_keypad_btn_mul", 8, 56);
  await probarOperacion(driver, "CP-M02 100 / 4 = 25", 100, "calc_keypad_btn_div", 4, 25);
  await probarOperacion(driver, "CP-M03 250 + 150 = 400", 250, "calc_keypad_btn_add", 150, 400);
  await driver.saveScreenshot("docs/evidencia/calculadora-appium.png");
} finally {
  await driver.deleteSession();
}

console.log("\n=== Resultados Appium ===");
resultados.forEach((r) => console.log(r));
process.exit(resultados.some((r) => r.startsWith("FALLA")) ? 1 : 0);
