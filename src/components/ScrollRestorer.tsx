"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const SCROLL_KEY_PREFIX = "scroll-pos:";

/**
 * Componente global de restauración de scroll.
 * - Guarda la posición de scroll actual cada vez que el pathname cambia (antes de navegar).
 * - Al volver a una URL, restaura la posición guardada.
 * Debe montarse una sola vez en el layout raíz.
 */
export function ScrollRestorer() {
  const pathname = usePathname();
  const prevPathname = useRef<string | null>(null);

  useEffect(() => {
    const key = SCROLL_KEY_PREFIX + pathname;

    // Guardar posición de la página anterior antes de cambiar
    if (prevPathname.current && prevPathname.current !== pathname) {
      sessionStorage.setItem(
        SCROLL_KEY_PREFIX + prevPathname.current,
        String(window.scrollY)
      );
    }

    // Intentar restaurar la posición de la página actual
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const y = parseInt(saved, 10);
      // Dos frames para asegurar que el DOM ya renderizó el contenido
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.scrollTo({ top: y, behavior: "instant" });
        });
      });
    } else {
      // Página nueva (sin historial guardado) → ir al inicio
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    prevPathname.current = pathname;
  }, [pathname]);

  // Guardar scroll al salir de la app (ej. cierre de pestaña)
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (pathname) {
        sessionStorage.setItem(SCROLL_KEY_PREFIX + pathname, String(window.scrollY));
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [pathname]);

  return null;
}
