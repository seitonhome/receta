# Decisiones (formato ADR corto)

## 2026-12-02 · Correcciones de la auditoría (seguridad, QA, SEO, idiomas)

### D1. El webhook de Hotmart controla las transiciones
- **Decisión:** reembolso, contracargo y cancelación son finales: un `APPROVED` tardío o repetido no devuelve el acceso; solo el admin puede. `PROTESTED`/`BLOCKED` pasan a un estado nuevo `disputed`, que quita el acceso pero se puede revertir con un `APPROVED` (disputa ganada).
- **Por qué:** el `upsert` anterior sobrescribía el estado y devolvía el acceso tras un reembolso.
- **Supuesto sin verificar:** nombres exactos de campos y estados del payload real de Hotmart. Se aceptan 2.0 (`data.buyer/purchase/product`, `X-HOTMART-HOTTOK`) y 1.0 (plano, `hottok` en el cuerpo). Confirmar con un evento de prueba (docs/11).

### D2. Límite de peticiones del login falla cerrado
- Si la función SQL `register_otp_request` no responde, no se envía el código. Preferimos un login que haya que reintentar a correos ilimitados. Requiere la migración 0005 aplicada **antes** del despliegue.

### D3. Fotos de recetas: WebP pregenerado y `srcset`, sin `next/image`
- Se generan 600 y 1200 px (4:3) con `npm run images:optimize`. Evita el optimizador de imágenes (costo en Vercel y fuente de los avisos de seguridad de Next) y deja el respaldo del degradado si falta una foto. Los PNG originales quedan en `content/recipe-photos-src/` (no se sirven).

### D4. `/recetas` sin compra redirige a la landing
- Antes duplicaba la landing. El índice y las fichas son `noindex`; no hay JSON-LD `Recipe` porque expondría contenido pago.

### D5. Terracota oscurecido a `#9e4f2c`
- Corrección puntual de contraste (AA) sin rediseño. El rediseño visual (`diseno.md`) es otra fase.

## Pendiente: decisiones de Cesar

| Tema | Estado | Qué hace falta |
|---|---|---|
| **Precio y oferta** | Sin tocar. La web muestra `$49 USD` (fase "regular": las dos fechas de `src/lib/launch-offer.ts` vencieron el 7-oct y el 6-nov). El último commit habla de $12. | Decidir el precio real, ponerlo igual en Hotmart y en `launch-offer.ts`. El JSON-LD toma el mismo valor que la página. |
| **Quién firma** (responsable del tratamiento) | La política dice "Comidas que te Cuidan" como responsable. | Nombre o razón social y NIT/cédula del responsable, y dirección de contacto, para completarla (Ley 1581 art. 13 del Decreto 1377). |
| **Correo de soporte** | Se lee de `SUPPORT_EMAIL` (obligatoria en el build de producción). Antes estaba fijo un correo personal de Yahoo en 9 textos. | Crear un correo del dominio (p. ej. `soporte@<dominio>`) y ponerlo en Vercel. |
| **Dominio** | `NEXT_PUBLIC_SITE_URL` sigue en localhost en `.env.local`. | Dominio real en Vercel; el build de producción falla si falta. |
| **Repo público** | Hallazgo C-01 de seguridad. | Pasar `seitonhome/receta` a privado. |
| **Turnstile** | Código listo, sin llaves. | Crear el widget en Cloudflare y poner las dos variables (`.env.example`). |
| **Francés de Francia o de Québec** | Se mantiene "courriel". | Decidir el público francófono. |
