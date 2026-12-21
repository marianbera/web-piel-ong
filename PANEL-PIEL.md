# Panel de contenido — Asociación PIEL

Panel para que PIEL mantenga por su cuenta el contenido que cambia con el tiempo,
sin depender del equipo de desarrollo.

---

## Cómo se entra

**La URL no está enlazada en ninguna parte del sitio.** No hay botón de "iniciar sesión",
no aparece en el menú ni en el footer, y está bloqueada en `robots.txt` para que no la
indexe Google. Hay que escribirla a mano:

```
https://asociacion-piel.org.ar/panel
```

Pide usuario y contraseña. La sesión dura **8 horas** y después hay que volver a entrar.

### Cambiar la contraseña

Desde **Configuración** (abajo en la barra lateral): se pide la contraseña actual y la
nueva dos veces, de al menos 10 caracteres. La nueva se guarda cifrada (hash scrypt) en
la base de datos, en la tabla `panel_config`, y desde ese momento **`ADMIN_PASSWORD`
deja de valer**. El usuario sigue siendo `ADMIN_USER`.

- Las sesiones que ya estaban abiertas en otras computadoras siguen hasta que vencen
  (8 horas). Para cortarlas antes, cambiar `ADMIN_SESSION_SECRET`.
- **Si alguien se olvida la contraseña nueva:** borrar la fila en la base y vuelve a
  valer la de `ADMIN_PASSWORD`:
  ```sql
  DELETE FROM panel_config WHERE clave = 'admin_password';
  ```
- Si la base no responde, el login avisa y no deja entrar (no vuelve a la contraseña
  vieja por su cuenta).

---

## ⚙️ Puesta en marcha (una sola vez)

El sitio corre en **Azure App Service**. Todo lo que se guarda desde el panel —textos e
imágenes— vive en **Azure Blob Storage**, porque el disco del servidor se borra en cada
despliegue. El paso a paso para crear el almacenamiento y cargar las variables está en
**`HANDOFF.md`** (secciones 3 y 4).

Variables del panel, en **App Service → Configuración → Variables de entorno**:

| Variable | Valor |
|---|---|
| `AZURE_STORAGE_CONNECTION_STRING` | cadena de conexión del Storage Account |
| `AZURE_STORAGE_CONTAINER` | `panel` (opcional: es el valor por defecto) |
| `ADMIN_USER` | el usuario que quieras, por ejemplo `piel` |
| `ADMIN_PASSWORD` | una contraseña larga |
| `ADMIN_SESSION_SECRET` | cadena aleatoria de 16+ caracteres — generala con `openssl rand -base64 32` |

Al aplicar los cambios, el App Service se reinicia solo.

> Cambiar `ADMIN_SESSION_SECRET` cierra todas las sesiones abiertas. Es la forma de
> "echar" a alguien que tuvo acceso.

### Mientras no esté configurado

El sitio **funciona igual**: cada sección muestra el contenido que ya está en el código
(los 22 profesionales, los premios, las obras sociales, las notas y videos de prensa y
los logos de colaboradores del sitio actual). El panel abre y se puede
navegar, pero al intentar guardar avisa que falta configurar el almacenamiento.

---

## Qué se puede editar

| Sección | Qué controla | Dónde se ve |
|---|---|---|
| **Equipo médico** | Áreas y profesionales: alta, baja, edición, orden y **foto** | `/quienes-somos/equipo` |
| **Prensa** | Notas y videos en medios | `/quienes-somos/prensa` |
| **Historias reales** | Testimonios de familias, con foto | `/historias` |
| **Logos** | Colaboradores y empresas que acompañan | `/quienes-somos/nosotros` y `/se-parte/empresas` |
| **Premios** | Reconocimientos, en el orden que se listen | `/quienes-somos/premios` |
| **Obras sociales** | Coberturas con las que trabaja PIEL | `/como-acceder/obras-sociales` |

Los cambios se publican **apenas se aprieta Guardar**. No hace falta avisarle a nadie,
ni redeployar, ni esperar.

### Qué NO se edita desde el panel (a propósito)

Los textos institucionales y de información médica (qué es PIEL, el enfoque, labio
leporino, cuidados, preguntas frecuentes) siguen viviendo en el código. Son textos
largos, con formato y revisados médicamente: un editor libre invita a romperlos sin
querer. Para cambiarlos, hay que pedírselo al equipo de desarrollo.

Tampoco se editan desde el panel el teléfono, la dirección ni las cifras
institucionales, porque aparecen en decenas de lugares del sitio a la vez.

---

## Imágenes

Se suben desde el mismo panel, con el botón de cada ficha.

- Formatos: **JPG, PNG o WEBP**. Máximo **5 MB**.
- **Fotos de profesionales:** retrato vertical 4:5 (por ejemplo 800 × 1000 px), encuadre
  de busto, fondo neutro. Sin foto, la ficha muestra las iniciales sobre el degradé de
  marca — nunca queda un hueco roto.
- **Logos:** preferentemente PNG con fondo transparente.
- Las fotos de personas necesitan **autorización de uso de imagen** antes de publicarse.

---

## Backup

Todo el contenido cargado desde el panel está en el Storage Account, contenedor `panel`:
carpeta `contenido/` (los JSON) e `imagenes/` (las fotos). Se puede descargar desde el
portal de Azure (Storage Account → Contenedores → `panel`) o con Azure Storage Explorer.

## Si en el futuro cambia el almacenamiento

Hay que reemplazar `src/lib/admin/azureBlob.ts` / `store.ts` y el handler de subida en
`src/app/api/panel/upload/route.ts`. Todo el resto —el panel, las páginas públicas, los
tipos— lee y escribe a través de ese módulo y no se entera del cambio.
