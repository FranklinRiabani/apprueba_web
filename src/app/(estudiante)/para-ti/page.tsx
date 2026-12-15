import type { Metadata } from "next";
import { Suspense } from "react";
import { Feed } from "@/features/feed/Feed";

export const metadata: Metadata = { title: "Para ti · Apprueba" };

export default function PaginaParaTi() {
  return (
    <Suspense>
      <Feed />
    </Suspense>
  );
}
