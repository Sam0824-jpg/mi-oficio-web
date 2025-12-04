import { PrismaClient } from '../src/generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  // 1. Crear Categorías
  const categories = [
    // Construcción
    { name: "Albañil", slug: "albanil", group: "Construcción" },
    { name: "Yesero", slug: "yesero", group: "Construcción" },
    { name: "Tablaroca", slug: "tablaroca", group: "Construcción" },
    { name: "Maestro de obra", slug: "maestro-obra", group: "Construcción" },
    { name: "Arquitecto", slug: "arquitecto", group: "Construcción" },
    { name: "Operador de maquinaria pesada", slug: "operador-maquinaria", group: "Construcción" },
    { name: "Cementos", slug: "cementos", group: "Construcción" },

    // Instalaciones, acabados y mantenimientos
    { name: "Electricista", slug: "electricista", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Plomero", slug: "plomero", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Pintor", slug: "pintor", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Carpintero", slug: "carpintero", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Instalador de pisos", slug: "instalador-pisos", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Herrero", slug: "herrero", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Soldador", slug: "soldador", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Instalador de aire acondicionado", slug: "instalador-aire", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Instalador de ventanas y puertas", slug: "instalador-ventanas", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Instalador de cancelería/aluminio", slug: "canceleria", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Instalador de paneles solares", slug: "instalador-paneles", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Techador", slug: "techador", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Jardinero / Podador", slug: "jardinero", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Instalador de cámaras de seguridad", slug: "camaras-seguridad", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Cerrajero", slug: "cerrajero", group: "Instalaciones, acabados y mantenimientos" },
    { name: "Fumigador", slug: "fumigador", group: "Instalaciones, acabados y mantenimientos" },

    // Automovilístico
    { name: "Mecánico automotriz", slug: "mecanico", group: "Automovilístico" },
    { name: "Técnico en aire acondicionado automotriz", slug: "aire-automotriz", group: "Automovilístico" },
    { name: "Eléctrico automotriz", slug: "electrico-automotriz", group: "Automovilístico" },
    { name: "Vulcanizador / Llantero", slug: "vulcanizador", group: "Automovilístico" },
    { name: "Tapicero automotriz", slug: "tapicero-automotriz", group: "Automovilístico" },
    { name: "Lavado de autos", slug: "lavado-autos", group: "Automovilístico" },
    { name: "Soldador automotriz", slug: "soldador-automotriz", group: "Automovilístico" },
    { name: "Hojalatero", slug: "hojalatero", group: "Automovilístico" },
    { name: "Yonke", slug: "yonke", group: "Automovilístico" },
    { name: "Grua", slug: "grua", group: "Automovilístico" },

    // Servicios al hogar
    { name: "Limpieza de casas", slug: "limpieza-casas", group: "Servicios al hogar" },
    { name: "Cuidado de adultos mayores", slug: "cuidado-adultos", group: "Servicios al hogar" },
    { name: "Niñera", slug: "ninera", group: "Servicios al hogar" },
    { name: "Cocinero / Chef a domicilio", slug: "chef-domicilio", group: "Servicios al hogar" },
    { name: "Lavandería", slug: "lavanderia", group: "Servicios al hogar" },
    { name: "Casa de servicio", slug: "casa-servicio", group: "Servicios al hogar" },
    { name: "Asilo", slug: "asilo", group: "Servicios al hogar" },

    // Mascotas
    { name: "Veterinaria", slug: "veterinaria", group: "Mascotas" },
    { name: "Entrenador de mascotas", slug: "entrenador-mascotas", group: "Mascotas" },
    { name: "Cuidado de mascotas", slug: "cuidado-mascotas", group: "Mascotas" },
    { name: "Paseador de mascotas", slug: "paseador-mascotas", group: "Mascotas" },

    // Servicios profesionales
    { name: "Contador", slug: "contador", group: "Servicios profesionales" },
    { name: "Abogado", slug: "abogado", group: "Servicios profesionales" },
    { name: "Diseñador de interiores", slug: "disenador-interiores", group: "Servicios profesionales" },
    { name: "Asesor financiero", slug: "asesor-financiero", group: "Servicios profesionales" },
    { name: "Cable", slug: "cable", group: "Servicios profesionales" },
    { name: "Internet", slug: "internet", group: "Servicios profesionales" },

    // Tecnologia, digital y reparaciones
    { name: "Reparacion de linea blanca/Electrodomesticos", slug: "reparacion-electrodomesticos", group: "Tecnologia, digital y reparaciones" },
    { name: "Técnico en informática", slug: "tecnico-informatica", group: "Tecnologia, digital y reparaciones" },
    { name: "Reparación de computadoras", slug: "reparacion-computadoras", group: "Tecnologia, digital y reparaciones" },
    { name: "Diseñador gráfico", slug: "disenador-grafico", group: "Tecnologia, digital y reparaciones" },
    { name: "Programador / Desarrollador web", slug: "programador-web", group: "Tecnologia, digital y reparaciones" },
    { name: "Fotógrafo", slug: "fotografo", group: "Tecnologia, digital y reparaciones" },
    { name: "Videógrafo", slug: "videografo", group: "Tecnologia, digital y reparaciones" },
    { name: "Reparacion de celulares", slug: "reparacion-celulares", group: "Tecnologia, digital y reparaciones" },

    // Artesanales y manuales
    { name: "Sastre / Costurera", slug: "sastre", group: "Artesanales y manuales" },
    { name: "Zapateria", slug: "zapateria", group: "Artesanales y manuales" },
    { name: "Joyería", slug: "joyeria", group: "Artesanales y manuales" },
    { name: "Ceramista", slug: "ceramista", group: "Artesanales y manuales" },
    { name: "Bordador", slug: "bordador", group: "Artesanales y manuales" },
    { name: "Tejedor", slug: "tejedor", group: "Artesanales y manuales" },

    // Deportes
    { name: "Tienda deportiva", slug: "tienda-deportiva", group: "Deportes" },
    { name: "Tienda de bicicletas", slug: "tienda-bicicletas", group: "Deportes" },

    // Compra/Venta
    { name: "Compra/Venta de dólar", slug: "compra-venta-dolar", group: "Compra/Venta" },
    { name: "Compra/Venta General (Tianguis)", slug: "tianguis", group: "Compra/Venta" },
    { name: "Compra de plasticos", slug: "compra-plasticos", group: "Compra/Venta" },
    { name: "Compra de papel", slug: "compra-papel", group: "Compra/Venta" },
    { name: "Compra de fierro", slug: "compra-fierro", group: "Compra/Venta" },
    { name: "Compra de carton", slug: "compra-carton", group: "Compra/Venta" },

    // Comida y bebida
    { name: "Taqueria", slug: "taqueria", group: "Comida y bebida" },
    { name: "Restaurante", slug: "restaurante", group: "Comida y bebida" },
    { name: "Cocina economica", slug: "cocina-economica", group: "Comida y bebida" },
    { name: "Reposteria", slug: "reposteria", group: "Comida y bebida" },
    { name: "Bar", slug: "bar", group: "Comida y bebida" },
    { name: "Cantina", slug: "cantina", group: "Comida y bebida" },
    { name: "Pizzeria", slug: "pizzeria", group: "Comida y bebida" },
    { name: "Neveria", slug: "neveria", group: "Comida y bebida" },
    { name: "Tortilleria", slug: "tortilleria", group: "Comida y bebida" },
    { name: "Carniceria", slug: "carniceria", group: "Comida y bebida" },
    { name: "Panaderia", slug: "panaderia", group: "Comida y bebida" },
    { name: "Dulceria", slug: "dulceria", group: "Comida y bebida" },
    { name: "Cenaduria", slug: "cenaduria", group: "Comida y bebida" },
    { name: "Polleria", slug: "polleria", group: "Comida y bebida" },
    { name: "Depositos", slug: "depositos", group: "Comida y bebida" },
    { name: "Cafeteria", slug: "cafeteria", group: "Comida y bebida" },
    { name: "Aguas", slug: "aguas", group: "Comida y bebida" },
    { name: "Comida china", slug: "comida-china", group: "Comida y bebida" },
    { name: "Loncheria", slug: "loncheria", group: "Comida y bebida" },
    { name: "Queseria", slug: "queseria", group: "Comida y bebida" },
    { name: "Tortas", slug: "tortas", group: "Comida y bebida" },
    { name: "Tamales", slug: "tamales", group: "Comida y bebida" },

    // Comercio general
    { name: "Tienda de abarrotes", slug: "abarrotes", group: "Comercio general" },
    { name: "Tienda de ropa", slug: "tienda-ropa", group: "Comercio general" },
    { name: "Tienda de regalos", slug: "tienda-regalos", group: "Comercio general" },
    { name: "Muebleria", slug: "muebleria", group: "Comercio general" },
    { name: "Ciber", slug: "ciber", group: "Comercio general" },
    { name: "Ferreteria", slug: "ferreteria", group: "Comercio general" },
    { name: "Tienda de musica", slug: "tienda-musica", group: "Comercio general" },
    { name: "Papeleria", slug: "papeleria", group: "Comercio general" },
    { name: "Merceria", slug: "merceria", group: "Comercio general" },
    { name: "Super", slug: "super", group: "Comercio general" },
    { name: "Desechables y plasticos", slug: "desechables", group: "Comercio general" },
    { name: "Lenceria", slug: "lenceria", group: "Comercio general" },

    // Plantas y flores
    { name: "Floreria", slug: "floreria", group: "Plantas y flores" },
    { name: "Vivero", slug: "vivero", group: "Plantas y flores" },

    // Ambulante
    { name: "Trolelotes", slug: "trolelotes", group: "Ambulante" },
    { name: "Raspas", slug: "raspas", group: "Ambulante" },

    // Logística y transporte
    { name: "Chofer privado", slug: "chofer", group: "Logística y transporte" },
    { name: "Repartidor", slug: "repartidor", group: "Logística y transporte" },
    { name: "Mudanzas", slug: "mudanzas", group: "Logística y transporte" },
    { name: "Mensajería", slug: "mensajeria", group: "Logística y transporte" },
    { name: "Transportista", slug: "transportista", group: "Logística y transporte" },
    { name: "Taxi", slug: "taxi", group: "Logística y transporte" },
    { name: "Autobuses", slug: "autobuses", group: "Logística y transporte" },
    { name: "Carga liviana", slug: "carga-liviana", group: "Logística y transporte" },

    // Rurales o tradicionales
    { name: "Agricultor", slug: "agricultor", group: "Rurales o tradicionales" },
    { name: "Ganadero", slug: "ganadero", group: "Rurales o tradicionales" },
    { name: "Apicultor", slug: "apicultor", group: "Rurales o tradicionales" },

    // Salud
    { name: "Medico General", slug: "medico-general", group: "Salud" },
    { name: "Enfermeria", slug: "enfermeria", group: "Salud" },
    { name: "Otorrinolaringologia", slug: "otorrino", group: "Salud" },
    { name: "Podologia", slug: "podologia", group: "Salud" },
    { name: "Pediatria", slug: "pediatra", group: "Salud" },
    { name: "Nutricion", slug: "nutricion", group: "Salud" },
    { name: "Oftalmologia", slug: "oftalmologia", group: "Salud" },
    { name: "Radiologia", slug: "radiologia", group: "Salud" },
    { name: "Farmaceutica", slug: "farmaceutica", group: "Salud" },
    { name: "Traumatologia", slug: "traumatologia", group: "Salud" },
    { name: "Cardiologia", slug: "cardiologia", group: "Salud" },
    { name: "Neurologo", slug: "neurologo", group: "Salud" },
    { name: "Geriatra", slug: "geriatra", group: "Salud" },
    { name: "Dermatologia", slug: "dermatologia", group: "Salud" },

    // Educacion
    { name: "Kinder", slug: "kinder", group: "Educacion" },
    { name: "Escuela", slug: "escuela", group: "Educacion" },
    { name: "Preparatoria", slug: "preparatoria", group: "Educacion" },
    { name: "Universidad", slug: "universidad", group: "Educacion" },
    { name: "Maestro particular / Tutor", slug: "tutor", group: "Educacion" },
    { name: "Idiomas", slug: "idiomas", group: "Educacion" },
    { name: "Clases de musica", slug: "clases-musica", group: "Educacion" },

    // Eventos
    { name: "DJ para eventos", slug: "dj", group: "Eventos" },
    { name: "Sonidista", slug: "sonidista", group: "Eventos" },
    { name: "Montador de escenarios", slug: "montador-escenarios", group: "Eventos" },
    { name: "Meseros", slug: "meseros", group: "Eventos" },
    { name: "Animador", slug: "animador", group: "Eventos" },
    { name: "Mariachi", slug: "mariachi", group: "Eventos" },
    { name: "Banda musical", slug: "banda-musical", group: "Eventos" },
    { name: "Teatro", slug: "teatro", group: "Eventos" },
    { name: "Jardin", slug: "jardin", group: "Eventos" },
    { name: "Salon", slug: "salon", group: "Eventos" },
    { name: "Quinta", slug: "quinta", group: "Eventos" },
    { name: "Finca", slug: "finca", group: "Eventos" },
    { name: "Renta de mobiliario", slug: "renta-mobiliario", group: "Eventos" },

    // Belleza y cuidado personal
    { name: "Cosmeticos", slug: "cosmeticos", group: "Belleza y cuidado personal" },
    { name: "Cuidado de la piel", slug: "cuidado-piel", group: "Belleza y cuidado personal" },
    { name: "Gimnasio", slug: "gimnasio", group: "Belleza y cuidado personal" },
    { name: "Entrenador personal", slug: "entrenador-personal", group: "Belleza y cuidado personal" },
    { name: "Entrenador de deportes", slug: "entrenador-deportes", group: "Belleza y cuidado personal" },
    { name: "Instructor de zumba/fitness", slug: "instructor-fitness", group: "Belleza y cuidado personal" },
    { name: "Estilista", slug: "estilista", group: "Belleza y cuidado personal" },
    { name: "Barberia", slug: "barberia", group: "Belleza y cuidado personal" },
    { name: "Maquillista", slug: "maquillista", group: "Belleza y cuidado personal" },
    { name: "Manicurista / Pedicurista", slug: "manicurista", group: "Belleza y cuidado personal" },
    { name: "Masajista", slug: "masajista", group: "Belleza y cuidado personal" },
    { name: "Tatuajes", slug: "tatuajes", group: "Belleza y cuidado personal" },
    { name: "Lashista", slug: "lashista", group: "Belleza y cuidado personal" },
    { name: "Spa", slug: "spa", group: "Belleza y cuidado personal" },

    // Hospedajes
    { name: "Hotel", slug: "hotel", group: "Hospedajes" },
    { name: "Motel", slug: "motel", group: "Hospedajes" },
    { name: "Airbnb", slug: "airbnb", group: "Hospedajes" },

    // Tramites
    { name: "Visas", slug: "visas", group: "Tramites" },
    { name: "Pasaportes", slug: "pasaportes", group: "Tramites" },
    { name: "Seguros", slug: "seguros", group: "Tramites" },

    // Funerarios
    { name: "Funeraria", slug: "funeraria", group: "Funerarios" },
    { name: "Venta de feretros", slug: "venta-feretros", group: "Funerarios" },
    { name: "Venta de lapidas", slug: "venta-lapidas", group: "Funerarios" },
    { name: "Cementerio", slug: "cementerio", group: "Funerarios" },
    { name: "Panteon", slug: "panteon", group: "Funerarios" },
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