// eslint-config-next 16 ya exporta configuraciones flat, así que no hace falta
// FlatCompat: pasarlas por el compat de eslintrc rompía la validación del schema.
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [
      "src/generated/**",
      ".next/**",
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...coreWebVitals,
  ...typescript,
];

export default eslintConfig;
