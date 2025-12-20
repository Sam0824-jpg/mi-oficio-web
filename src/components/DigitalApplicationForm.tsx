"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import FileUpload from "@/components/FileUpload";
import { Loader2, Save, FileText } from "lucide-react";

interface DigitalApplicationFormProps {
  onSubmit: (data: any, fileUrl: string | null) => void;
  isLoading: boolean;
}

export function DigitalApplicationForm({ onSubmit, isLoading }: DigitalApplicationFormProps) {
  const [fileUrl, setFileUrl] = useState<string>("");
  
  const [formData, setFormData] = useState({
    personal: {
        apellidoPaterno: "", apellidoMaterno: "", nombre: "",
        edad: "", sexo: "", domicilio: "", colonia: "", cp: "", municipio: "",
        telefono: "", email: "", fechaNacimiento: "", lugarNacimiento: "",
        nacionalidad: "", estadoCivil: "", estatura: "", peso: "", viveCon: ""
    },
    documentacion: {
        curp: "", rfc: "", nss: "", afore: "", licencia: "", licenciaNo: ""
    },
    salud: {
        estadoSalud: "", enfermedadCronica: "", deporte: "", pasatiempo: "", metaVida: ""
    },
    escolaridad: {
        primaria: { nombre: "", direccion: "", fechas: "", titulo: "" },
        secundaria: { nombre: "", direccion: "", fechas: "", titulo: "" },
        preparatoria: { nombre: "", direccion: "", fechas: "", titulo: "" },
        profesional: { nombre: "", direccion: "", fechas: "", titulo: "" }
    },
    conocimientos: {
        idiomas: "", software: "", maquinaria: "", otrosTrabajos: ""
    },
    empleo: {
        ultimoEmpleo: { compania: "", puesto: "", direccion: "", telefono: "", jefe: "", sueldo: "", motivo: "", fechas: "" },
        penultimoEmpleo: { compania: "", puesto: "", direccion: "", telefono: "", jefe: "", sueldo: "", motivo: "", fechas: "" }
    },
    general: {
        ingresos: "", conyugeTrabaja: "", casaPropia: "", renta: "", auto: "", deudas: ""
    }
  });

  const handleChange = (section: string, field: string, value: string) => {
    setFormData(prev => ({
        ...prev,
        [section]: {
            // @ts-ignore
            ...prev[section],
            [field]: value
        }
    }));
  };

  const handleDeepChange = (section: string, subsection: string, field: string, value: string) => {
    setFormData(prev => ({
        ...prev,
        [section]: {
            // @ts-ignore
            ...prev[section],
            [subsection]: {
                // @ts-ignore
                ...prev[section][subsection],
                [field]: value
            }
        }
    }));
  };

  return (
    <div className="space-y-6">
      
      <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 mb-6">
        <h3 className="font-semibold text-primary mb-1">Solicitud de Empleo Digital</h3>
        <p className="text-sm text-muted-foreground">Llena los campos a continuación. Puedes dejar en blanco los que no apliquen.</p>
      </div>

      <Accordion type="single" collapsible defaultValue="personal" className="w-full">
        
        {/* 1. DATOS PERSONALES */}
        <AccordionItem value="personal">
            <AccordionTrigger>1. Datos Personales</AccordionTrigger>
            <AccordionContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-1">
                    <div className="space-y-2">
                        <Label>Apellido Paterno</Label>
                        <Input value={formData.personal.apellidoPaterno} onChange={e => handleChange("personal", "apellidoPaterno", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Apellido Materno</Label>
                        <Input value={formData.personal.apellidoMaterno} onChange={e => handleChange("personal", "apellidoMaterno", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Nombre(s)</Label>
                        <Input value={formData.personal.nombre} onChange={e => handleChange("personal", "nombre", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Fecha de Nacimiento</Label>
                        <Input type="date" value={formData.personal.fechaNacimiento} onChange={e => handleChange("personal", "fechaNacimiento", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Edad</Label>
                        <Input type="number" className="w-20" value={formData.personal.edad} onChange={e => handleChange("personal", "edad", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Sexo</Label>
                         <Select onValueChange={(v: string) => handleChange("personal", "sexo", v)} value={formData.personal.sexo}>
                            <SelectTrigger><SelectValue placeholder="Seleccione" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Masculino">Masculino</SelectItem>
                                <SelectItem value="Femenino">Femenino</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2 md:col-span-2">
                        <Label>Domicilio (Calle y Número)</Label>
                        <Input value={formData.personal.domicilio} onChange={e => handleChange("personal", "domicilio", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Colonia</Label>
                        <Input value={formData.personal.colonia} onChange={e => handleChange("personal", "colonia", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Municipio / Alcaldía</Label>
                        <Input value={formData.personal.municipio} onChange={e => handleChange("personal", "municipio", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Código Postal</Label>
                        <Input value={formData.personal.cp} onChange={e => handleChange("personal", "cp", e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label>Teléfono</Label>
                        <Input value={formData.personal.telefono} onChange={e => handleChange("personal", "telefono", e.target.value)} />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                        <Label>Correo Electrónico</Label>
                        <Input value={formData.personal.email} onChange={e => handleChange("personal", "email", e.target.value)} />
                    </div>
                </div>
            </AccordionContent>
        </AccordionItem>

        {/* 2. DOCUMENTACIÓN */}
        <AccordionItem value="documentacion">
            <AccordionTrigger>2. Documentación Oficial</AccordionTrigger>
            <AccordionContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-1">
                    <div className="space-y-2">
                        <Label>CURP</Label>
                        <Input value={formData.documentacion.curp} onChange={e => handleChange("documentacion", "curp", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>RFC</Label>
                        <Input value={formData.documentacion.rfc} onChange={e => handleChange("documentacion", "rfc", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>No. Seguridad Social (IMSS)</Label>
                        <Input value={formData.documentacion.nss} onChange={e => handleChange("documentacion", "nss", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>AFORE</Label>
                        <Input value={formData.documentacion.afore} onChange={e => handleChange("documentacion", "afore", e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label>¿Tiene Licencia de Manejo?</Label>
                         <Select onValueChange={(v: string) => handleChange("documentacion", "licencia", v)} value={formData.documentacion.licencia}>
                            <SelectTrigger><SelectValue placeholder="Seleccione" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="Si">Sí</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Número / Tipo de Licencia</Label>
                        <Input value={formData.documentacion.licenciaNo} onChange={e => handleChange("documentacion", "licenciaNo", e.target.value)} disabled={formData.documentacion.licencia !== 'Si'} />
                    </div>
                </div>
            </AccordionContent>
        </AccordionItem>

        {/* 3. ESCOLARIDAD */}
        <AccordionItem value="escolaridad">
            <AccordionTrigger>3. Escolaridad</AccordionTrigger>
            <AccordionContent>
                <div className="space-y-6 p-1">
                    {['primaria', 'secundaria', 'preparatoria', 'profesional'].map((nivel) => (
                        <div key={nivel} className="space-y-2 border-b pb-4 last:border-0">
                            <h4 className="font-medium capitalize text-primary">{nivel}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <Label className="text-xs">Nombre de la Escuela</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.escolaridad[nivel].nombre} 
                                        onChange={e => handleDeepChange("escolaridad", nivel, "nombre", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Dirección</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.escolaridad[nivel].direccion} 
                                        onChange={e => handleDeepChange("escolaridad", nivel, "direccion", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Fechas / Años</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.escolaridad[nivel].fechas} 
                                        onChange={e => handleDeepChange("escolaridad", nivel, "fechas", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Título Recibido</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.escolaridad[nivel].titulo} 
                                        onChange={e => handleDeepChange("escolaridad", nivel, "titulo", e.target.value)} 
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </AccordionContent>
        </AccordionItem>

        {/* 4. EXPERIENCIA LABORAL */}
        <AccordionItem value="empleo">
            <AccordionTrigger>4. Experiencia Laboral</AccordionTrigger>
            <AccordionContent>
                <div className="space-y-6 p-1">
                     {['ultimoEmpleo', 'penultimoEmpleo'].map((empleo, index) => (
                        <div key={empleo} className="space-y-3 border-b pb-6 last:border-0">
                            <h4 className="font-medium text-primary">{index === 0 ? "Último Empleo Actual o Anterior" : "Empleo Anterior"}</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <Label className="text-xs">Nombre de la Compañía</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.empleo[empleo].compania} 
                                        onChange={e => handleDeepChange("empleo", empleo, "compania", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Puesto Desempeñado</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.empleo[empleo].puesto} 
                                        onChange={e => handleDeepChange("empleo", empleo, "puesto", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Fechas</Label>
                                    <Input 
                                        placeholder="Inicio - Fin"
                                        // @ts-ignore
                                        value={formData.empleo[empleo].fechas} 
                                        onChange={e => handleDeepChange("empleo", empleo, "fechas", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Sueldo Mensual</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.empleo[empleo].sueldo} 
                                        onChange={e => handleDeepChange("empleo", empleo, "sueldo", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                    <Label className="text-xs">Motivo de Separación</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.empleo[empleo].motivo} 
                                        onChange={e => handleDeepChange("empleo", empleo, "motivo", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Nombre de Jefe Directo</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.empleo[empleo].jefe} 
                                        onChange={e => handleDeepChange("empleo", empleo, "jefe", e.target.value)} 
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs">Teléfono</Label>
                                    <Input 
                                        // @ts-ignore
                                        value={formData.empleo[empleo].telefono} 
                                        onChange={e => handleDeepChange("empleo", empleo, "telefono", e.target.value)} 
                                    />
                                </div>
                            </div>
                        </div>
                     ))}
                </div>
            </AccordionContent>
        </AccordionItem>

        {/* 5. OTROS DATOS */}
        <AccordionItem value="otros">
            <AccordionTrigger>5. Salud y Habilidades</AccordionTrigger>
            <AccordionContent>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-1">
                    <div className="space-y-2">
                        <Label>Estado de Salud Actual</Label>
                         <Select onValueChange={(v: string) => handleChange("salud", "estadoSalud", v)} value={formData.salud.estadoSalud}>
                            <SelectTrigger><SelectValue placeholder="Seleccione" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Bueno">Bueno</SelectItem>
                                <SelectItem value="Regular">Regular</SelectItem>
                                <SelectItem value="Malo">Malo</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                        <Label>¿Padece alguna enfermedad crónica?</Label>
                        <Input placeholder="Especifique" value={formData.salud.enfermedadCronica} onChange={e => handleChange("salud", "enfermedadCronica", e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label>Idiomas que domina</Label>
                        <Input value={formData.conocimientos.idiomas} onChange={e => handleChange("conocimientos", "idiomas", e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label>Software / Paquetes que maneja</Label>
                        <Input value={formData.conocimientos.software} onChange={e => handleChange("conocimientos", "software", e.target.value)} />
                    </div>
                 </div>
            </AccordionContent>
        </AccordionItem>

      </Accordion>

      {/* CV UPLOAD */}
      <div className="border-t pt-6 mt-6">
        <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" /> Currículum Vitae (CV)
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
            Por favor, adjunta tu CV en formato PDF o Imagen para complementar tu solicitud.
        </p>
        <div className="max-w-md">
            <FileUpload 
                value={fileUrl} 
                onChange={setFileUrl} 
                onRemove={() => setFileUrl("")}
                accept=".pdf,.jpg,.jpeg,.png"
                label="Subir CV"
            />
        </div>
      </div>

      <div className="pt-6">
         <Button onClick={() => onSubmit(formData, fileUrl)} className="w-full h-12 text-lg" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Save className="mr-2 h-5 w-5" />}
            Enviar Solicitud Completa
         </Button>
      </div>

    </div>
  );
}
