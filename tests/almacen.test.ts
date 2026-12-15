import { expect, test } from "vitest";
import { almacen } from "@/lib/almacen";

test("diagnostico pendiente se guarda, lee y borra en localStorage", () => {
  expect(almacen.diagnosticoPendiente()).toBeNull();
  almacen.guardarDiagnosticoPendiente("d-1");
  expect(localStorage.getItem("apprueba.diagnosticoPendiente")).toBe("d-1");
  expect(almacen.diagnosticoPendiente()).toBe("d-1");
  almacen.borrarDiagnosticoPendiente();
  expect(almacen.diagnosticoPendiente()).toBeNull();
});

test("intento pendiente usa sessionStorage con prefijo", () => {
  almacen.guardarIntentoPendiente("simulacro", { intento_id: "i-1", respuestas: [1] });
  expect(sessionStorage.getItem("apprueba.intento.simulacro")).not.toBeNull();
  expect(almacen.intentoPendiente<{ intento_id: string }>("simulacro")?.intento_id).toBe("i-1");
  almacen.borrarIntentoPendiente("simulacro");
  expect(almacen.intentoPendiente("simulacro")).toBeNull();
});

test("JSON corrupto devuelve null", () => {
  sessionStorage.setItem("apprueba.intento.diagnostico", "{no es json");
  expect(almacen.intentoPendiente("diagnostico")).toBeNull();
});

test("valor de sesión genérico (resultado) se guarda como JSON", () => {
  almacen.guardarSesion("resultadoDiagnostico", { puntaje: 7 });
  expect(almacen.leerSesion<{ puntaje: number }>("resultadoDiagnostico")?.puntaje).toBe(7);
  sessionStorage.setItem("apprueba.resultadoDiagnostico", "x{");
  expect(almacen.leerSesion("resultadoDiagnostico")).toBeNull();
});
