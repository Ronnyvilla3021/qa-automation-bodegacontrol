// Muestra los elementos de la pantalla actual del celular (para elegir selectores)
const { execSync } = require("child_process");
const fs = require("fs");
const salida = process.argv[2] || "appium/_ui.xml";
execSync("adb shell uiautomator dump /sdcard/ui.xml", { stdio: "ignore" });
execSync(`adb pull /sdcard/ui.xml ${salida}`, { stdio: "ignore" });
const xml = fs.readFileSync(salida, "utf8");
for (const m of xml.matchAll(/<node [^>]*>/g)) {
  const n = m[0];
  const g = (k) => (n.match(new RegExp(" " + k + '="([^"]*)"')) || [])[1] || "";
  const clase = g("class").split(".").pop();
  const texto = g("text");
  const desc = g("content-desc");
  const hint = g("hint");
  if (texto || desc || hint || clase === "EditText") {
    console.log(`${clase} | text=${texto} | desc=${desc} | hint=${hint} | clickable=${g("clickable")} | ${g("bounds")}`);
  }
}
