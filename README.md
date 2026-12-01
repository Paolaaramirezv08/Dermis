# Dermis Studio

Sitio público y panel administrativo de demostración.

## Ejecutar
1. Descomprimí la carpeta.
2. Abrí una terminal dentro de `dermis-studio`.
3. Ejecutá `npm install`.
4. Ejecutá `npm start`.
5. Abrí `http://localhost:3000`.

Panel: `http://localhost:3000/admin/`

## Flujo de prueba
- Crear una cuenta lleva al inicio del sitio.
- Para reservar, seleccioná una fecha y un horario.
- Si no iniciaste sesión, aparecen accesos directos para registrarte o iniciar sesión.
- Si te registrás desde ese paso, volvés al inicio; la selección de turno queda guardada y podés volver a Reservas para continuar.
- Si ya iniciaste sesión, podés confirmar el turno. Al finalizar aparece el botón **Listo**, que vuelve al inicio.
- El panel permite consultar/cancelar turnos, ver pacientes, aprobar/eliminar opiniones y editar datos de configuración.
- Para probar el acceso administrativo, registrá primero una cuenta con el correo administrativo acordado y usá esa contraseña de prueba. Ningún otro correo puede entrar al panel.

## Importante: demo, no producción
Esta versión usa `localStorage`: los datos quedan solamente en ese navegador y no se sincronizan entre dispositivos. El acceso de administrador y las contraseñas son únicamente una simulación para probar el flujo; **no es un sistema seguro**. No uses contraseñas reales ni información médica o personal real.

Cuando se conecte Firebase, se debe configurar el correo administrador autorizado en el código/entorno del proyecto y proteger el acceso con Firebase Authentication, un rol de administrador verificado en el servidor o custom claims, y reglas de seguridad de Firestore/Storage. No alcanza con ocultar botones o comparar un correo desde JavaScript.
