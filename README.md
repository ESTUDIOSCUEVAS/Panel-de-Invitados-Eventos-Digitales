# Panel de invitados · Eventos Digitales MX

Versión 2 basada en el panel existente. Un panel para los eventos; consulta la URL asignada en el evento y conserva los enlaces al editar nombres, pases o teléfonos.

## Instalación
1. Ejecuta primero el archivo privado Janely-Conexion-Supabase.sql, entregado por separado, en el proyecto existente de Supabase.
2. Actualiza el repositorio del panel con los archivos de este ZIP, en su raíz. No subir el SQL ni archivos privados de invitados.
3. Ingresa con código XV-JANELY y la contraseña del usuario xv-janely@eventosdigitales.mx creado en Authentication.
4. El panel usa el mismo Supabase. NADIA-JOHAN conserva su URL anterior.
5. Para eventos nuevos, registra su URL HTTPS en la columna public.eventos.url_invitacion. El panel no contiene direcciones de eventos fijas; lee la URL de cada evento.
6. Para crear una invitación solo se requiere nombre y cantidad de pases; el teléfono no se solicita. Los teléfonos existentes se conservan, pero no se solicitan ni al crear ni al editar. Opcionalmente, abre el apartado de integrantes y completa los nombres correspondientes a los pases; se guardan junto con la invitación.

## Funcionalidad
- Consulta y creación por propietario autenticado, mediante funciones SQL con validación de permisos.
- Editar nombre, teléfono y pases; el enlace único no cambia. No permite reducir pases por debajo de los confirmados.
- Copiar, abrir y compartir enlace de WhatsApp correspondiente al evento.
- Actualización manual y automática cada 20 segundos en pantalla activa.
- El botón de salir funciona también desde móvil.
- Las confirmaciones parciales aparecen en Confirmados con su etiqueta; Pendientes muestra solo invitaciones sin respuesta.
- En Editar invitación se puede eliminar una invitación con confirmación explícita. Se eliminan su enlace, integrantes y respuestas. Si ya ejecutaste el SQL de conexión previo a este cambio, ejecuta también EDMX-Eliminar-Invitacion.sql.

La clave de navegador es publishable, no una llave service_role. Mantén RLS y las políticas de acceso del proyecto activas.
