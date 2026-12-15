import type { PageHeaderContent } from "@/types/common";

export interface ContactoPageContent {
  header: PageHeaderContent;
  intro: string;
  /** Atajos que abren el mail con el asunto ya cargado. */
  temas: { label: string; asunto: string }[];
}
