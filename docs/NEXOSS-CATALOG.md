# Integración del catálogo MAKD SHOP ↔ NEXOSS

## Estado
El frontend consulta `GET /api/catalog` (gateway serverless). Está implementado en este repositorio pero **no hay conexión activa** hasta configurar y validar un endpoint autenticado y exclusivo de MAKD SHOP en NEXOSS.

## Contrato exigido al backend NEXOSS
NEXOSS debe exponer un endpoint HTTPS de solo lectura, autenticado mediante credencial de servidor (no en el navegador). La empresa/tenant debe derivarse de la credencial y comprobarse en el servidor; nunca confiar en un parámetro de empresa enviado por el navegador.

Respuesta:
```json
{
  "success": true,
  "company": "MAKD SHOP",
  "products": [
    {
      "id": "sku-real",
      "name": "Nombre real",
      "category": "Zapatos",
      "price": 50,
      "stock": 3,
      "image": "https://ejemplo.com/foto.jpg",
      "variants": []
    }
  ]
}
```

La respuesta solo debe incluir productos publicados y disponibles de la empresa autorizada. Los precios deben usar la moneda acordada. La API debe tratar tallas y colores como variantes reales de inventario, no como existencias agregadas engañosas.

## Variables en Vercel (solo servidor)
- `NEXOSS_CATALOG_URL`: URL HTTPS del nuevo endpoint protegido y con aislamiento de empresa, **no** la ruta heredada `/api/catalog/products`.
- `NEXOSS_STOREFRONT_TOKEN`: credencial de alcance mínimo, lectura de catálogo únicamente.

No utilizar `VITE_`, `NEXT_PUBLIC_`, ni exponer estos secretos al navegador.

## Pendientes de validación
1. Inspeccionar las tablas reales, IDs de empresa, permisos y modelo de variantes en la versión desplegada de NEXOSS.
2. Implementar endpoint de catálogo aislado por tenant en rama de trabajo de NEXOSS; pruebas de acceso cruzado y sin credenciales.
3. Desplegarlo tras revisión y configurar variables en Vercel.
4. Verificar stock real, tallas, fotos, precios y fallos de conexión.
5. Checkout y reserva/descuento transaccional de inventario son una fase posterior. El carrito actual no confirma ventas.

**Seguridad:** no conectar Neon desde el navegador, no publicar DATABASE_URL ni claves, no modificar producción durante la preparación.
