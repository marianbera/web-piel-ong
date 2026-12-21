import CambiarPassword from "@/components/panel/CambiarPassword";
import PanelHeader from "@/components/panel/PanelHeader";
import { MIN_LENGTH, canChangePassword, passwordStatus } from "@/lib/admin/password";
import { fechaCorta, hora24 } from "@/lib/donaciones/formato";

export const dynamic = "force-dynamic";

async function describirPassword() {
  try {
    const { origen, actualizadoEn } = await passwordStatus();
    if (origen === "panel" && actualizadoEn) {
      const cuando = new Date(actualizadoEn);
      return `Cambiada desde el panel el ${fechaCorta(cuando)} a las ${hora24.format(cuando)}.`;
    }
    return "Todavía es la contraseña inicial, la que se cargó en las variables del App Service.";
  } catch (caught) {
    console.error("[panel] no se pudo leer el estado de la contraseña", caught);
    return "No se pudo consultar la base de datos en este momento.";
  }
}

export default async function PanelConfiguracionPage() {
  const estadoActual = await describirPassword();

  return (
    <>
      <PanelHeader
        eyebrow="Panel"
        title="Configuración"
        description="Ajustes del acceso al panel."
      />
      <div className="mt-8 grid gap-6">
        <CambiarPassword usuario={process.env.ADMIN_USER ?? ""} minLength={MIN_LENGTH} habilitado={canChangePassword()} estadoActual={estadoActual} />
      </div>
    </>
  );
}
