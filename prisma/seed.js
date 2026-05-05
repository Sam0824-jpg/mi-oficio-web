import { PrismaClient } from '../src/generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  // 1. Crear Categorías
  const categories = [
    {
      "name": "Bazar",
      "slug": "bazar",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Tienda de ropa",
      "slug": "tienda-de-ropa",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Outlet",
      "slug": "outlet",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Boutique",
      "slug": "boutique",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Joyería",
      "slug": "joyeria",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Zapatería",
      "slug": "zapateria",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Lencería / Corsetería",
      "slug": "lenceria-corseteria",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Uniformes",
      "slug": "uniformes",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Sombrerería",
      "slug": "sombrereria",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Renta de trajes / smoking",
      "slug": "renta-de-trajes-smoking",
      "group": "Ropa, calzado y accesorios"
    },
    {
      "name": "Cine",
      "slug": "cine",
      "group": "Entretenimiento y diversiones"
    },
    {
      "name": "Parque de diversiones",
      "slug": "parque-de-diversiones",
      "group": "Entretenimiento y diversiones"
    },
    {
      "name": "Centro de diversiones",
      "slug": "centro-de-diversiones",
      "group": "Entretenimiento y diversiones"
    },
    {
      "name": "Go-karts",
      "slug": "go-karts",
      "group": "Entretenimiento y diversiones"
    },
    {
      "name": "Gotcha",
      "slug": "gotcha",
      "group": "Entretenimiento y diversiones"
    },
    {
      "name": "Balneario",
      "slug": "balneario",
      "group": "Entretenimiento y diversiones"
    },
    {
      "name": "Fotografía",
      "slug": "fotografia",
      "group": "Fotografía, video y edición"
    },
    {
      "name": "Videografo",
      "slug": "videografo",
      "group": "Fotografía, video y edición"
    },
    {
      "name": "Edición de videos",
      "slug": "edicion-de-videos",
      "group": "Fotografía, video y edición"
    },
    {
      "name": "Edición de imágenes",
      "slug": "edicion-de-imagenes",
      "group": "Fotografía, video y edición"
    },
    {
      "name": "Revelado de fotos digitales",
      "slug": "revelado-de-fotos-digitales",
      "group": "Fotografía, video y edición"
    },
    {
      "name": "Estudio fotográfico",
      "slug": "estudio-fotografico",
      "group": "Fotografía, video y edición"
    },
    {
      "name": "Venta de marcos",
      "slug": "venta-de-marcos",
      "group": "Fotografía, video y edición"
    },
    {
      "name": "Bordado en madera",
      "slug": "bordado-en-madera",
      "group": "Serigrafía, grabado, imprenta y publicidad"
    },
    {
      "name": "Serigrafía en madera",
      "slug": "serigrafia-en-madera",
      "group": "Serigrafía, grabado, imprenta y publicidad"
    },
    {
      "name": "Grabado en madera",
      "slug": "grabado-en-madera",
      "group": "Serigrafía, grabado, imprenta y publicidad"
    },
    {
      "name": "Rotulista",
      "slug": "rotulista",
      "group": "Serigrafía, grabado, imprenta y publicidad"
    },
    {
      "name": "Imprenta Offset / Digital",
      "slug": "imprenta-offset-digital",
      "group": "Serigrafía, grabado, imprenta y publicidad"
    },
    {
      "name": "Volantero",
      "slug": "volantero",
      "group": "Serigrafía, grabado, imprenta y publicidad"
    },
    {
      "name": "Agencia de Marketing Digital",
      "slug": "agencia-de-marketing-digital",
      "group": "Serigrafía, grabado, imprenta y publicidad"
    },
    {
      "name": "Cementos",
      "slug": "cementos",
      "group": "Materiales y acabados"
    },
    {
      "name": "Venta de pisos",
      "slug": "venta-de-pisos",
      "group": "Materiales y acabados"
    },
    {
      "name": "Venta de porcelana",
      "slug": "venta-de-porcelana",
      "group": "Materiales y acabados"
    },
    {
      "name": "Vidriería",
      "slug": "vidrieria",
      "group": "Materiales y acabados"
    },
    {
      "name": "Ferretería",
      "slug": "ferreteria",
      "group": "Materiales y acabados"
    },
    {
      "name": "Maderería",
      "slug": "madereria",
      "group": "Materiales y acabados"
    },
    {
      "name": "Pinturas",
      "slug": "pinturas",
      "group": "Materiales y acabados"
    },
    {
      "name": "Impermeabilizantes",
      "slug": "impermeabilizantes",
      "group": "Materiales y acabados"
    },
    {
      "name": "Perfiles",
      "slug": "perfiles",
      "group": "Materiales y acabados"
    },
    {
      "name": "Aceros",
      "slug": "aceros",
      "group": "Materiales y acabados"
    },
    {
      "name": "Tornillería",
      "slug": "tornilleria",
      "group": "Materiales y acabados"
    },
    {
      "name": "Marmolería",
      "slug": "marmoleria",
      "group": "Materiales y acabados"
    },
    {
      "name": "Albañil",
      "slug": "albanil",
      "group": "Construcción"
    },
    {
      "name": "Yesero",
      "slug": "yesero",
      "group": "Construcción"
    },
    {
      "name": "Tablaroca",
      "slug": "tablaroca",
      "group": "Construcción"
    },
    {
      "name": "Maestro de obra",
      "slug": "maestro-de-obra",
      "group": "Construcción"
    },
    {
      "name": "Arquitecto",
      "slug": "arquitecto",
      "group": "Construcción"
    },
    {
      "name": "Operador de maquinaria pesada",
      "slug": "operador-de-maquinaria-pesada",
      "group": "Construcción"
    },
    {
      "name": "Topógrafo",
      "slug": "topografo",
      "group": "Construcción"
    },
    {
      "name": "Electricista",
      "slug": "electricista",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Plomero",
      "slug": "plomero",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Pintor",
      "slug": "pintor",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Carpintero",
      "slug": "carpintero",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Instalador de pisos",
      "slug": "instalador-de-pisos",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Herrero",
      "slug": "herrero",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Soldador",
      "slug": "soldador",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Instalador de aire acondicionado",
      "slug": "instalador-de-aire-acondicionado",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Instalador de ventanas y puertas",
      "slug": "instalador-de-ventanas-y-puertas",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Instalador de cancelería / aluminio",
      "slug": "instalador-de-canceleria-aluminio",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Instalador de paneles solares",
      "slug": "instalador-de-paneles-solares",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Techador",
      "slug": "techador",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Jardinero / Podador",
      "slug": "jardinero-podador",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Instalador de cámaras de seguridad",
      "slug": "instalador-de-camaras-de-seguridad",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Cerrajero",
      "slug": "cerrajero",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Fumigador",
      "slug": "fumigador",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Afilador",
      "slug": "afilador",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Zapatero",
      "slug": "zapatero",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Tapicero de muebles",
      "slug": "tapicero-de-muebles",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Bolero",
      "slug": "bolero",
      "group": "Instalaciones, mantenimientos y reparaciones"
    },
    {
      "name": "Taller de autos",
      "slug": "taller-de-autos",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Taller de motos",
      "slug": "taller-de-motos",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Técnico en aire acondicionado automotriz",
      "slug": "tecnico-en-aire-acondicionado-automotriz",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Eléctrico automotriz",
      "slug": "electrico-automotriz",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Vulcanizador / Llantero",
      "slug": "vulcanizador-llantero",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Tapicero automotriz",
      "slug": "tapicero-automotriz",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Lavado de autos",
      "slug": "lavado-de-autos",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Alarmas vehiculares",
      "slug": "alarmas-vehiculares",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Instalación de sonidos",
      "slug": "instalacion-de-sonidos",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Soldador automotriz",
      "slug": "soldador-automotriz",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Hojalatero",
      "slug": "hojalatero",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Yonke / Deshuesadero",
      "slug": "yonke-deshuesadero",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Grua",
      "slug": "grua",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Alineación y balanceo",
      "slug": "alineacion-y-balanceo",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Mofles",
      "slug": "mofles",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Refaccionaria",
      "slug": "refaccionaria",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Lubricantes",
      "slug": "lubricantes",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Aceites",
      "slug": "aceites",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Frenos y suspensiones",
      "slug": "frenos-y-suspensiones",
      "group": "Vehículos, materiales y piezas"
    },
    {
      "name": "Bordado textil",
      "slug": "bordado-textil",
      "group": "Telas, confección y bordado"
    },
    {
      "name": "Serigrafia textil",
      "slug": "serigrafia-textil",
      "group": "Telas, confección y bordado"
    },
    {
      "name": "Mercería",
      "slug": "merceria",
      "group": "Telas, confección y bordado"
    },
    {
      "name": "Bordados",
      "slug": "bordados",
      "group": "Telas, confección y bordado"
    },
    {
      "name": "Telas",
      "slug": "telas",
      "group": "Telas, confección y bordado"
    },
    {
      "name": "Sastre",
      "slug": "sastre",
      "group": "Telas, confección y bordado"
    },
    {
      "name": "Costurera",
      "slug": "costurera",
      "group": "Telas, confección y bordado"
    },
    {
      "name": "Limpieza de casas",
      "slug": "limpieza-de-casas",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Cuidado de adultos mayores",
      "slug": "cuidado-de-adultos-mayores",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Niñera",
      "slug": "ninera",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Cocinero / Chef a domicilio",
      "slug": "cocinero-chef-a-domicilio",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Lavandería",
      "slug": "lavanderia",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Detergentes",
      "slug": "detergentes",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Lavado de tinacos y cisternas",
      "slug": "lavado-de-tinacos-y-cisternas",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Limpieza de alfombras y salas",
      "slug": "limpieza-de-alfombras-y-salas",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Limpieza de fosas sépticas",
      "slug": "limpieza-de-fosas-septicas",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Sanitización y desinfección",
      "slug": "sanitizacion-y-desinfeccion",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Limpieza de vidrios",
      "slug": "limpieza-de-vidrios",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Venta de productos de limpieza",
      "slug": "venta-de-productos-de-limpieza",
      "group": "Servicios al hogar y limpieza general"
    },
    {
      "name": "Papelería",
      "slug": "papeleria",
      "group": "Regalos, artículos festivos y escolares"
    },
    {
      "name": "Tienda de regalos",
      "slug": "tienda-de-regalos",
      "group": "Regalos, artículos festivos y escolares"
    },
    {
      "name": "Piñatería",
      "slug": "pinateria",
      "group": "Regalos, artículos festivos y escolares"
    },
    {
      "name": "Veterinaria",
      "slug": "veterinaria",
      "group": "Mascotas"
    },
    {
      "name": "Entrenador de mascotas",
      "slug": "entrenador-de-mascotas",
      "group": "Mascotas"
    },
    {
      "name": "Cuidado de mascotas",
      "slug": "cuidado-de-mascotas",
      "group": "Mascotas"
    },
    {
      "name": "Paseador de mascotas",
      "slug": "paseador-de-mascotas",
      "group": "Mascotas"
    },
    {
      "name": "Croquetería",
      "slug": "croqueteria",
      "group": "Mascotas"
    },
    {
      "name": "Guardia de seguridad privada",
      "slug": "guardia-de-seguridad-privada",
      "group": "Seguridad y vigilancia"
    },
    {
      "name": "Velador",
      "slug": "velador",
      "group": "Seguridad y vigilancia"
    },
    {
      "name": "Escolta",
      "slug": "escolta",
      "group": "Seguridad y vigilancia"
    },
    {
      "name": "Guardaespaldas",
      "slug": "guardaespaldas",
      "group": "Seguridad y vigilancia"
    },
    {
      "name": "Investigador privado",
      "slug": "investigador-privado",
      "group": "Seguridad y vigilancia"
    },
    {
      "name": "Venta de alarmas",
      "slug": "venta-de-alarmas",
      "group": "Seguridad y vigilancia"
    },
    {
      "name": "Venta de cercas eléctricas",
      "slug": "venta-de-cercas-electricas",
      "group": "Seguridad y vigilancia"
    },
    {
      "name": "Contador",
      "slug": "contador",
      "group": "Servicios profesionales"
    },
    {
      "name": "Abogado",
      "slug": "abogado",
      "group": "Servicios profesionales"
    },
    {
      "name": "Diseñador de interiores",
      "slug": "disenador-de-interiores",
      "group": "Servicios profesionales"
    },
    {
      "name": "Asesor financiero",
      "slug": "asesor-financiero",
      "group": "Servicios profesionales"
    },
    {
      "name": "Cable",
      "slug": "cable",
      "group": "Servicios profesionales"
    },
    {
      "name": "Internet",
      "slug": "internet",
      "group": "Servicios profesionales"
    },
    {
      "name": "Asesoría legal",
      "slug": "asesoria-legal",
      "group": "Servicios profesionales"
    },
    {
      "name": "Inmobiliaria",
      "slug": "inmobiliaria",
      "group": "Servicios profesionales"
    },
    {
      "name": "Reparación de linea blanca / Electrodomésticos",
      "slug": "reparacion-de-linea-blanca-electrodomesticos",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Técnico en informática",
      "slug": "tecnico-en-informatica",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Reparación de computadoras",
      "slug": "reparacion-de-computadoras",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Diseñador gráfico",
      "slug": "disenador-grafico",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Programador / Desarrollador web",
      "slug": "programador-desarrollador-web",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Reparación de celulares",
      "slug": "reparacion-de-celulares",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Accesorios para celulares",
      "slug": "accesorios-para-celulares",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Impresiones 3D",
      "slug": "impresiones-3d",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Activaciones",
      "slug": "activaciones",
      "group": "Tecnología, digital y reparaciones electrónicas"
    },
    {
      "name": "Ceramista",
      "slug": "ceramista",
      "group": "Artesanales, manuales y joyería"
    },
    {
      "name": "Joyería artesanal",
      "slug": "joyeria-artesanal",
      "group": "Artesanales, manuales y joyería"
    },
    {
      "name": "Relojería",
      "slug": "relojeria",
      "group": "Artesanales, manuales y joyería"
    },
    {
      "name": "Relojero",
      "slug": "relojero",
      "group": "Artesanales, manuales y joyería"
    },
    {
      "name": "Tienda deportiva",
      "slug": "tienda-deportiva",
      "group": "Deportes"
    },
    {
      "name": "Tienda de bicicletas",
      "slug": "tienda-de-bicicletas",
      "group": "Deportes"
    },
    {
      "name": "Uniformes deportivos",
      "slug": "uniformes-deportivos",
      "group": "Deportes"
    },
    {
      "name": "Accesorios deportivos",
      "slug": "accesorios-deportivos",
      "group": "Deportes"
    },
    {
      "name": "Casa de cambio",
      "slug": "casa-de-cambio",
      "group": "Compra y venta"
    },
    {
      "name": "Compra de plásticos",
      "slug": "compra-de-plasticos",
      "group": "Compra y venta"
    },
    {
      "name": "Compra de papel",
      "slug": "compra-de-papel",
      "group": "Compra y venta"
    },
    {
      "name": "Compra de fierro",
      "slug": "compra-de-fierro",
      "group": "Compra y venta"
    },
    {
      "name": "Compra de carton",
      "slug": "compra-de-carton",
      "group": "Compra y venta"
    },
    {
      "name": "Compra de cobre",
      "slug": "compra-de-cobre",
      "group": "Compra y venta"
    },
    {
      "name": "Compra de aluminio",
      "slug": "compra-de-aluminio",
      "group": "Compra y venta"
    },
    {
      "name": "Casa de empeño",
      "slug": "casa-de-empeno",
      "group": "Compra y venta"
    },
    {
      "name": "Fierro viejo / Chatarrero",
      "slug": "fierro-viejo-chatarrero",
      "group": "Compra y venta"
    },
    {
      "name": "Taqueria",
      "slug": "taqueria",
      "group": "Comida y bebida"
    },
    {
      "name": "Restaurante",
      "slug": "restaurante",
      "group": "Comida y bebida"
    },
    {
      "name": "Cocina economica",
      "slug": "cocina-economica",
      "group": "Comida y bebida"
    },
    {
      "name": "Repostería",
      "slug": "reposteria",
      "group": "Comida y bebida"
    },
    {
      "name": "Bar",
      "slug": "bar",
      "group": "Comida y bebida"
    },
    {
      "name": "Cantina",
      "slug": "cantina",
      "group": "Comida y bebida"
    },
    {
      "name": "Pizzeria",
      "slug": "pizzeria",
      "group": "Comida y bebida"
    },
    {
      "name": "Neveria",
      "slug": "neveria",
      "group": "Comida y bebida"
    },
    {
      "name": "Tortillería",
      "slug": "tortilleria",
      "group": "Comida y bebida"
    },
    {
      "name": "Carniceria",
      "slug": "carniceria",
      "group": "Comida y bebida"
    },
    {
      "name": "Panadería",
      "slug": "panaderia",
      "group": "Comida y bebida"
    },
    {
      "name": "Dulcería",
      "slug": "dulceria",
      "group": "Comida y bebida"
    },
    {
      "name": "Cenaduría",
      "slug": "cenaduria",
      "group": "Comida y bebida"
    },
    {
      "name": "Polleria",
      "slug": "polleria",
      "group": "Comida y bebida"
    },
    {
      "name": "Depósitos",
      "slug": "depositos",
      "group": "Comida y bebida"
    },
    {
      "name": "Cafeteria",
      "slug": "cafeteria",
      "group": "Comida y bebida"
    },
    {
      "name": "Aguas frescas",
      "slug": "aguas-frescas",
      "group": "Comida y bebida"
    },
    {
      "name": "Comida china",
      "slug": "comida-china",
      "group": "Comida y bebida"
    },
    {
      "name": "Lonchería",
      "slug": "loncheria",
      "group": "Comida y bebida"
    },
    {
      "name": "Quesería",
      "slug": "queseria",
      "group": "Comida y bebida"
    },
    {
      "name": "Purificadora",
      "slug": "purificadora",
      "group": "Comida y bebida"
    },
    {
      "name": "Suplementos",
      "slug": "suplementos",
      "group": "Comida y bebida"
    },
    {
      "name": "Energéticos",
      "slug": "energeticos",
      "group": "Comida y bebida"
    },
    {
      "name": "Jugos y licuados",
      "slug": "jugos-y-licuados",
      "group": "Comida y bebida"
    },
    {
      "name": "Peletería",
      "slug": "peleteria",
      "group": "Comida y bebida"
    },
    {
      "name": "Mariscos",
      "slug": "mariscos",
      "group": "Comida y bebida"
    },
    {
      "name": "Frutería",
      "slug": "fruteria",
      "group": "Comida y bebida"
    },
    {
      "name": "Fonda",
      "slug": "fonda",
      "group": "Comida y bebida"
    },
    {
      "name": "Pescadería",
      "slug": "pescaderia",
      "group": "Comida y bebida"
    },
    {
      "name": "Otros (hamburguesas, tortas, gorditas, etc.)",
      "slug": "otros-hamburguesas-tortas-gorditas-etc",
      "group": "Comida y bebida"
    },
    {
      "name": "Tienda de abarrotes",
      "slug": "tienda-de-abarrotes",
      "group": "Comercio general"
    },
    {
      "name": "Mueblería",
      "slug": "muebleria",
      "group": "Comercio general"
    },
    {
      "name": "Ciber",
      "slug": "ciber",
      "group": "Comercio general"
    },
    {
      "name": "Tienda de musica",
      "slug": "tienda-de-musica",
      "group": "Comercio general"
    },
    {
      "name": "Super",
      "slug": "super",
      "group": "Comercio general"
    },
    {
      "name": "Supermercado",
      "slug": "supermercado",
      "group": "Comercio general"
    },
    {
      "name": "Desechables y plásticos",
      "slug": "desechables-y-plasticos",
      "group": "Comercio general"
    },
    {
      "name": "Estacionamientos",
      "slug": "estacionamientos",
      "group": "Comercio general"
    },
    {
      "name": "Tiendas de conveniencia",
      "slug": "tiendas-de-conveniencia",
      "group": "Comercio general"
    },
    {
      "name": "Tienda china",
      "slug": "tienda-china",
      "group": "Comercio general"
    },
    {
      "name": "Gasera",
      "slug": "gasera",
      "group": "Comercio general"
    },
    {
      "name": "Floreria",
      "slug": "floreria",
      "group": "Plantas y flores"
    },
    {
      "name": "Vivero",
      "slug": "vivero",
      "group": "Plantas y flores"
    },
    {
      "name": "Carrito de elotes",
      "slug": "carrito-de-elotes",
      "group": "Ambulante"
    },
    {
      "name": "Carrito de raspas",
      "slug": "carrito-de-raspas",
      "group": "Ambulante"
    },
    {
      "name": "Chofer privado",
      "slug": "chofer-privado",
      "group": "Logística y transporte"
    },
    {
      "name": "Repartidor",
      "slug": "repartidor",
      "group": "Logística y transporte"
    },
    {
      "name": "Mudanzas",
      "slug": "mudanzas",
      "group": "Logística y transporte"
    },
    {
      "name": "Mensajería",
      "slug": "mensajeria",
      "group": "Logística y transporte"
    },
    {
      "name": "Transportista",
      "slug": "transportista",
      "group": "Logística y transporte"
    },
    {
      "name": "Taxi",
      "slug": "taxi",
      "group": "Logística y transporte"
    },
    {
      "name": "Autobuses",
      "slug": "autobuses",
      "group": "Logística y transporte"
    },
    {
      "name": "Carga liviana",
      "slug": "carga-liviana",
      "group": "Logística y transporte"
    },
    {
      "name": "Agricultor",
      "slug": "agricultor",
      "group": "Rurales o tradicionales"
    },
    {
      "name": "Ganadero",
      "slug": "ganadero",
      "group": "Rurales o tradicionales"
    },
    {
      "name": "Apicultor",
      "slug": "apicultor",
      "group": "Rurales o tradicionales"
    },
    {
      "name": "Forrajería",
      "slug": "forrajeria",
      "group": "Rurales o tradicionales"
    },
    {
      "name": "Medico General",
      "slug": "medico-general",
      "group": "Salud"
    },
    {
      "name": "Enfermería",
      "slug": "enfermeria",
      "group": "Salud"
    },
    {
      "name": "Otorrinolaringologia",
      "slug": "otorrinolaringologia",
      "group": "Salud"
    },
    {
      "name": "Podologia",
      "slug": "podologia",
      "group": "Salud"
    },
    {
      "name": "Pediatria",
      "slug": "pediatria",
      "group": "Salud"
    },
    {
      "name": "Nutrición",
      "slug": "nutricion",
      "group": "Salud"
    },
    {
      "name": "Oftalmologia",
      "slug": "oftalmologia",
      "group": "Salud"
    },
    {
      "name": "Radiologia",
      "slug": "radiologia",
      "group": "Salud"
    },
    {
      "name": "Farmaceutica",
      "slug": "farmaceutica",
      "group": "Salud"
    },
    {
      "name": "Traumatologia",
      "slug": "traumatologia",
      "group": "Salud"
    },
    {
      "name": "Cardiologia",
      "slug": "cardiologia",
      "group": "Salud"
    },
    {
      "name": "Neurologo",
      "slug": "neurologo",
      "group": "Salud"
    },
    {
      "name": "Geriatra",
      "slug": "geriatra",
      "group": "Salud"
    },
    {
      "name": "Dermatologia",
      "slug": "dermatologia",
      "group": "Salud"
    },
    {
      "name": "Dentista",
      "slug": "dentista",
      "group": "Salud"
    },
    {
      "name": "Psicologo",
      "slug": "psicologo",
      "group": "Salud"
    },
    {
      "name": "Psiquiatra",
      "slug": "psiquiatra",
      "group": "Salud"
    },
    {
      "name": "Oculista",
      "slug": "oculista",
      "group": "Salud"
    },
    {
      "name": "Optica",
      "slug": "optica",
      "group": "Salud"
    },
    {
      "name": "Quiropráctico",
      "slug": "quiropractico",
      "group": "Salud"
    },
    {
      "name": "Medico estetico",
      "slug": "medico-estetico",
      "group": "Salud"
    },
    {
      "name": "Centro de Rehabilitación",
      "slug": "centro-de-rehabilitacion",
      "group": "Salud"
    },
    {
      "name": "Ortopedia",
      "slug": "ortopedia",
      "group": "Salud"
    },
    {
      "name": "Laboratorio / Análisis clínicos",
      "slug": "laboratorio-analisis-clinicos",
      "group": "Salud"
    },
    {
      "name": "Ortopédicos / Equipo Médico",
      "slug": "ortopedicos-equipo-medico",
      "group": "Salud"
    },
    {
      "name": "Kinder",
      "slug": "kinder",
      "group": "Educación y enseñanza"
    },
    {
      "name": "Escuela",
      "slug": "escuela",
      "group": "Educación y enseñanza"
    },
    {
      "name": "Preparatoria",
      "slug": "preparatoria",
      "group": "Educación y enseñanza"
    },
    {
      "name": "Universidad",
      "slug": "universidad",
      "group": "Educación y enseñanza"
    },
    {
      "name": "Maestro particular / Tutor",
      "slug": "maestro-particular-tutor",
      "group": "Educación y enseñanza"
    },
    {
      "name": "Idiomas",
      "slug": "idiomas",
      "group": "Educación y enseñanza"
    },
    {
      "name": "Clases de musica",
      "slug": "clases-de-musica",
      "group": "Educación y enseñanza"
    },
    {
      "name": "Academia de pintura",
      "slug": "academia-de-pintura",
      "group": "Educación y enseñanza"
    },
    {
      "name": "Academia de baile",
      "slug": "academia-de-baile",
      "group": "Educación y enseñanza"
    },
    {
      "name": "DJ para eventos",
      "slug": "dj-para-eventos",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Sonidista",
      "slug": "sonidista",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Montador de escenarios",
      "slug": "montador-de-escenarios",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Meseros",
      "slug": "meseros",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Animador",
      "slug": "animador",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Mariachi",
      "slug": "mariachi",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Banda musical",
      "slug": "banda-musical",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Teatro",
      "slug": "teatro",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Jardin",
      "slug": "jardin",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Salon",
      "slug": "salon",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Quinta",
      "slug": "quinta",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Finca",
      "slug": "finca",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Renta de mobiliario",
      "slug": "renta-de-mobiliario",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Renta de inflables / brincolines",
      "slug": "renta-de-inflables-brincolines",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Renta de rocolas",
      "slug": "renta-de-rocolas",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Payaso",
      "slug": "payaso",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Decoraciones",
      "slug": "decoraciones",
      "group": "Eventos y decoraciones"
    },
    {
      "name": "Cosméticos",
      "slug": "cosmeticos",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Cuidado de la piel",
      "slug": "cuidado-de-la-piel",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Gimnasio",
      "slug": "gimnasio",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Entrenador personal",
      "slug": "entrenador-personal",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Coach deportivo",
      "slug": "coach-deportivo",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Instructor de zumba/fitness",
      "slug": "instructor-de-zumba-fitness",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Estilista",
      "slug": "estilista",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Barberia",
      "slug": "barberia",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Maquillista",
      "slug": "maquillista",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Manicurista",
      "slug": "manicurista",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Pedicurista",
      "slug": "pedicurista",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Masajista",
      "slug": "masajista",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Tatuajes",
      "slug": "tatuajes",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Lashista",
      "slug": "lashista",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Spa",
      "slug": "spa",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Salón de belleza",
      "slug": "salon-de-belleza",
      "group": "Belleza y cuidado personal"
    },
    {
      "name": "Hotel",
      "slug": "hotel",
      "group": "Hospedajes, viajes y turismo"
    },
    {
      "name": "Motel",
      "slug": "motel",
      "group": "Hospedajes, viajes y turismo"
    },
    {
      "name": "Airbnb",
      "slug": "airbnb",
      "group": "Hospedajes, viajes y turismo"
    },
    {
      "name": "Casa de servicio",
      "slug": "casa-de-servicio",
      "group": "Hospedajes, viajes y turismo"
    },
    {
      "name": "Asilo",
      "slug": "asilo",
      "group": "Hospedajes, viajes y turismo"
    },
    {
      "name": "Cabañas",
      "slug": "cabanas",
      "group": "Hospedajes, viajes y turismo"
    },
    {
      "name": "Departamentos",
      "slug": "departamentos",
      "group": "Hospedajes, viajes y turismo"
    },
    {
      "name": "Agencia de viajes",
      "slug": "agencia-de-viajes",
      "group": "Hospedajes, viajes y turismo"
    },
    {
      "name": "Visas",
      "slug": "visas",
      "group": "Trámites y servicios públicos"
    },
    {
      "name": "Pasaportes",
      "slug": "pasaportes",
      "group": "Trámites y servicios públicos"
    },
    {
      "name": "Seguros",
      "slug": "seguros",
      "group": "Trámites y servicios públicos"
    },
    {
      "name": "Gestor vehicular",
      "slug": "gestor-vehicular",
      "group": "Trámites y servicios públicos"
    },
    {
      "name": "Notaría publica",
      "slug": "notaria-publica",
      "group": "Trámites y servicios públicos"
    },
    {
      "name": "Corredor publico",
      "slug": "corredor-publico",
      "group": "Trámites y servicios públicos"
    },

    {
      "name": "Funeraria",
      "slug": "funeraria",
      "group": "Funerarios"
    },
    {
      "name": "Venta de féretros",
      "slug": "venta-de-feretros",
      "group": "Funerarios"
    },
    {
      "name": "Venta de lapidas",
      "slug": "venta-de-lapidas",
      "group": "Funerarios"
    },
    {
      "name": "Cementerio / Panteón",
      "slug": "cementerio-panteon",
      "group": "Funerarios"
    }
  ];

  console.log(`Seeding categories... found ${categories.length} categories.`);

  // Upsert categories — skip on name conflict (P2002)
  for (const cat of categories) {
    try {
      await prisma.category.upsert({
        where: { slug: cat.slug },
        update: { group: cat.group }, // only update group, not name to avoid unique conflicts
        create: { name: cat.name, slug: cat.slug, group: cat.group }
      });
    } catch (e) {
      if (e.code === 'P2002') {
        console.log(`  Skipping duplicate name: "${cat.name}" (slug: ${cat.slug})`);
      } else {
        throw e;
      }
    }
  }

  // 2. Set default permissions for existing plans (Optional)
  console.log('Categories seeded successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
