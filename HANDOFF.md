# HANDOFF — Web Asociación PIEL

Para quien sigue el proyecto y la **migración a Azure App Service**.
Estado al 30/11/2026.

> **Regla de la migración:** el sitio va a vivir en el Azure de PIEL. `NEXT_PUBLIC_SITE_URL`
> y el webhook de Mercado Pago tienen que apuntar a la **URL final de Azure**, no a
> `web-piel.vercel.app`. **No se configura nada en Vercel.**

---

## 1. Qué es

Next.js 15.5 (App Router) + TypeScript + Tailwind. Además del sitio público tiene:

- **API routes**: contacto, newsletter, donaciones (checkout + webhook de Mercado Pago) y
  el panel.
- **Panel de administración** en `/panel` (login propio, protegido por `src/middleware.ts`):
  edita equipo, premios, prensa, logos, coberturas e historias, y muestra las donaciones.
- **Contenido en archivos**: los textos viven en `src/lib/content/*.ts`, no en el JSX.

Documentación del repo:

| Archivo | Qué tiene |
|---|---|
| `HANDOFF.md` | Esto: infraestructura y paso a paso de la puesta en línea |
| `MERCADOPAGO-PIEL.md` | Donaciones: cómo funcionan y pruebas |
| `PANEL-PIEL.md` | Cómo se usa el panel |
| `PENDIENTES-PIEL.md` | Todo lo que depende de PIEL (textos, fotos, datos, confirmaciones) |
| `CONTENIDO-FUENTE-PIEL.md` | Texto original que entregó PIEL |
| `SISTEMA-DISEÑO-PIEL.md` | Sistema de diseño |
| `.env.local.example` | Variables de entorno, sin valores |
| `.github/workflows/deploy-azure.yml` | Compila y despliega al App Service en cada push a `main` |

---

## 2. Arquitectura en Azure

Todo en la suscripción **Microsoft Azure Sponsorship** de PIEL (crédito anual de la
donación de Microsoft para ONGs), región **Brazil South**.

| Grupo de recursos | Qué hay | Estado |
|---|---|---|
| `rg-web-piel` | Sitio nuevo: App Service, base de donantes y almacenamiento del panel | **A crear** (sección 4) |
| `dns` | Zona DNS `asociacion-piel.org.ar` (también tiene el mail de Microsoft 365) | Existe |
| `fundapiel` | Sitio viejo: App Service `fundapiel` (Windows/IIS), 2 certificados pagos, 2 almacenes de claves | A dar de baja (sección 7) |
| `PaginaWeb` | Plan de App Service `Servidor` donde corre el sitio viejo. **≈ USD 169/mes**: casi todo el crédito anual | A dar de baja (sección 7) |

| Pieza | Servicio | Costo aprox. |
|---|---|---|
| Sitio | App Service **Linux B1**, Node 22, build `standalone` | USD 13–15/mes |
| Donantes | **Azure Database for PostgreSQL**, servidor flexible **B1ms** | USD 15–20/mes |
| Contenido e imágenes del panel | **Storage Account** (Blob), contenedor `panel` | < USD 1/mes |
| HTTPS | Certificado administrado de App Service | Gratis |

En el código:

- **Base:** `src/lib/donaciones/db.ts`, driver `pg`. Las tablas (`donaciones` y
  `suscripciones`) se crean solas la primera vez; no hay migraciones.
- **Panel:** `src/lib/admin/azureBlob.ts` + `store.ts` (un JSON por sección) y
  `src/app/api/panel/upload/route.ts` (imágenes). `next.config.ts` permite imágenes de
  `**.blob.core.windows.net`.
- **Build:** `output: "standalone"`. El workflow compila en GitHub, copia `public/` y
  `.next/static/` al paquete y lo sube; el App Service solo ejecuta `node server.js`.

---

## 3. Variables de entorno

Nombres exactos. Se cargan en **App Service → Configuración → Variables de entorno**.
Para desarrollo local, en `.env.local` (está en `.gitignore`). **Ningún valor real va al repo.**

| Variable | Obligatoria | Qué es | Si falta |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Sí | URL final, sin barra final. **También va en GitHub** (sección 5): se incrusta al compilar | MP manda la vuelta y los avisos a otro lado; metadatos, sitemap y robots quedan mal |
| `MP_ACCESS_TOKEN` | Sí | Access Token de **producción** de la aplicación de MP de PIEL (`APP_USR-…`). Secreto | Donar muestra un aviso en vez del formulario |
| `MP_WEBHOOK_SECRET` | Sí | Clave secreta del webhook de MP (sección 6). Secreto | El webhook rechaza todo con 401: nada se confirma |
| `DATABASE_URL` | Sí | `postgresql://USUARIO:CONTRASEÑA@SERVIDOR.postgres.database.azure.com:5432/donaciones`, **sin** `?sslmode` (el código ya fuerza TLS). Caracteres especiales de la contraseña codificados (`@` → `%40`, `#` → `%23`, `/` → `%2F`). Secreto | Se cobra igual, pero no se registra en el panel |
| `AZURE_STORAGE_CONNECTION_STRING` | Sí | Storage Account → Claves de acceso → Cadena de conexión. Secreto | El sitio se ve con el contenido del código, pero el panel no puede guardar ni subir fotos |
| `AZURE_STORAGE_CONTAINER` | No | Contenedor del panel. Por defecto `panel` | — |
| `ADMIN_USER` | Sí | Usuario del panel | No se puede entrar al panel |
| `ADMIN_PASSWORD` | Sí | Contraseña del panel. Secreto | Ídem |
| `ADMIN_SESSION_SECRET` | Sí | Firma de la cookie de sesión, 16+ caracteres (`openssl rand -base64 32`). Secreto | Ídem |
| `HOSTNAME` | Sí | `0.0.0.0`. El servidor standalone escucha en esa dirección | El sitio puede no responder |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | Sí | `false`. El paquete llega compilado | Azure intenta compilar y falla |
| `RESEND_API_KEY` | Para contacto | Envío del formulario de contacto | El formulario responde "no está configurado" |
| `MAILERLITE_API_KEY` | Para newsletter | Suscripción al newsletter | El newsletter responde con error |
| `MAILERLITE_GROUP_ID` | Para newsletter | Grupo de MailerLite | Ídem |

`PORT` no se carga: la define App Service.

**No hacen falta:** `MP_PUBLIC_KEY` (el pago se arma en el servidor) ni
`GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_PRIVATE_KEY` / `GOOGLE_SPREADSHEET_ID` (restos de
una versión vieja; `src/lib/googleSheets.ts` no se importa en ningún lado).

---

## 4. Paso a paso: crear los recursos en `rg-web-piel`

Entrar al portal con el directorio de PIEL:
`https://portal.azure.com/e44a68d2-f9c7-4608-b098-dfff41bd389b`. Hace falta el rol
**Colaborador** sobre `rg-web-piel`. En todo lo que se crea: grupo **`rg-web-piel`**,
región **Brazil South**.

Guardar cada contraseña y cadena de conexión en un gestor de contraseñas, no en el repo
ni en chats.

### 4.1. Base de donantes (PostgreSQL)

1. Buscar **"Azure Database for PostgreSQL"** → **Crear** → **Servidor flexible**.
2. **Datos básicos:**
   - Nombre del servidor: `piel-donaciones` (si está tomado, agregar un sufijo).
   - Versión de PostgreSQL: la más nueva que ofrezca (16 o 17).
   - Tipo de carga de trabajo: **Desarrollo**.
   - **Configurar servidor** → Nivel **Ampliable (Burstable)**, tamaño **B1ms**,
     almacenamiento **32 GiB**, sin escalado automático → Guardar.
   - Alta disponibilidad: **deshabilitada**.
   - Autenticación: **solo autenticación de PostgreSQL**. Usuario: `pieladmin`.
     Contraseña larga, generada.
3. **Redes:** Acceso público. Marcar **"Permitir acceso público desde cualquier servicio
   de Azure dentro de Azure a este servidor"**. Si se va a conectar desde una PC, agregar
   también su IP.
4. **Revisar y crear** → **Crear** (tarda 5–10 minutos).
5. Ya creado: **Bases de datos** → **Agregar** → nombre `donaciones` → Guardar.
6. Armar `DATABASE_URL`:
   `postgresql://pieladmin:CONTRASEÑA@piel-donaciones.postgres.database.azure.com:5432/donaciones`

> Más cerrado (opcional, después de crear el App Service): sacar el permiso "cualquier
> servicio de Azure" y agregar como reglas de firewall las **direcciones IP de salida**
> del App Service (App Service → Propiedades).

### 4.2. Almacenamiento del panel (Storage Account)

1. Buscar **"Cuentas de almacenamiento"** → **Crear**.
2. **Datos básicos:**
   - Nombre: `pielpanel` + algo único, solo minúsculas y números (ej. `pielpanelweb`).
   - Rendimiento: **Estándar**. Redundancia: **LRS**.
3. **Opciones avanzadas:** marcar **"Permitir habilitar el acceso anónimo en contenedores
   individuales"**. Sin esto, las fotos subidas desde el panel no se ven en el sitio.
4. **Revisar y crear** → **Crear**.
5. Ya creada: **Almacenamiento de datos → Contenedores** → **+ Contenedor**:
   - Nombre: `panel`.
   - Nivel de acceso anónimo: **Blob (acceso de lectura anónimo solo para blobs)**.
6. **Seguridad y redes → Claves de acceso** → **key1 → Cadena de conexión → Mostrar →
   copiar**. Es `AZURE_STORAGE_CONNECTION_STRING`.

### 4.3. App Service (el sitio)

1. Buscar **"App Services"** → **Crear** → **Aplicación web**.
2. **Datos básicos:**
   - Nombre: `piel-web` (si está tomado, agregar un sufijo). La URL de prueba es la que
     muestra debajo del nombre.
   - Publicar: **Código**. Pila del entorno de ejecución: **Node 22 LTS**. Sistema
     operativo: **Linux**.
   - Plan de Linux: **Crear nuevo** → `plan-web-piel`. Plan de precios: **Básico B1**.
3. **Implementación:** implementación continua **deshabilitada** (despliega el workflow de
   GitHub, sección 5).
4. **Supervisión:** Application Insights **No** (genera costo; se puede activar después).
5. **Revisar y crear** → **Crear**.
6. Ya creado, en **Configuración → Configuración general**:
   - Comando de inicio: `node server.js`
   - **Credenciales de publicación de autenticación básica de SCM: Activado** (sin esto
     no se puede descargar el perfil de publicación que usa GitHub).
   - **Siempre activado: Activado**.
   - **Solo HTTPS: Activado**.
   - Guardar.
7. **Configuración → Variables de entorno** → cargar todas las de la sección 3 (para
   empezar, `NEXT_PUBLIC_SITE_URL` = la URL de prueba `https://….azurewebsites.net`) →
   **Aplicar**.
8. **Información general → Descargar perfil de publicación**. Es un archivo `.PublishSettings`
   con credenciales: no subirlo al repo; se usa en el paso 5.

---

## 5. Paso a paso: desplegar desde GitHub

El workflow `.github/workflows/deploy-azure.yml` corre en cada push a `main` (y a mano desde
**Actions → Deploy a Azure → Run workflow**). Mientras falte `AZURE_WEBAPP_NAME`, no hace nada.

Hace falta permiso de **administrador del repo** en GitHub para cargar esto:

1. GitHub → el repo → **Settings → Secrets and variables → Actions**.
2. Pestaña **Secrets** → **New repository secret**:
   - `AZURE_WEBAPP_PUBLISH_PROFILE` = el contenido completo del `.PublishSettings`.
3. Pestaña **Variables** → **New repository variable**:
   - `AZURE_WEBAPP_NAME` = nombre del App Service (ej. `piel-web`).
   - `NEXT_PUBLIC_SITE_URL` = la misma URL que en el App Service.
   - `NEXT_PUBLIC_META_PIXEL_ID` = opcional.
4. **Actions → Deploy a Azure → Run workflow** (o un push a `main`). Tarda 3–5 minutos.
5. Abrir la URL de prueba. El primer arranque puede tardar unos segundos.

**Probar en la URL de prueba antes de tocar las DNS:**

- [ ] Las páginas cargan, con imágenes.
- [ ] `/panel`: login, editar una sección, guardar, y ver el cambio en el sitio.
- [ ] `/panel` → subir una foto: se ve en el sitio.
- [ ] `/panel/donaciones` abre sin el aviso de "falta conectar la base".
- [ ] Donación de prueba completa (sección 6).

Si algo falla: App Service → **Supervisión → Secuencia de registro** (logs en vivo).

---

## 6. Mercado Pago: webhook y prueba

En [mercadopago.com.ar/developers](https://www.mercadopago.com.ar/developers) → **Tus
integraciones** → la aplicación de PIEL → **Webhooks** → *Configurar notificaciones*
(modo **producción**):

- **URL:** `https://URL-FINAL/api/donations/webhook`
- **Eventos:**
  - **Pagos** (`payment`): cada cobro.
  - **Planes y suscripciones** (`subscription_preapproval` y
    `subscription_authorized_payment`): alta, pausa y baja de cada aporte mensual, y cada
    cobro del mes.
- Al guardar, MP muestra la **clave secreta** → `MP_WEBHOOK_SECRET`.

Las suscripciones no aceptan una URL de aviso propia: los avisos van **siempre** al
webhook de la aplicación. Cuando la URL cambie (de `azurewebsites.net` al dominio), hay
que actualizar el webhook en MP **y** `NEXT_PUBLIC_SITE_URL` (en el App Service y en
GitHub) y **volver a desplegar**.

**Prueba de punta a punta:**

1. Entrar a `/se-parte/donar` desde **otra cuenta de Mercado Pago** (MP no deja que la
   cuenta de PIEL se pague a sí misma).
2. Elegir $3.000 y 6 meses, autorizar en MP.
3. En `/panel/donaciones`: la suscripción aparece **activa**, con "6 meses · hasta el …", y
   su primer cobro en la tabla de donaciones, una sola vez.
4. Cancelarla desde la cuenta que donó: pasa a **cancelada**, el cobro queda registrado.
5. Devolver el cobro de prueba desde el panel de MP.

Si algo no aparece: logs del App Service (`[donaciones]`) y, en MP, el historial de
notificaciones del webhook (401 = el secreto no coincide).

Pendiente de ver en la prueba: qué estado manda MP cuando una suscripción **llega a su
fecha de fin** (hoy un estado desconocido se muestra como "pendiente"; si es uno nuevo,
sumarlo en `mapearEstadoSuscripcion`, en `src/lib/donaciones/mercadopago.ts`).

---

## 7. Paso a paso: dominio y baja del sitio viejo

Hacerlo **recién cuando la URL de prueba funcione** y con una fecha acordada con PIEL: en
cuanto cambian las DNS, el sitio viejo deja de verse.

**Un día antes:** zona DNS → registro `www` → TTL **300**. Sacar captura de todos los
registros de la zona como respaldo.

**No tocar nunca:** `MX`, `autodiscover`, los `TXT` de SPF y de verificación de Microsoft,
`selector1._domainkey` / `selector2._domainkey` (DKIM), `NS`, `SOA`. Son del mail.

### 7.1. Dominio raíz (`asociacion-piel.org.ar`)

1. App Service → **Configuración → Dominios personalizados** → **Agregar dominio
   personalizado**:
   - Proveedor de dominio: **Todos los demás servicios de dominio**.
   - Certificado TLS/SSL: **Certificado administrado de App Service**. Tipo: **SNI SSL**.
   - Dominio: `asociacion-piel.org.ar`.
2. Azure muestra dos registros: un **A** (con una IP) y un **TXT `asuid`** (con un ID).
3. En otra pestaña: grupo `dns` → zona `asociacion-piel.org.ar` → **Registros**:
   - **Agregar** → Nombre `asuid`, tipo **TXT**, valor = el ID.
   - Abrir el **A** de `@` → reemplazar `23.97.96.32` por la IP nueva → Guardar.
4. Volver al App Service → **Validar** → **Agregar**. El certificado tarda unos minutos.

### 7.2. `www`

1. **Agregar dominio personalizado** de nuevo, con `www.asociacion-piel.org.ar`.
2. Azure pide un **CNAME** y un **TXT `asuid.www`**.
3. En la zona DNS:
   - **Agregar** → Nombre `asuid.www`, tipo **TXT**, valor = el ID.
   - **Eliminar** el registro **A** de `www` y **agregar** un **CNAME** `www` →
     `<nombre-del-app>.azurewebsites.net` (lo que indique Azure).
4. **Validar** → **Agregar**.

### 7.3. Pasar todo a la URL final

1. `NEXT_PUBLIC_SITE_URL` = `https://asociacion-piel.org.ar` en el **App Service** y en la
   **variable de GitHub**.
2. **Run workflow** para recompilar.
3. Actualizar la URL del **webhook de Mercado Pago**.
4. Probar el sitio en el dominio, con `https` y con `www`.

### 7.4. Baja del sitio viejo (lo hace PIEL)

Dejarlo prendido **1–2 semanas** como respaldo. Después, alguien con permisos sobre esos
grupos (el rol del equipo web solo es Lector ahí):

1. Grupo `fundapiel` → App Service **`fundapiel`** → **Eliminar**.
2. Grupo `PaginaWeb` → plan **`Servidor`** → **Eliminar**. Este es el que cuesta
   ≈ USD 169/mes.
3. Certificados de App Service **`asociacion-piel`** y **`CERTIF2024`** → desactivar la
   **renovación automática** (y eliminarlos al vencer). El sitio nuevo usa el certificado
   gratuito.
4. Revisar en **Administración de costos** que el gasto mensual bajó.

---

## 8. Otros pendientes técnicos

- **Botón "Donar online" del hub Sé parte:** depende de `ONLINE_PAYMENTS_ENABLED = false`
  en `src/components/sections/DonateBand.tsx`. Ponerlo en `true` cuando MP esté andando.
- **Remitente del formulario de contacto:** `web@asociacion-piel.org.ar` en
  `src/app/api/contacto/route.ts`; hay que verificar el dominio en Resend (registros DNS
  que se cargan en la misma zona).
- **Meta Pixel** (`src/components/analytics/`): va en el layout del sitio público (no en
  el panel) y solo en builds de producción. Verificarlo en Azure con la extensión *Meta
  Pixel Helper* o en *Events Manager → Probar eventos*.
- **Contenido guardado desde el panel:** si una sección se guarda alguna vez desde el
  panel, desde ahí manda lo guardado y no el código. Ver `PENDIENTES-PIEL.md`, sección 5.

### Lado PIEL (no bloquea el deploy)

Detalle en `PENDIENTES-PIEL.md`: donación única sí/no, duraciones, planes PADRINAZGO,
correo para la baja del aporte mensual, datos bancarios y número de WhatsApp.
