import { PrismaClient } from '../src/generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  // 1. Crear Categorías
  const categories = [
    // Construcción y mantenimiento
    { name: "Albañil", slug: "albanil", group: "Construcción y mantenimiento" },
    { name: "Plomero / Fontanero", slug: "plomero", group: "Construcción y mantenimiento" },
    { name: "Electricista", slug: "electricista", group: "Construcción y mantenimiento" },
    { name: "Carpintero", slug: "carpintero", group: "Construcción y mantenimiento" },
    { name: "Herrero", slug: "herrero", group: "Construcción y mantenimiento" },
    { name: "Soldador", slug: "soldador", group: "Construcción y mantenimiento" },
    { name: "Yesero", slug: "yesero", group: "Construcción y mantenimiento" },
    { name: "Pintor", slug: "pintor", group: "Construcción y mantenimiento" },
    { name: "Instalador de pisos", slug: "instalador-pisos", group: "Construcción y mantenimiento" },
    { name: "Instalador de aire acondicionado", slug: "instalador-aire", group: "Construcción y mantenimiento" },
    { name: "Instalador de paneles solares", slug: "instalador-paneles", group: "Construcción y mantenimiento" },
    { name: "Techador", slug: "techador", group: "Construcción y mantenimiento" },
    { name: "Jardinero / Podador", slug: "jardinero", group: "Construcción y mantenimiento" },
    { name: "Instalador de ventanas y puertas", slug: "instalador-ventanas", group: "Construcción y mantenimiento" },
    { name: "Instalador de cancelería / aluminio", slug: "canceleria", group: "Construcción y mantenimiento" },
    { name: "Maestro de obra", slug: "maestro-obra", group: "Construcción y mantenimiento" },
    { name: "Operador de maquinaria pesada", slug: "operador-maquinaria", group: "Construcción y mantenimiento" },
    { name: "Cerrajero", slug: "cerrajero", group: "Construcción y mantenimiento" },

    // Automovilístico
    { name: "Mecánico automotriz", slug: "mecanico", group: "Automovilístico" },
    { name: "Técnico en aire acondicionado automotriz", slug: "aire-automotriz", group: "Automovilístico" },
    { name: "Eléctrico automotriz", slug: "electrico-automotriz", group: "Automovilístico" },
    { name: "Vulcanizador / Llantero", slug: "vulcanizador", group: "Automovilístico" },
    { name: "Tapicero automotriz", slug: "tapicero-automotriz", group: "Automovilístico" },
    { name: "Lavado y detallado de autos", slug: "lavado-autos", group: "Automovilístico" },
    { name: "Soldador automotriz", slug: "soldador-automotriz", group: "Automovilístico" },
    { name: "Hojalatero", slug: "hojalatero", group: "Automovilístico" },

    // Servicios al hogar
    { name: "Limpieza de casas", slug: "limpieza-casas", group: "Servicios al hogar" },
    { name: "Cuidado de adultos mayores", slug: "cuidado-adultos", group: "Servicios al hogar" },
    { name: "Niñera", slug: "ninera", group: "Servicios al hogar" },
    { name: "Cocinero / Chef a domicilio", slug: "chef-domicilio", group: "Servicios al hogar" },
    { name: "Lavandería", slug: "lavanderia", group: "Servicios al hogar" },
    { name: "Fumigador", slug: "fumigador", group: "Servicios al hogar" },
    { name: "Cuidado de mascotas / paseador", slug: "cuidado-mascotas", group: "Servicios al hogar" },
    { name: "Entrenador de perros", slug: "entrenador-perros", group: "Servicios al hogar" },

    // Servicios profesionales y técnicos
    { name: "Contador", slug: "contador", group: "Servicios profesionales y técnicos" },
    { name: "Abogado", slug: "abogado", group: "Servicios profesionales y técnicos" },
    { name: "Técnico en informática", slug: "tecnico-informatica", group: "Servicios profesionales y técnicos" },
    { name: "Diseñador gráfico", slug: "disenador-grafico", group: "Servicios profesionales y técnicos" },
    { name: "Programador web", slug: "programador-web", group: "Servicios profesionales y técnicos" },
    { name: "Diseñador de interiores", slug: "disenador-interiores", group: "Servicios profesionales y técnicos" },
    { name: "Fotógrafo", slug: "fotografo", group: "Servicios profesionales y técnicos" },
    { name: "Videógrafo", slug: "videografo", group: "Servicios profesionales y técnicos" },
    { name: "Asesor financiero", slug: "asesor-financiero", group: "Servicios profesionales y técnicos" },
    { name: "Reparador de celulares", slug: "reparador-celulares", group: "Servicios profesionales y técnicos" },
    { name: "Instalador de cámaras de seguridad", slug: "camaras-seguridad", group: "Servicios profesionales y técnicos" },
    { name: "Técnico en electrodomésticos", slug: "tecnico-electrodomesticos", group: "Servicios profesionales y técnicos" },

    // Artesanales y manuales
    { name: "Sastre / Costurera", slug: "sastre", group: "Artesanales y manuales" },
    { name: "Zapatero", slug: "zapatero", group: "Artesanales y manuales" },
    { name: "Joyería", slug: "joyeria", group: "Artesanales y manuales" },
    { name: "Ceramista", slug: "ceramista", group: "Artesanales y manuales" },
    { name: "Bordador", slug: "bordador", group: "Artesanales y manuales" },
    { name: "Tejedor", slug: "tejedor", group: "Artesanales y manuales" },

    // Comida
    { name: "Taquería", slug: "taqueria", group: "Comida" },
    { name: "Restaurant", slug: "restaurant", group: "Comida" },
    { name: "Cocina económica", slug: "cocina-economica", group: "Comida" },
    { name: "Repostería", slug: "reposteria", group: "Comida" },
    { name: "Chef privado", slug: "chef-privado", group: "Comida" },
    { name: "Mesero para eventos", slug: "mesero", group: "Comida" },
    { name: "Bar", slug: "bar", group: "Comida" },
    { name: "Cantinero", slug: "cantinero", group: "Comida" },
    { name: "Pizzería", slug: "pizzeria", group: "Comida" },
    { name: "Nevería", slug: "neveria", group: "Comida" },
    { name: "Tortillería", slug: "tortilleria", group: "Comida" },
    { name: "Carnicería", slug: "carniceria", group: "Comida" },
    { name: "Panadería", slug: "panaderia", group: "Comida" },
    { name: "Dulcería", slug: "dulceria", group: "Comida" },

    // Comercio general
    { name: "Tienda de abarrotes", slug: "abarrotes", group: "Comercio general" },
    { name: "Tienda de ropa", slug: "tienda-ropa", group: "Comercio general" },
    { name: "Mueblería", slug: "muebleria", group: "Comercio general" },
    { name: "Florerías", slug: "florerias", group: "Comercio general" },
    { name: "Ciber", slug: "ciber", group: "Comercio general" },
    { name: "Ferretería", slug: "ferreteria", group: "Comercio general" },
    { name: "Tienda de música", slug: "tienda-musica", group: "Comercio general" },

    // Belleza
    { name: "Estilista", slug: "estilista", group: "Belleza" },
    { name: "Barbería", slug: "barberia", group: "Belleza" },
    { name: "Maquillista", slug: "maquillista", group: "Belleza" },
    { name: "Manicurista / Pedicurista", slug: "manicurista", group: "Belleza" },
    { name: "Masajista", slug: "masajista", group: "Belleza" },
    { name: "Tatuajes", slug: "tatuajes", group: "Belleza" },
    { name: "Lashista", slug: "lashista", group: "Belleza" },

    // Logística y transporte
    { name: "Chofer privado", slug: "chofer", group: "Logística y transporte" },
    { name: "Repartidor", slug: "repartidor", group: "Logística y transporte" },
    { name: "Mudanzas", slug: "mudanzas", group: "Logística y transporte" },
    { name: "Mensajería", slug: "mensajeria", group: "Logística y transporte" },
    { name: "Transportista", slug: "transportista", group: "Logística y transporte" },

    // Rurales o tradicionales
    { name: "Agricultor", slug: "agricultor", group: "Rurales o tradicionales" },
    { name: "Ganadero", slug: "ganadero", group: "Rurales o tradicionales" },
    { name: "Apicultor", slug: "apicultor", group: "Rurales o tradicionales" },

    // Salud
    { name: "Médico General", slug: "medico-general", group: "Salud" },
    { name: "Otorrinolaringólogo", slug: "otorrino", group: "Salud" },
    { name: "Podólogo", slug: "podologo", group: "Salud" },
    { name: "Pediatra", slug: "pediatra", group: "Salud" },
    { name: "Nutrición", slug: "nutricion", group: "Salud" },
    { name: "Oftalmólogo", slug: "oftalmologo", group: "Salud" },
    { name: "Radiólogo", slug: "radiologo", group: "Salud" },

    // Educacion
    { name: "Kinder", slug: "kinder", group: "Educacion" },
    { name: "Escuela", slug: "escuela", group: "Educacion" },
    { name: "Preparatoria", slug: "preparatoria", group: "Educacion" },
    { name: "Universidad", slug: "universidad", group: "Educacion" },
    { name: "Maestro particular / Tutor", slug: "tutor", group: "Educacion" },
    { name: "Clases de inglés", slug: "clases-ingles", group: "Educacion" },
    { name: "Clases de música", slug: "clases-musica", group: "Educacion" },

    // Otros
    { name: "DJ para eventos", slug: "dj", group: "Otros" },
    { name: "Sonidista", slug: "sonidista", group: "Otros" },
    { name: "Montador de escenarios", slug: "montador-escenarios", group: "Otros" },
    { name: "Entrenador personal", slug: "entrenador-personal", group: "Otros" },
    { name: "Instructor de zumba / fitness", slug: "instructor-fitness", group: "Otros" },
    { name: "Animador de eventos infantiles", slug: "animador-infantil", group: "Otros" },
    { name: "Gimnasio", slug: "gimnasio", group: "Otros" },
    { name: "Veterinaria", slug: "veterinaria", group: "Otros" },
    { name: "Cable e internet", slug: "cable-internet", group: "Otros" },
    { name: "Funerarias", slug: "funerarias", group: "Otros" },
    { name: "Fincas y eventos", slug: "fincas-eventos", group: "Otros" },
  ];

  console.log("Seeding categories...");
  
  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { group: cat.group },
      create: {
        name: cat.name,
        slug: cat.slug,
        group: cat.group
      }
    });
  }

  // 2. Crear Usuario y Oficio de prueba
  await prisma.user.upsert({
    where: { email: "juan1@example.com" },
    update: {},
    create: {
      name: "Juan López",
      email: "juan1@example.com",
      password: "123456",
      role: "OWNER",
      oficios: {
        create: {
          titulo: "Carpintería Juan",
          descripcion: "Especialistas en muebles de madera a medida.",
          telefono: "555-123-457",
          direccionText: "Calle Principal #123, Ciudad",
          facebook: "fb.com/carpinteria.lopez",
          instagram: "instagram.com/carpinteria.lopez",
          categories: {
            connect: { slug: "carpintero" }
          },
          fotos: {
            create: [
              { url: "https://picsum.photos/300/200" }
            ]
          }
        }
      }
    }
  });

  console.log("Seed ejecutado con éxito 🚀");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });