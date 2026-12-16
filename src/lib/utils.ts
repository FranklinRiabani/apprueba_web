import { createCn } from "cn/config";

/**
 * `cn` (clsx + tailwind-merge) con la escala de Stitch definida en globals.css. Sin esto,
 * `text-label-lg` se interpreta como color y borra `text-primary-foreground`, y los radios y
 * sombras propios no se reemplazan entre sí.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display-lg",
            "display-lg-mobile",
            "headline-lg",
            "headline-lg-mobile",
            "headline-md",
            "headline-md-mobile",
            "title-lg",
            "title-lg-mobile",
            "title-md",
            "title-md-mobile",
            "timer",
            "timer-mobile",
            "body-md",
            "body-md-mobile",
            "label-lg",
            "label-sm",
            "label-xs",
          ],
        },
      ],
      rounded: [{ rounded: ["chip", "tarjeta", "hoja", "boton"] }],
      shadow: [{ shadow: ["reposo", "elevada"] }],
    },
  },
});
