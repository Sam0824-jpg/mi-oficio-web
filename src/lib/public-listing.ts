/**
 * Un oficio no es público si el dueño aún no verificó el correo.
 * La búsqueda ya lo filtraba; el feed y las demandas no.
 */
export const VERIFIED_OWNER_WHERE = {
  owner: { emailVerified: { not: null } },
} as const;
