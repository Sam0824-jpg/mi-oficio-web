import type { Appearance } from "@stripe/stripe-js";

export const CHECKOUT_APPEARANCE: Appearance = {
  theme: "flat",
  variables: {
    colorPrimary: "#18181b",
    borderRadius: "10px",
    fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
    spacingUnit: "4px",
    gridRowSpacing: "16px",
    colorBackground: "#ffffff",
    colorText: "#18181b",
    colorTextSecondary: "#71717a",
    colorDanger: "#ef4444",
  },
  rules: {
    ".Input": {
      backgroundColor: "#fafafa",
      border: "1.5px solid #e4e4e7",
      paddingTop: "12px",
      paddingBottom: "12px",
      borderRadius: "10px",
      boxShadow: "none",
      fontSize: "15px",
      transition: "border-color 0.2s ease, box-shadow 0.2s ease",
    },
    ".Input:focus": {
      border: "1.5px solid #18181b",
      boxShadow: "0 0 0 3px rgba(24, 24, 27, 0.08)",
      backgroundColor: "#ffffff",
    },
    ".Input:hover": {
      border: "1.5px solid #a1a1aa",
    },
    ".Label": {
      fontWeight: "500",
      color: "#3f3f46",
      marginBottom: "6px",
      fontSize: "13px",
      textTransform: "uppercase",
      letterSpacing: "0.03em",
    },
    ".Tab": {
      borderColor: "#e4e4e7",
      backgroundColor: "#fafafa",
      borderRadius: "10px",
      fontWeight: "500",
      transition: "all 0.2s ease",
    },
    ".Tab:hover": {
      backgroundColor: "#f4f4f5",
      borderColor: "#d4d4d8",
    },
    ".Tab--selected": {
      borderColor: "#18181b",
      backgroundColor: "#ffffff",
      color: "#18181b",
      boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
    },
    ".Error": {
      color: "#ef4444",
      fontSize: "13px",
    },
  },
};
