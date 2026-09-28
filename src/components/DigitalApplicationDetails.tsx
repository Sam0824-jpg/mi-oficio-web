"use client";

// Forma anidada actual (DigitalApplicationForm) y la plana legacy del modal viejo.
export type DigitalApplicationData = {
  personal?: {
    nombre?: string;
    apellidoPaterno?: string;
    apellidoMaterno?: string;
    telefono?: string;
    email?: string;
    domicilio?: string;
    colonia?: string;
    municipio?: string;
    cp?: string;
    edad?: string | number;
    sexo?: string;
    fechaNacimiento?: string;
    lugarNacimiento?: string;
    nacionalidad?: string;
    estadoCivil?: string;
    estatura?: string;
    peso?: string;
    viveCon?: string;
  };
  documentacion?: {
    curp?: string;
    rfc?: string;
    nss?: string;
    afore?: string;
    licencia?: string;
    licenciaNo?: string;
  };
  salud?: {
    estadoSalud?: string;
    enfermedadCronica?: string;
    deporte?: string;
    pasatiempo?: string;
    metaVida?: string;
  };
  general?: {
    ingresos?: string;
    conyugeTrabaja?: string;
    casaPropia?: string;
    renta?: string;
    auto?: string;
    deudas?: string;
  };
  empleo?: {
    ultimoEmpleo?: { puesto?: string; compania?: string; fechas?: string; motivo?: string };
    penultimoEmpleo?: { puesto?: string; compania?: string; fechas?: string };
  };
  escolaridad?: Record<string, { nombre?: string; titulo?: string } | undefined>;
  conocimientos?: {
    idiomas?: string;
    software?: string;
    maquinaria?: string;
  };
  fullName?: string;
  phone?: string;
  address?: string;
  experience?: string;
  education?: string;
  skills?: string;
  email?: string;
};

export function DigitalApplicationDetails({ data }: { data: DigitalApplicationData }) {
  if (data.personal) {
    return <NestedApplicationDetails data={data} />;
  }

  if (data.phone || data.fullName || data.experience) {
    return <LegacyApplicationDetails data={data} />;
  }

  return <p className="text-red-500 text-sm">Error en datos de solicitud</p>;
}

function NestedApplicationDetails({ data }: { data: DigitalApplicationData }) {
  return (
    <div className="grid gap-4">
      <div>
        <label className="text-xs text-muted-foreground font-bold uppercase block mb-2 border-b pb-1">Datos Personales</label>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground text-xs block">Nombre Completo</span>
            <p className="font-medium">{data.personal?.nombre} {data.personal?.apellidoPaterno} {data.personal?.apellidoMaterno}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs block">Teléfono / Email</span>
            <p>{data.personal?.telefono || "N/A"}</p>
            <p className="text-xs break-all">{data.personal?.email}</p>
          </div>
          <div>
            <span className="text-muted-foreground text-xs block">Dirección</span>
            <p>{[data.personal?.domicilio, data.personal?.colonia, data.personal?.municipio, data.personal?.cp].filter(Boolean).join(", ") || "N/A"}</p>
          </div>
          {data.personal?.edad ? (
            <div><span className="text-muted-foreground text-xs block">Edad</span> <p>{data.personal.edad} años</p></div>
          ) : null}
          {data.personal?.sexo ? (
            <div><span className="text-muted-foreground text-xs block">Sexo</span> <p>{data.personal.sexo}</p></div>
          ) : null}
          {data.personal?.fechaNacimiento ? (
            <div><span className="text-muted-foreground text-xs block">Fecha de Nacimiento</span> <p>{data.personal.fechaNacimiento} {data.personal.lugarNacimiento ? `(${data.personal.lugarNacimiento})` : ""}</p></div>
          ) : null}
          {data.personal?.nacionalidad ? (
            <div><span className="text-muted-foreground text-xs block">Nacionalidad</span> <p>{data.personal.nacionalidad}</p></div>
          ) : null}
          {data.personal?.estadoCivil ? (
            <div><span className="text-muted-foreground text-xs block">Estado Civil</span> <p>{data.personal.estadoCivil}</p></div>
          ) : null}
          {(data.personal?.estatura || data.personal?.peso) ? (
            <div><span className="text-muted-foreground text-xs block">Estatura / Peso</span> <p>{data.personal.estatura || "-"} / {data.personal.peso || "-"}</p></div>
          ) : null}
          {data.personal?.viveCon ? (
            <div><span className="text-muted-foreground text-xs block">Vive con</span> <p>{data.personal.viveCon}</p></div>
          ) : null}
        </div>
      </div>

      {(data.documentacion?.curp || data.documentacion?.rfc || data.documentacion?.nss) ? (
        <div>
          <label className="text-xs text-muted-foreground font-bold uppercase block mb-2 border-b pb-1">Documentación</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {data.documentacion?.curp ? <div><span className="text-muted-foreground text-xs block">CURP</span> <p>{data.documentacion.curp}</p></div> : null}
            {data.documentacion?.rfc ? <div><span className="text-muted-foreground text-xs block">RFC</span> <p>{data.documentacion.rfc}</p></div> : null}
            {data.documentacion?.nss ? <div><span className="text-muted-foreground text-xs block">NSS</span> <p>{data.documentacion.nss}</p></div> : null}
            {data.documentacion?.afore ? <div><span className="text-muted-foreground text-xs block">AFORE</span> <p>{data.documentacion.afore}</p></div> : null}
            {data.documentacion?.licencia ? (
              <div className="col-span-2"><span className="text-muted-foreground text-xs block">Licencia de Manejo</span> <p>{data.documentacion.licencia} {data.documentacion.licenciaNo ? `- ${data.documentacion.licenciaNo}` : ""}</p></div>
            ) : null}
          </div>
        </div>
      ) : null}

      {(data.salud?.estadoSalud || data.salud?.enfermedadCronica) ? (
        <div>
          <label className="text-xs text-muted-foreground font-bold uppercase block mb-2 border-b pb-1">Salud y Hábitos</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><span className="text-muted-foreground text-xs block">Estado de Salud</span> <p>{data.salud?.estadoSalud || "No especificado"}</p></div>
            {data.salud?.enfermedadCronica ? <div><span className="text-muted-foreground text-xs block">Enfermedad Crónica</span> <p>{data.salud.enfermedadCronica}</p></div> : null}
            {data.salud?.deporte ? <div><span className="text-muted-foreground text-xs block">Deporte</span> <p>{data.salud.deporte}</p></div> : null}
            {data.salud?.pasatiempo ? <div><span className="text-muted-foreground text-xs block">Pasatiempo</span> <p>{data.salud.pasatiempo}</p></div> : null}
            {data.salud?.metaVida ? <div className="col-span-2"><span className="text-muted-foreground text-xs block">Meta en la vida</span> <p>{data.salud.metaVida}</p></div> : null}
          </div>
        </div>
      ) : null}

      {(data.general?.ingresos || data.general?.casaPropia) ? (
        <div>
          <label className="text-xs text-muted-foreground font-bold uppercase block mb-2 border-b pb-1">Datos Económicos</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {data.general?.ingresos ? <div><span className="text-muted-foreground text-xs block">Ingresos Deseados</span> <p>{data.general.ingresos}</p></div> : null}
            {data.general?.conyugeTrabaja ? <div><span className="text-muted-foreground text-xs block">Cónyuge Trabaja</span> <p>{data.general.conyugeTrabaja}</p></div> : null}
            {data.general?.casaPropia ? <div><span className="text-muted-foreground text-xs block">Casa Propia/Renta</span> <p>{data.general.casaPropia} {data.general.renta ? `(${data.general.renta})` : ""}</p></div> : null}
            {data.general?.auto ? <div><span className="text-muted-foreground text-xs block">Automóvil</span> <p>{data.general.auto}</p></div> : null}
            {data.general?.deudas ? <div className="col-span-2"><span className="text-muted-foreground text-xs block">Deudas</span> <p>{data.general.deudas}</p></div> : null}
          </div>
        </div>
      ) : null}

      <div>
        <label className="text-xs text-muted-foreground font-bold uppercase block mb-1">Experiencia Laboral</label>
        <div className="bg-muted/30 p-3 rounded-lg text-sm space-y-2">
          {data.empleo?.ultimoEmpleo?.compania ? (
            <div>
              <p className="font-semibold">{data.empleo.ultimoEmpleo.puesto}</p>
              <p className="text-xs text-muted-foreground">{data.empleo.ultimoEmpleo.compania} | {data.empleo.ultimoEmpleo.fechas}</p>
              {data.empleo.ultimoEmpleo.motivo ? <p className="text-xs mt-1">Motivo separación: {data.empleo.ultimoEmpleo.motivo}</p> : null}
            </div>
          ) : <p className="text-muted-foreground">Sin experiencia registrada</p>}
          {data.empleo?.penultimoEmpleo?.compania ? (
            <div className="border-t pt-2 mt-2">
              <p className="font-semibold">{data.empleo.penultimoEmpleo.puesto}</p>
              <p className="text-xs text-muted-foreground">{data.empleo.penultimoEmpleo.compania} | {data.empleo.penultimoEmpleo.fechas}</p>
            </div>
          ) : null}
        </div>
      </div>

      <div>
        <label className="text-xs text-muted-foreground font-bold uppercase block mb-1">Educación</label>
        <div className="bg-muted/30 p-3 rounded-lg text-sm">
          {Object.entries(data.escolaridad || {}).map(([nivel, info]) => (
            info?.nombre ? (
              <div key={nivel} className="mb-2 last:mb-0">
                <span className="capitalize font-semibold text-xs text-primary">{nivel}:</span> {info.nombre} {info.titulo ? `(${info.titulo})` : ""}
              </div>
            ) : null
          ))}
          {!Object.values(data.escolaridad || {}).some((s) => s?.nombre) && <p className="text-muted-foreground">Sin información escolar</p>}
        </div>
      </div>

      <div>
        <label className="text-xs text-muted-foreground font-bold uppercase block mb-1">Habilidades y Conocimientos</label>
        <div className="bg-muted/30 p-3 rounded-lg text-sm space-y-1">
          {data.conocimientos?.idiomas ? <p><span className="font-semibold">Idiomas:</span> {data.conocimientos.idiomas}</p> : null}
          {data.conocimientos?.software ? <p><span className="font-semibold">Software:</span> {data.conocimientos.software}</p> : null}
          {data.conocimientos?.maquinaria ? <p><span className="font-semibold">Maquinaria:</span> {data.conocimientos.maquinaria}</p> : null}
          {!data.conocimientos?.idiomas && !data.conocimientos?.software && !data.conocimientos?.maquinaria && <p className="text-muted-foreground">Sin habilidades registradas</p>}
        </div>
      </div>
    </div>
  );
}

function LegacyApplicationDetails({ data }: { data: DigitalApplicationData }) {
  return (
    <div className="grid gap-4 text-sm">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="font-bold text-xs uppercase text-muted-foreground">Teléfono</label>
          <p>{data.phone}</p>
        </div>
        <div>
          <label className="font-bold text-xs uppercase text-muted-foreground">Dirección</label>
          <p>{data.address}</p>
        </div>
      </div>
      {data.fullName ? (
        <div>
          <label className="font-bold text-xs uppercase text-muted-foreground">Nombre</label>
          <p>{data.fullName}</p>
        </div>
      ) : null}
      <div>
        <label className="font-bold text-xs uppercase text-muted-foreground">Experiencia</label>
        <p className="whitespace-pre-wrap bg-muted/20 p-2 rounded">{data.experience}</p>
      </div>
      <div>
        <label className="font-bold text-xs uppercase text-muted-foreground">Educación</label>
        <p>{data.education}</p>
      </div>
      <div>
        <label className="font-bold text-xs uppercase text-muted-foreground">Habilidades</label>
        <p>{data.skills}</p>
      </div>
    </div>
  );
}
