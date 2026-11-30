/** ID de un video de YouTube a partir de su link, para mostrar la miniatura. */
export function youtubeId(href: string) {
  try {
    const url = new URL(href);
    if (url.hostname === "youtu.be") return url.pathname.slice(1) || null;
    if (url.hostname.endsWith("youtube.com")) {
      return url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1] ?? null;
    }
  } catch {
    // Link mal cargado desde el panel: la card se muestra igual, sin miniatura.
  }
  return null;
}

/** Portada de una nota o video: la cargada desde el panel o la miniatura de YouTube. */
export function pressCover(item: { kind?: string; href?: string; image?: string }) {
  if (item.image) return item.image;
  const id = item.kind === "video" && item.href ? youtubeId(item.href) : null;
  return id ? `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg` : undefined;
}
