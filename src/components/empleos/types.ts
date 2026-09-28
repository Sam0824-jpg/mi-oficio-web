export type JobVacancyFormData = {
  titulo: string;
  descripcion: string;
  tipoHorario: string;
  rangoHoras: string;
  diasLaborales: string[];
  sueldo: string;
};

export type JobAppConfig = Record<string, Record<string, boolean>>;

export type JobApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export interface JobApplication {
  id: number;
  status: JobApplicationStatus;
  createdAt: string;
  vacante: {
    titulo: string;
    oficio: {
      id: number;
      titulo: string;
      logo: string | null;
      localidad: string | null;
      estado: string | null;
      ownerId: number;
    };
  };
}

export interface Vacante {
  id: number;
  titulo: string;
  descripcion: string;
  tipoHorario: string;
  rangoHoras: string | null;
  diasLaborales: string;
  sueldo: string | null;
  creadoEn: string;
  applicationConfig?: string | null;
  oficio: {
    id: number;
    titulo: string;
    localidad: string | null;
    estado: string | null;
    ownerId: number;
    logo: string | null;
  };
  _count?: {
    applications: number;
  };
  applications?: { status: string }[];
  savedBy?: { id: number }[];
}
