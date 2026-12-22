import Script from "next/script";

/**
 * Contenedor de Google Tag Manager de PIEL (lo administra quien lleva la pauta).
 * Es público: viaja igual en el HTML de cada página. Se puede cambiar sin tocar
 * código con la variable `NEXT_PUBLIC_GTM_ID` (que, como toda NEXT_PUBLIC_*, se
 * lee al compilar).
 */
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "GTM-W5FSMKQX";

/**
 * Google Tag Manager: el snippet estándar del contenedor.
 *
 * - `afterInteractive`: no bloquea el render; si falla (bloqueador, sin red), el
 *   sitio sigue igual.
 * - Solo en builds de producción: `next dev` no ensucia las estadísticas.
 * - Va en el layout del sitio público, no en el del panel: el panel no se mide.
 * - Los cambios de página del lado del cliente los toma GTM con un activador de
 *   "Cambio de historial" (o GA4 con la medición mejorada), configurado en GTM.
 */
export default function GoogleTagManager() {
  // El ID se interpola dentro de un script: solo se acepta el formato GTM-XXXX.
  if (process.env.NODE_ENV !== "production" || !/^GTM-[A-Z0-9]+$/.test(GTM_ID)) return null;

  return (
    <>
      <Script id="gtm" strategy="afterInteractive">
        {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`}
      </Script>
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
        />
      </noscript>
    </>
  );
}
