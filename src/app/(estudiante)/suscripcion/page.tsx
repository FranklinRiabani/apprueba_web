import type { Metadata } from "next";
import { PaginaSuscripcion } from "@/features/suscripcion/PaginaSuscripcion";

export const metadata: Metadata = { title: "Hazte Pro · Apprueba" };

export default function Pagina() {
  return <PaginaSuscripcion />;
}
