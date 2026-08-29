export type SchoolEntry = {
  nombre: string;
  direccion: string;
  fechas: string;
  titulo: string;
};

export type JobEntry = {
  compania: string;
  puesto: string;
  direccion: string;
  telefono: string;
  jefe: string;
  sueldo: string;
  motivo: string;
  fechas: string;
};

export type ApplicationFormData = {
  personal: {
    apellidoPaterno: string;
    apellidoMaterno: string;
    nombre: string;
    edad: string;
    sexo: string;
    domicilio: string;
    colonia: string;
    cp: string;
    municipio: string;
    telefono: string;
    email: string;
    fechaNacimiento: string;
    lugarNacimiento: string;
    nacionalidad: string;
    estadoCivil: string;
    estatura: string;
    peso: string;
    viveCon: string;
  };
  documentacion: {
    curp: string;
    rfc: string;
    nss: string;
    afore: string;
    licencia: string;
    licenciaNo: string;
  };
  salud: {
    estadoSalud: string;
    enfermedadCronica: string;
    deporte: string;
    pasatiempo: string;
    metaVida: string;
  };
  escolaridad: {
    primaria: SchoolEntry;
    secundaria: SchoolEntry;
    preparatoria: SchoolEntry;
    profesional: SchoolEntry;
  };
  conocimientos: {
    idiomas: string;
    software: string;
    maquinaria: string;
    otrosTrabajos: string;
  };
  empleo: {
    ultimoEmpleo: JobEntry;
    penultimoEmpleo: JobEntry;
  };
  general: {
    ingresos: string;
    conyugeTrabaja: string;
    casaPropia: string;
    renta: string;
    auto: string;
    deudas: string;
  };
};

export const INITIAL_APPLICATION_FORM: ApplicationFormData = {
  personal: {
    apellidoPaterno: "",
    apellidoMaterno: "",
    nombre: "",
    edad: "",
    sexo: "",
    domicilio: "",
    colonia: "",
    cp: "",
    municipio: "",
    telefono: "",
    email: "",
    fechaNacimiento: "",
    lugarNacimiento: "",
    nacionalidad: "",
    estadoCivil: "",
    estatura: "",
    peso: "",
    viveCon: "",
  },
  documentacion: {
    curp: "",
    rfc: "",
    nss: "",
    afore: "",
    licencia: "",
    licenciaNo: "",
  },
  salud: {
    estadoSalud: "",
    enfermedadCronica: "",
    deporte: "",
    pasatiempo: "",
    metaVida: "",
  },
  escolaridad: {
    primaria: { nombre: "", direccion: "", fechas: "", titulo: "" },
    secundaria: { nombre: "", direccion: "", fechas: "", titulo: "" },
    preparatoria: { nombre: "", direccion: "", fechas: "", titulo: "" },
    profesional: { nombre: "", direccion: "", fechas: "", titulo: "" },
  },
  conocimientos: {
    idiomas: "",
    software: "",
    maquinaria: "",
    otrosTrabajos: "",
  },
  empleo: {
    ultimoEmpleo: { compania: "", puesto: "", direccion: "", telefono: "", jefe: "", sueldo: "", motivo: "", fechas: "" },
    penultimoEmpleo: { compania: "", puesto: "", direccion: "", telefono: "", jefe: "", sueldo: "", motivo: "", fechas: "" },
  },
  general: {
    ingresos: "",
    conyugeTrabaja: "",
    casaPropia: "",
    renta: "",
    auto: "",
    deudas: "",
  },
};

export type ApplicationSectionProps = {
  formData: ApplicationFormData;
  errors: Record<string, string>;
  isRequired: (section: string, field: string) => boolean;
  onChange: (section: string, field: string, value: string) => void;
  onDeepChange: (section: string, subsection: string, field: string, value: string) => void;
  config?: Record<string, Record<string, boolean>> | null;
};
