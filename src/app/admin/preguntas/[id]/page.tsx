import { DetallePregunta } from "@/features/admin/preguntas/DetallePregunta";

export default async function Pagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DetallePregunta id={decodeURIComponent(id)} />;
}
