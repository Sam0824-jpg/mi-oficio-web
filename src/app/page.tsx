import Link from "next/link";
export default function Home() {
  const categorias = [
    { nombre: "Carpintería", cantidad: 12 },
    { nombre: "Plomería", cantidad: 8 },
    { nombre: "Electricidad", cantidad: 15 },
    { nombre: "Pintura", cantidad: 5 },
  ];

  const empleos = [
    { titulo: "Ayudante de Carpintería", empresa: "Muebles Rápidos" },
    { titulo: "Técnico Electricista", empresa: "Electro Servicios" },
  ];

  return (
    <main className="max-w-5xl mx-auto p-6">
      <header className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800">Oficios de Mi Ciudad</h1>
        <p className="text-gray-600 mt-2">Encuentra el servicio que necesitas o publica tu oficio</p>
      </header>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">Categorías de Oficios</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {categorias.map((cat) => (
            <Link
                key={cat.nombre}
                href={`/oficios/${cat.nombre.toLowerCase()}`}
                className="bg-blue-100 p-4 rounded shadow cursor-pointer hover:bg-blue-200 transition block"
              >
                <h3 className="font-semibold">{cat.nombre}</h3>
                <p className="text-sm text-gray-700">{cat.cantidad} prestadores</p>
              </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-4">Ofertas de Empleo</h2>
        <ul className="space-y-4">
          {empleos.map((empleo, idx) => (
            <li
              key={idx}
              className="border p-4 rounded hover:shadow cursor-pointer transition"
            >
              <h3 className="font-semibold">{empleo.titulo}</h3>
              <p className="text-gray-600">{empleo.empresa}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-16 text-center text-gray-500">
        &copy; 2025 Mi Ciudad - Plataforma de Oficios
      </footer>
    </main>
  );
}