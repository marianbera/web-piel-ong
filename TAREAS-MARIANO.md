# Tareas para Mariano

Dejadas por Facu el 30/11/2026, después de mergear la migración a Azure.

> **Antes de arrancar:** hacé a Facu **administrador del repo** (GitHub → Settings →
> Collaborators and teams → su usuario → rol **Admin**). Lo necesita para cargar los
> secrets y variables del deploy a Azure (`HANDOFF.md`, sección 5).

## Qué cambió en `main`

- El sitio se publica en **Azure App Service** con GitHub Actions
  (`.github/workflows/deploy-azure.yml`). Paso a paso completo en `HANDOFF.md`.
- **Donaciones:** el driver pasó de Neon a `pg` (Azure Database for PostgreSQL). Las
  consultas en `src/lib/donaciones/db.ts` siguen con la misma sintaxis de template string.
- **Panel:** el contenido y las imágenes van a **Azure Blob Storage**
  (`src/lib/admin/azureBlob.ts`). Ya no se usa `@vercel/blob`. Todo lo nuevo del panel
  tiene que leer y escribir por `src/lib/admin/store.ts`.
- `next.config.ts`: `output: "standalone"` y host de imágenes `**.blob.core.windows.net`.

---

## 1. Panel de administrador: que PIEL gestione el contenido

Objetivo: que los administradores de PIEL cambien estas secciones sin pasar por el código.

### 1.1. Hero del inicio: foto y texto (nuevo)

Hoy está fijo en `heroSlides`, en `src/lib/content/home.ts`.

- [x] Nueva colección `hero` en `src/lib/admin/types.ts` (`COLLECTIONS`) y en `store.ts`,
      con `heroSlides` como semilla.
- [x] Campos por slide: foto (subida con el uploader existente), texto alternativo,
      encuadre (`position`), alineación, título, subtítulo, texto y link del botón.
- [x] Página `/panel/hero` con el mismo patrón que las otras secciones.
- [x] La home lee el hero desde el store. Si una página lee del store, tiene que ser
      dinámica (`export const dynamic = "force-dynamic"`), como las demás.

### 1.2. Diapositivas del hero (nuevo)

- [x] Desde el panel: **agregar, quitar y reordenar** slides, no solo editar las dos que
      hay.
- [x] Validar que siempre quede al menos una slide, y que cada una tenga foto y título.
- [x] Revisar que `Hero.tsx` se vea bien con 1 slide y con 4 o más. (Probado con 1, 2 y 6,
      de 320 a 1440 px. Se corrigió: las flechas pisaban el texto en celular y los textos
      largos se cortaban.)

### 1.3. Prensa (revisar lo que ya existe)

Ya se edita desde `/panel/prensa`: título, medio, fecha, link y tipo (nota o video).

- [x] Sumar **imagen de portada** opcional por nota (hoy los videos usan la miniatura de
      YouTube y las notas no tienen imagen).
- [ ] Probar alta, edición, orden y baja contra Azure Blob, una vez creado el Storage.
      (Probado contra Azurite, el emulador; falta el Storage real.)

### 1.4. Fotos de los médicos (revisar lo que ya existe)

Ya se sube desde `/panel` → Equipo médico.

- [ ] Probar la subida contra Azure Blob: que la foto se vea en `/quienes-somos/equipo`.
      (Probado contra Azurite; falta el Storage real.)
- [x] Faltan 9 retratos (lista en `PENDIENTES-PIEL.md`, sección 4): que PIEL los pueda
      cargar sola, sin ayuda. (El panel lista a quién le falta la foto, y achica y limpia
      la imagen solo. Los 9 retratos los tiene que cargar PIEL.)
- [x] Actualizar `PANEL-PIEL.md` con las secciones nuevas (hero y diapositivas).

---

## 2. Front de donación con Mercado Pago

La lógica del servidor está completa (checkout, suscripciones y webhook). Falta cerrar el
front y probarlo de punta a punta.

- [x] Terminar el front de `/se-parte/donar` (`DonationForm.tsx` y `AmountSelector.tsx`):
      estados de carga y error, mensajes claros y la vuelta desde MP en
      `/se-parte/donar/gracias`.
- [x] Activar el botón **"Donar online"** del hub Sé parte. (Ya no hay interruptor: aparece
      solo cuando está `MP_ACCESS_TOKEN`.)
- [x] **Agregar el alias** (y CBU, CUIT y banco; ya tienen botón "Copiar") en `datosBancarios`, en
      `src/lib/content/donar.ts`. Mientras estén vacíos, el bloque de transferencia no se
      muestra. Los datos los tiene que pasar PIEL (están en la checklist).
- [ ] Ajustar montos, duraciones y donación única cuando PIEL responda
      (`donarContent` y `DONACION_UNICA_HABILITADA`, en el mismo archivo).
- [ ] Prueba completa con otra cuenta de MP, cuando estén el Access Token y el webhook en
      Azure (`HANDOFF.md`, sección 6).

---

Cualquier duda sobre la infraestructura, hablalo con Facu. Cuando termines una tarea,
tachala acá en el mismo PR.
