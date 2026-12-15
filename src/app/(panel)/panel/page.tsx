import { redirect } from "next/navigation";

/** La entrada al panel es el tablero de donaciones: es lo primero que se mira. */
export default function PanelHome() {
  redirect("/panel/donaciones");
}
