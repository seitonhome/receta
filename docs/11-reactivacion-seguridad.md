# Reactivación segura (después de la auditoría del 2026-12-02)

Producción está pausada a propósito. Este documento dice qué hacer, **en este orden**, el día que se reactive. Nada de esto se aplicó todavía en el Supabase real ni en Vercel.

## 0. Antes de empezar

1. GitHub: el repo `seitonhome/receta` debe estar en **privado** (Settings → General → Danger Zone → Change visibility). Era público y trae las 100 recetas.
2. Supabase → Database → Backups: confirma que hay un respaldo reciente (o descarga `purchases` como CSV desde Table Editor). El paso 2 de abajo limpia `raw_payload` y no se puede deshacer.

## 1. ¿Se filtró el `hottok`? (consulta de solo lectura)

En Supabase → SQL Editor:

```sql
select count(*) as filas_con_hottok
from public.purchases
where raw_payload ? 'hottok';
```

- Si da **0**: el secreto nunca quedó guardado. Igual conviene cambiarlo (paso 4), pero no es urgente.
- Si da **más de 0**: cualquiera de esos compradores pudo leer el secreto. **Cambia el hottok sí o sí** (paso 4) y revisa compras sospechosas:

```sql
select buyer_email, hotmart_transaction_id, status, purchased_at
from public.purchases
order by purchased_at desc;
```

Compara la lista con las ventas de Hotmart (Mis ventas). Una transacción que no exista en Hotmart es un acceso fabricado: márcala como `cancelled` desde `/admin`.

## 2. Migraciones, en orden

Correr cada archivo completo en Supabase → SQL Editor, uno por uno, y verificar que diga "Success":

| Orden | Archivo | Qué hace |
|---|---|---|
| 1 | `supabase/migrations/0004_purchases_hardening.sql` | Estado `disputed`; el comprador solo lee 6 columnas de `purchases` (ya no `raw_payload`); limpia el `hottok` y los datos de más guardados en `raw_payload`; nadie puede editar `profiles` (ni `role`). |
| 2 | `supabase/migrations/0005_otp_rate_limit_ip.sql` | Límite de códigos por correo (3 cada 10 min) y por IP (10 por hora) en una sola función atómica, y limpieza automática de `otp_requests` (24 h). **Sin esta función nadie puede pedir código**: aplícala antes de desplegar. |

(0001 a 0003 ya deberían estar aplicadas. Si el proyecto es nuevo, córrelas antes, en orden.)

Comprobación después de 0004:

```sql
select count(*) from public.purchases where raw_payload ? 'hottok';   -- debe dar 0
select grantee, column_name from information_schema.column_privileges
where table_name = 'purchases' and grantee = 'authenticated';         -- 6 columnas
select has_function_privilege('anon', 'public.register_otp_request(text,text,int,interval,int,interval)', 'execute');  -- false
```

## 3. Variables de entorno en Vercel (Production)

| Variable | Valor | Nota |
|---|---|---|
| `HOTMART_HOTTOK` | el hottok **nuevo** (paso 4) | Solo servidor. Sin ella el webhook rechaza todo. |
| `HOTMART_PRODUCT_ID` | id numérico del producto en Hotmart | Sin ella el webhook responde 500 y Hotmart reintenta. |
| `ADMIN_EMAILS` | correos de admin separados por coma | Solo servidor. Vacía = nadie entra a `/admin`. Ya no están en el código. |
| `SUPPORT_EMAIL` | correo de soporte (ideal: del dominio) | Obligatoria: sin ella el build de producción falla. |
| `NEXT_PUBLIC_SITE_URL` | `https://<dominio>` sin barra final | Obligatoria y https: si falta o es localhost, el build de producción falla. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` | llaves de Cloudflare Turnstile | Opcionales; las dos o ninguna. |
| `NEXT_PUBLIC_META_PIXEL_ID` | id del píxel | Opcional. Ahora solo se carga si el visitante acepta el aviso de cookies. |

Las de antes siguen igual (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_HOTMART_URL`).

## 4. Cambiar el hottok en Hotmart

1. Hotmart → Herramientas → Webhook (API y notificaciones) → tu configuración → generar un hottok nuevo.
2. Copiarlo en Vercel (`HOTMART_HOTTOK`) y volver a desplegar **antes** de guardar el cambio en Hotmart, para no perder eventos entre medio. (Si Hotmart no deja tener los dos a la vez, hazlo en un horario sin ventas: los eventos rechazados con 401 Hotmart los reintenta.)
3. Revisa que el webhook esté limitado a **este producto**.
4. Envía un evento de prueba desde Hotmart y mira el log de Vercel: debe responder 200. El código acepta el hottok tanto en la cabecera `X-HOTMART-HOTTOK` como en el cuerpo.
5. Prueba real: compra de prueba → acceso; reembolso desde Hotmart → el acceso se quita y un `APPROVED` repetido no lo devuelve.

## 5. Después del despliegue

1. `/admin` con un correo de `ADMIN_EMAILS`: debe abrir el panel (antes daba 404). Con otro correo: "No autorizado".
2. Login: pedir código 4 veces seguidas con el mismo correo: la cuarta debe decir que esperes. Los mensajes salen en el idioma de la página.
3. Cabeceras: `curl -sI https://<dominio>/es` debe mostrar `Strict-Transport-Security`, `X-Frame-Options: DENY`, `Content-Security-Policy-Report-Only` y no `X-Powered-By`.
4. CSP: tras una semana sin bloqueos legítimos en la consola, cambiar en `next.config.ts` la clave `Content-Security-Policy-Report-Only` por `Content-Security-Policy`.
5. Search Console: enviar `https://<dominio>/sitemap.xml`.
6. Supabase → Authentication → Providers → Email: caducidad del código ≤ 600 s; Rate Limits: revisar *Emails sent* y *Token verifications*.
