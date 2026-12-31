# Blockworks: contexto (adjuntá este archivo + el que haya que cambiar)
Web gratis de portfolios para developers de Minecraft. Inspiración: roport.lol. Estilo clean, claro/oscuro, sin colores futuristas.
Stack: Node 20, Express, Mongoose/MongoDB, HTML renderizado en servidor. Render + UptimeRobot.

- server.js: seguridad, sesiones, rutas (registro, perfil, cuenta, admin, reportes), crea el owner
- auth.js: verificación, contraseñas, email, 2FA (obligatorio para el staff)
- legal.js: textos legales
- actualizar.bat: sube a GitHub
- google-apps-script.txt: envío de correos (Render gratis bloquea SMTP)
- models.js: User, Report, Log, lista de especialidades e insignias
- views.js: todas las páginas y textos legales
- public/: style.css, app.js (tema, aviso de cookies, confirmaciones)

Roles: owner > admin > user. Insignias: verificado, partner, fundador.
Seguridad: helmet/CSP, bcrypt 12, CSRF, rate limit, cookie httpOnly, solo URLs https, escape de HTML.

## Deploy
1. Crear cluster en MongoDB Atlas y copiar la URI (permitir las IPs salientes de Render).
2. Subir a GitHub y crear un Web Service en Render: build `npm install`, start `npm start`.
3. Cargar las variables de .env.example.
4. UptimeRobot: monitor HTTP a /health.
Local: `npm install` y `node --env-file=.env server.js` (con NODE_ENV=development).

## Pendiente
Subida de imágenes, reseñas.
Sin probar todavía. Textos legales: borrador a revisar por un profesional.
