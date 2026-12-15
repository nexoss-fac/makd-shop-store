# MAKD Shop y NEXOSS

El servidor consulta el servicio NEXOSS por HTTPS con una credencial privada de lectura, ligada al tenant MAKD Shop. El navegador utiliza los endpoints del mismo sitio `/api/catalog` y `/api/image`; no recibe la credencial ni datos contables. El destino de las consultas está fijado al servicio oficial.

Solo se muestra mercancía con unidades disponibles y precio positivo. Cada variante mantiene talla, color, precio y disponibilidad. Las imágenes ya guardadas en NEXOSS se solicitan individualmente. No se vuelcan fotos como base64 en el catálogo.

Render: build `npm ci && npm test`; start `npm start`; health `/health`. Las variables se configuran en el servicio, no en el repositorio. Vercel: se conserva el proxy `api/` original.

La bolsa verifica precio y cantidad al preparar el pedido y avisa si hubo cambios. No reserva el producto, no cobra ni crea facturas. Pago Móvil o Cashea se confirman con la tienda fuera de la web hasta implementar el cobro con un flujo verificable.
