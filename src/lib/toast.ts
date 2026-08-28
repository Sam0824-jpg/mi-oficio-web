type ToastVariant = "default" | "error";

export type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
};

type Listener = (items: ToastItem[]) => void;

let nextId = 1;
let items: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener(items));
}

function push(message: string, variant: ToastVariant) {
  const item: ToastItem = { id: nextId++, message, variant };
  items = [...items, item];
  emit();
  if (typeof window !== "undefined") {
    window.setTimeout(() => dismiss(item.id), 4500);
  }
}

export function dismiss(id: number) {
  items = items.filter((item) => item.id !== id);
  emit();
}

export function toast(message: string) {
  push(message, "default");
}

toast.error = (message: string) => {
  push(message, "error");
};

export function subscribeToasts(listener: Listener) {
  listeners.add(listener);
  listener(items);
  return () => {
    listeners.delete(listener);
  };
}
