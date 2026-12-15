import { EnvolturaAdmin } from "@/features/admin/EnvolturaAdmin";

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return <EnvolturaAdmin>{children}</EnvolturaAdmin>;
}
