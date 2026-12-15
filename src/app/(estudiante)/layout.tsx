import { EnvolturaEstudiante } from "@/features/estudiante/EnvolturaEstudiante";

export default function LayoutEstudiante({ children }: { children: React.ReactNode }) {
  return <EnvolturaEstudiante>{children}</EnvolturaEstudiante>;
}
