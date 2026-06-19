import { useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";

/**
 * Hook para persistir el estado de una página en sessionStorage.
 * Al regresar a la misma página (mismo pathname), el estado se restaura automáticamente.
 *
 * Uso:
 *   const { save, load } = usePageState("notifications-page");
 *   // Al cambiar estado:
 *   save({ filter, scrollY: window.scrollY });
 *   // Al montar:
 *   const saved = load();
 *   if (saved) { setFilter(saved.filter); }
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function usePageState(key: string): { save: (data: Record<string, any>) => void; load: () => Record<string, any> | null } {
  const pathname = usePathname();
  const storageKey = `page-state:${key}:${pathname}`;

  const save = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (data: Record<string, any>) => {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(data));
      } catch {
        // sessionStorage puede fallar en modo privado
      }
    },
    [storageKey]
  );

  const load = useCallback(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [storageKey]);

  return { save, load };
}

/**
 * Hook para guardar y restaurar el scroll de una página específica.
 * Se usa internamente, pero también se puede usar en componentes específicos.
 */
export function useScrollRestoration(key: string) {
  const storageKey = `scroll:${key}`;
  const saved = useRef(false);

  // Guardar el scroll antes de navegar
  useEffect(() => {
    const onBeforeUnload = () => {
      sessionStorage.setItem(storageKey, String(window.scrollY));
    };

    // Guardamos al hacer click en cualquier link de la app
    const onClickLink = () => {
      sessionStorage.setItem(storageKey, String(window.scrollY));
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClickLink, true);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClickLink, true);
    };
  }, [storageKey]);

  // Restaurar el scroll al montar
  useEffect(() => {
    if (saved.current) return;
    saved.current = true;

    const y = sessionStorage.getItem(storageKey);
    if (y) {
      // Pequeño delay para asegurar que el contenido ya está renderizado
      requestAnimationFrame(() => {
        window.scrollTo({ top: parseInt(y, 10), behavior: "instant" });
      });
    }
  }, [storageKey]);
}
