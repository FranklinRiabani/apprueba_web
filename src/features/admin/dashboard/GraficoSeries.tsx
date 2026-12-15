"use client";

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { components } from "@/lib/api/esquema";

type Dia = components["schemas"]["SerieDiaOut"];

const corta = (f: string) => f.slice(8, 10) + "/" + f.slice(5, 7);

export function GraficoSeries({ datos }: { datos: Dia[] }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="rounded-2xl bg-card p-4 shadow-sm">
        <h3 className="mb-2 text-sm font-semibold">Intentos por día</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={datos}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="fecha" tickFormatter={corta} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="intentos_practica" name="Práctica" stroke="var(--app-primary)" dot={false} />
              <Line type="monotone" dataKey="intentos_simulacro" name="Simulacro" stroke="var(--app-accent)" dot={false} />
              <Line type="monotone" dataKey="intentos_diagnostico" name="Diagnóstico" stroke="var(--success)" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="rounded-2xl bg-card p-4 shadow-sm">
        <h3 className="mb-2 text-sm font-semibold">Usuarios nuevos</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datos}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="fecha" tickFormatter={corta} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="usuarios_nuevos" name="Usuarios nuevos" fill="var(--app-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
