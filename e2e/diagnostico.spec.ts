import { expect, test } from "@playwright/test";
import { preguntasDiagnostico, simularApi } from "./fixtures/api";

test("landing → diagnóstico de 10 preguntas → resultado con nivel y Google", async ({ page }) => {
  await simularApi(page);
  await page.goto("/");
  await expect(page.getByText("Constitución")).toBeVisible();
  await page.getByRole("link", { name: "PRUEBA TUS CONOCIMIENTOS" }).click();
  await expect(page).toHaveURL(/\/diagnostico$/);

  for (let i = 0; i < preguntasDiagnostico.length; i++) {
    await expect(page.getByText(`Pregunta de diagnóstico ${i + 1}`)).toBeVisible();
    await page.getByRole("button", { name: /Opción uno/ }).click();
    if (i < preguntasDiagnostico.length - 1) await page.getByRole("button", { name: "Siguiente" }).click();
  }
  await page.getByRole("button", { name: "Enviar y finalizar" }).click();

  await expect(page).toHaveURL(/\/diagnostico\/resultado$/);
  const veredicto = page.getByRole("region", { name: "Veredicto" });
  await expect(veredicto).toContainText("Nivel intermedio");
  await expect(veredicto).toContainText("6 / 10");
  await expect(page.getByText("Guarda tu diagnóstico y arma tu plan UMSS")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeVisible();
});

test("/admin sin sesión redirige a la landing", async ({ page }) => {
  await simularApi(page);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "PRUEBA TUS CONOCIMIENTOS" })).toBeVisible();
});
