import { render, screen } from "@testing-library/react";
import { Proveedores } from "@/app/proveedores";
import { Button } from "@/components/ui/button";

test("renderiza un botón dentro de Proveedores", () => {
  render(
    <Proveedores>
      <Button>Prueba</Button>
    </Proveedores>,
  );
  expect(screen.getByRole("button", { name: "Prueba" })).toBeInTheDocument();
});
