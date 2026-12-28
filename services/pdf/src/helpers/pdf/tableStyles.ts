import { C } from "@stative/service-kit/palette";
import { FONT } from "./fonts";

export const tableHeadStyles = {
  font: FONT,
  fillColor: C.gray50,
  textColor: C.gray700,
  fontStyle: "bold" as const,
  fontSize: 7.5,
  lineColor: C.gray200,
  lineWidth: 0.2,
  halign: "center" as const,
  valign: "middle" as const,
};

export const tableBodyStyles = {
  font: FONT,
  fontSize: 8,
  textColor: C.gray700,
  lineColor: C.gray100,
  lineWidth: 0.1,
  valign: "middle" as const,
};

export const tableAltRowStyles = {
  fillColor: C.gray50,
};
