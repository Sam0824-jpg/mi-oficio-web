import { NextResponse } from "next/server";

/**
 * Respuesta para funciones retiradas temporalmente.
 *
 * Quitar una función del menú no retira sus endpoints: siguen respondiendo a
 * quien los llame directamente, con la lógica y los `select` que tuvieran el
 * día que se dejaron de mantener. Mientras la función esté en pausa, sus rutas
 * devuelven 410 para no arrastrar superficie de ataque que nadie vigila.
 */
export function featureGone() {
  return NextResponse.json(
    { error: "Esta función no está disponible por ahora." },
    { status: 410 },
  );
}
