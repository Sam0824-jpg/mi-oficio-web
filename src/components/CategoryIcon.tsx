import { 
  Hammer, Wrench, Zap, Paintbrush, Scissors, Stethoscope, GraduationCap, 
  Utensils, BrickWall, Flower, Hand, Footprints, Sparkles, Anvil, 
  PawPrint, Armchair, Wifi, Pizza, Tv, BookOpen, Shirt, Gem, 
  Monitor, Sofa, Droplet, Cake, Wind, Music, Brush, Dumbbell, 
  IceCream, School, Baby, PartyPopper, ShoppingBasket, 
  LayoutGrid, Car, Home, ChefHat, Coffee, Truck, Tractor, 
  Video, Camera, Smartphone, Shield, Key, Ruler, Briefcase, 
  Calculator, Gavel, Code, Palette, Globe, DollarSign, PenTool, 
  Speaker, Heart, Eye, Bone, Apple
} from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  // Construcción y mantenimiento
  "albanil": BrickWall,
  "plomero": Wrench,
  "electricista": Zap,
  "carpintero": Hammer,
  "herrero": Anvil,
  "soldador": Anvil, // Using Anvil as fallback for welding
  "yesero": Paintbrush,
  "pintor": Paintbrush,
  "instalador-pisos": LayoutGrid,
  "instalador-aire": Wind,
  "instalador-paneles": Zap,
  "techador": Home,
  "jardinero": Flower,
  "instalador-ventanas": LayoutGrid,
  "canceleria": LayoutGrid,
  "maestro-obra": Ruler,
  "operador-maquinaria": Tractor,
  "cerrajero": Key,

  // Automovilístico
  "mecanico": Car,
  "aire-automotriz": Wind,
  "electrico-automotriz": Zap,
  "vulcanizador": Car,
  "tapicero-automotriz": Armchair,
  "lavado-autos": Droplet,
  "soldador-automotriz": Anvil,
  "hojalatero": Car,

  // Servicios al hogar
  "limpieza-casas": Sparkles,
  "cuidado-adultos": Heart,
  "ninera": Baby,
  "chef-domicilio": ChefHat,
  "lavanderia": Shirt,
  "fumigador": Sparkles,
  "cuidado-mascotas": PawPrint,
  "entrenador-perros": PawPrint,

  // Servicios profesionales y técnicos
  "contador": Calculator,
  "abogado": Gavel,
  "tecnico-informatica": Monitor,
  "disenador-grafico": Palette,
  "programador-web": Code,
  "disenador-interiores": Sofa,
  "fotografo": Camera,
  "videografo": Video,
  "asesor-financiero": DollarSign,
  "reparador-celulares": Smartphone,
  "camaras-seguridad": Shield,
  "tecnico-electrodomesticos": Tv,

  // Artesanales y manuales
  "sastre": Scissors,
  "zapatero": Footprints,
  "joyeria": Gem,
  "ceramista": Coffee,
  "bordador": Scissors,
  "tejedor": Scissors,

  // Comida
  "taqueria": Utensils,
  "restaurant": Utensils,
  "cocina-economica": Utensils,
  "reposteria": Cake,
  "chef-privado": ChefHat,
  "mesero": Utensils,
  "bar": Utensils, // Glass icon not available in all sets, using Utensils
  "cantinero": Utensils,
  "pizzeria": Pizza,
  "neveria": IceCream,
  "tortilleria": Utensils,
  "carniceria": ChefHat,
  "panaderia": Cake,
  "dulceria": Cake,

  // Comercio general
  "abarrotes": ShoppingBasket,
  "tienda-ropa": Shirt,
  "muebleria": Armchair,
  "florerias": Flower,
  "ciber": Monitor,
  "ferreteria": Hammer,
  "tienda-musica": Music,

  // Belleza
  "estilista": Scissors,
  "barberia": Scissors,
  "maquillista": Brush,
  "manicurista": Hand,
  "masajista": Hand,
  "tatuajes": PenTool,
  "lashista": Eye,

  // Logística y transporte
  "chofer": Car,
  "repartidor": Truck,
  "mudanzas": Truck,
  "mensajeria": Briefcase,
  "transportista": Truck,

  // Rurales o tradicionales
  "agricultor": Tractor,
  "ganadero": PawPrint,
  "apicultor": Flower,

  // Salud
  "medico-general": Stethoscope,
  "otorrino": Stethoscope,
  "podologo": Footprints,
  "pediatra": Baby,
  "nutricion": Apple,
  "oftalmologo": Eye,
  "radiologo": Bone,

  // Educacion
  "kinder": Baby,
  "escuela": School,
  "preparatoria": BookOpen,
  "universidad": GraduationCap,
  "tutor": BookOpen,
  "clases-ingles": Globe,
  "clases-musica": Music,

  // Otros
  "dj": Music,
  "sonidista": Speaker,
  "montador-escenarios": Hammer,
  "entrenador-personal": Dumbbell,
  "instructor-fitness": Dumbbell,
  "animador-infantil": PartyPopper,
  "gimnasio": Dumbbell,
  "veterinaria": PawPrint,
  "cable-internet": Wifi,
  "funerarias": Home,
  "fincas-eventos": PartyPopper,
  
  // Fallback
  "default": LayoutGrid
};

interface CategoryIconProps {
  slug: string;
  className?: string;
}

export function CategoryIcon({ slug, className }: CategoryIconProps) {
  const Icon = iconMap[slug] || iconMap["default"];
  return <Icon className={className} />;
}
