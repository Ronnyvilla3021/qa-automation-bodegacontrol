# Reportes de bug - BodegaControl Pro (API)

**Entorno:** backend NestJS local (http://localhost:3000), PostgreSQL local, base `bodegacontrol_qa`.
**Fecha:** 30/11/2026
**Herramientas:** curl, Postman, Newman.

---

## BUG-01 - Cualquier persona sin autenticar puede crear un usuario ADMINISTRADOR

| Campo | Detalle |
|---|---|
| Severidad | Crítica |
| Prioridad | Alta |
| Módulo | Usuarios |
| Endpoint | `POST /usuarios` |

**Pasos para reproducir**

1. Levantar el backend sin iniciar sesión y sin enviar ningún token.
2. Enviar `POST /usuarios` con este cuerpo:

        {"nombre":"Admin QA","email":"admin.qa@test.com","password":"Qa12345!","rol":"ADMINISTRADOR"}

3. Iniciar sesión con ese usuario en `POST /auth/login`.

**Resultado esperado:** `401 Unauthorized` (o `403`). Solo un ADMINISTRADOR autenticado debería poder crear usuarios.

**Resultado actual:** `201 Created`. Se crea el usuario con rol ADMINISTRADOR y el login devuelve un token con acceso total.

**Impacto:** escalada de privilegios. Un atacante anónimo obtiene control administrativo del sistema.

**Evidencia:** `docs/evidencias/bug01-crear-admin-sin-token.txt` y el test automatizado "BUG-01" de la colección (falla mientras exista el defecto).

**Causa probable:** en `usuarios.controller.ts` el método `crear()` no tiene `@UseGuards(JwtAuthGuard, RolesGuard)` ni `@Roles(Rol.ADMINISTRADOR)`, y `CreateUsuarioDto` permite elegir el rol.

**Sugerencia:** proteger el endpoint con `JwtAuthGuard` y `RolesGuard` para el rol ADMINISTRADOR. Para crear el primer administrador, usar un seed o script de arranque.

---

## BUG-02 - PATCH /clientes/:id exige el nombre aunque solo se cambie otro campo

| Campo | Detalle |
|---|---|
| Severidad | Baja |
| Prioridad | Media |
| Módulo | Clientes |
| Endpoint | `PATCH /clientes/:id` |

**Pasos para reproducir**

1. Iniciar sesión como administrador y obtener el token.
2. Enviar `PATCH /clientes/1` con el token y este cuerpo:

        {"telefono":"0991111111"}

**Resultado esperado:** `200 OK` con el teléfono actualizado. Un PATCH debe permitir actualizar solo algunos campos.

**Resultado actual:** `400 Bad Request` con el mensaje `El nombre es obligatorio`.

**Evidencia:** `docs/evidencias/bug02-patch-cliente-exige-nombre.txt` y el test automatizado "BUG-02" de la colección.

**Causa probable:** `clientes.controller.ts` recibe `CreateClienteDto` en el método `actualizar()`, y ese DTO marca `nombre` como obligatorio. No existe un `UpdateClienteDto`.

**Sugerencia:** crear `UpdateClienteDto` con `PartialType(CreateClienteDto)` para que todos los campos sean opcionales al editar.
