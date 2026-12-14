# MAKD Shop · tienda
Tienda en línea en español. Catálogo comercial de solo lectura, variantes por talla/color y bolsa para preparar un pedido. No cobra, no registra ventas y no reserva existencias.

## Ejecutar
Node 22 o posterior: `npm ci`, `npm test`, `npm start`. El servidor también puede ejecutarse en un servicio web Render; el adaptador `api/` conserva la compatibilidad con Vercel.

Variables de servidor: `NEXOSS_STOREFRONT_TOKEN` (credencial exclusiva de lectura) y opcionalmente `MAKD_PUBLIC_WHATSAPP` (formato 58 seguido de diez dígitos, solo luego de verificar que es el número comercial). Nunca publicar la credencial. Sin WhatsApp, la bolsa permite copiar el pedido; no lo envía. Sin conexión al catálogo, la página muestra el estado real y no carga datos de ejemplo.
