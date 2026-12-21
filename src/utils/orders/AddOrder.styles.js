import { teal } from "../consignments/ConsignmentShared.helpers";

export const formGrid = (lg = 4) => ({
  display: "grid",
  gridTemplateColumns: {
    xs: "minmax(0, 1fr)",
    sm: "repeat(2, minmax(0, 1fr))",
    lg: `repeat(${lg}, minmax(0, 1fr))`,
  },
  gap: 1.5,
  alignItems: "start",
});

export const shippingGrid = {
  display: "grid",
  gridTemplateColumns: {
    xs: "repeat(2, minmax(0, 1fr))",
    md: "repeat(3, minmax(0, 1fr))",
  },
  gap: 1.5,
  alignItems: "start",
};

export const spanAll = { gridColumn: "1 / -1" };

export const spanTwo = { gridColumn: { sm: "span 2" } };

export const spanPhone = { gridColumn: { xs: "1 / -1", md: "auto" } };

export const tealText = (theme) =>
  theme.palette.mode === "dark" ? "#4db6ac" : teal;

export const tintBg = (theme) =>
  theme.palette.mode === "dark" ? "#243044" : "#f7fafa";
