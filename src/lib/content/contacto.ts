import type { ContactoPageContent } from "@/types/contact";

export const contactoContent: ContactoPageContent = {
  header: {
    title: "Contacto",
    subtitle: "Escribinos y te respondemos a la brevedad.",
  },
  intro:
    "Escribinos un mail con tu consulta y **el equipo de PIEL se va a comunicar con vos**. También podés llamarnos o escribirnos por WhatsApp.",
  temas: [
    { label: "Consulta médica o turnos", asunto: "Consulta médica / turnos" },
    { label: "Obras sociales y cobertura", asunto: "Obras sociales y cobertura" },
    { label: "Donaciones y padrinazgo", asunto: "Donaciones y padrinazgo" },
    { label: "Empresas y alianzas", asunto: "Empresas y alianzas" },
    { label: "Prensa", asunto: "Prensa" },
  ],
};
