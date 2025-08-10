// app/oficios/[categoria]/page.tsx
import { notFound } from "next/navigation";

interface Props {
  params: {
    categoria: string;
  };
}

const categoriasValidas = ["carpinteria", "plomeria", "electricidad", "pintura"];

export default function CategoriaPage({ params }: Props) {
  const { categoria } = params;

  if (!categoriasValidas.includes(categoria.toLowerCase())) {
    return notFound(); // 404 si la categoría no es válida
  }

  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-gray-800 capitalize">{categoria}</h1>
      <p className="mt-4 text-gray-600">
        Aquí se mostrarán los prestadores de servicios de <strong>{categoria}</strong>.
      </p>

      {/* Aquí puedes agregar una lista con tarjetas de prestadores, etc. */}
    </main>
  );
}