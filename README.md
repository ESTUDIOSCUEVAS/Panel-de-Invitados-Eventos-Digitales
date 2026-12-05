# Panel de invitados · Eventos Digitales MX

Panel web conectado a Supabase para administrar invitaciones personalizadas, pases y confirmaciones.

## Publicar con GitHub Pages

1. Crea un repositorio público vacío en GitHub.
2. Sube **todo el contenido de esta carpeta a la raíz** del repositorio. `index.html` debe quedar directamente en la raíz, no dentro de otra carpeta.
3. En GitHub abre **Settings → Pages**.
4. En **Build and deployment**, selecciona **Deploy from a branch**.
5. Elige la rama **main**, carpeta **/(root)** y presiona **Save**.
6. Espera uno o dos minutos. GitHub mostrará el enlace público del panel.

## Acceso de prueba

- Código del evento: `NADIA-JOHAN`
- Contraseña: la configurada para `nadia-johan@eventosdigitales.mx` en Supabase Authentication.

## Estructura

- `index.html`: interfaz completa y diseño responsivo.
- `app.js`: conexión con Supabase y lógica del panel.
- `logo-eventos-digitales.jpg`: identidad visual.
- `.nojekyll`: evita que GitHub Pages procese los archivos con Jekyll.

## Importante

La clave incluida en `app.js` es la clave **publishable** de Supabase, diseñada para usarse en el navegador. No agregues una `secret key` al repositorio. La seguridad de los datos depende de que las políticas RLS permanezcan activas en Supabase.
