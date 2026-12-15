import { Suspense } from "react";
import { Landing } from "@/features/landing/Landing";

export default function Inicio() {
  return (
    <Suspense>
      <Landing />
    </Suspense>
  );
}
