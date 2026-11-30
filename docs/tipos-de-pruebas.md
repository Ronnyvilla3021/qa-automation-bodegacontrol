# Tipos de pruebas y pirámide de automatización

## Tipos de pruebas

| Tipo | Qué verifica | Ejemplo en este proyecto |
|------|--------------|--------------------------|
| Funcional | Que cada función haga lo que dice el requisito | CP-W13: crear un cliente y verlo en la tabla |
| Humo (smoke) | Que lo básico funcione, antes de probar a fondo | CP-W01 y CP-W02: el login carga y permite entrar |
| Regresión | Que lo que ya funcionaba siga funcionando tras un cambio | Correr los 22 tests de Cypress y la colección de Newman después de cada cambio |
| Integración | Que las partes del sistema funcionen juntas | Las pruebas de Cypress recorren frontend, API y base de datos |
| API | Que los endpoints respondan bien, con códigos y cuerpos correctos | Colección de Postman con 98 tests y api-auth.cy.js |
| Negativas | Que el sistema rechace entradas inválidas | CP-W03, CP-W05 y CP-A03 |
| Simulación (mock) | Probar el frontend con respuestas falsas de la API | cy.intercept con error 500, demora y datos simulados |

## Pirámide de automatización

| Nivel | Cantidad | Velocidad y costo | Qué se prueba | En este proyecto |
|-------|----------|-------------------|---------------|------------------|
| Base: unitarias | Muchas | Muy rápidas y baratas | Funciones y clases sueltas | Pendiente (Jest en el backend) |
| Medio: API / integración | Varias | Rápidas | Endpoints y reglas de negocio | Postman + Newman (98 tests) |
| Cima: E2E por interfaz | Pocas | Lentas y frágiles | Flujos completos del usuario | Cypress (22 tests) |

La idea de la pirámide: automatizar mucho abajo (rápido y estable) y poco arriba (lento y frágil). Los flujos E2E se reservan para lo más importante del negocio.
