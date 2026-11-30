import { BlobServiceClient, type ContainerClient } from "@azure/storage-blob";

/**
 * Acceso al contenedor de Azure Blob Storage donde el panel guarda su contenido
 * (los JSON de cada sección) y las imágenes que se suben.
 *
 * Variables (ver HANDOFF.md):
 * - `AZURE_STORAGE_CONNECTION_STRING`: Storage Account → Claves de acceso. Secreta.
 * - `AZURE_STORAGE_CONTAINER`: nombre del contenedor. Por defecto, `panel`.
 *
 * El contenedor tiene que permitir lectura anónima de blobs: las imágenes se
 * muestran en el sitio público con su URL directa.
 */

export function isAzureBlobConfigured() {
  return Boolean(process.env.AZURE_STORAGE_CONNECTION_STRING);
}

const globalBlob = globalThis as unknown as { __pielPanelContainer?: ContainerClient };

export function panelContainer(): ContainerClient {
  const connection = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connection) {
    throw new Error(
      "Falta configurar el almacenamiento: cargar AZURE_STORAGE_CONNECTION_STRING en las variables del App Service."
    );
  }
  if (!globalBlob.__pielPanelContainer) {
    globalBlob.__pielPanelContainer = BlobServiceClient.fromConnectionString(
      connection
    ).getContainerClient(process.env.AZURE_STORAGE_CONTAINER || "panel");
  }
  return globalBlob.__pielPanelContainer;
}
