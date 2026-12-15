import { DetalleUsuario } from "@/features/admin/usuarios/DetalleUsuario";

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DetalleUsuario id={decodeURIComponent(id)} />;
}
