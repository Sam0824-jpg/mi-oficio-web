"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2, Save } from "lucide-react";

interface DigitalApplicationFormProps {
  onSubmit: (data: any, fileUrl: string | null) => void;
  isLoading: boolean;
  config?: Record<string, Record<string, boolean>> | null;
}

export function DigitalApplicationForm({ onSubmit, isLoading, config }: DigitalApplicationFormProps) {
  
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

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveForFuture, setSaveForFuture] = useState(true);

  // Load saved data on mount
  useEffect(() => {
      const saved = localStorage.getItem("saved_application_form");
      if (saved) {
          try {
              const parsed = JSON.parse(saved);
              // Merge saved data with default structure to prevent missing keys
              setFormData(prev => ({ ...prev, ...parsed }));
          } catch (e) {
              console.error("Error parsing saved form data", e);
          }
      }
  }, []);

  const isRequired = (section: string, field: string) => {
      // Default requirements (if no config provided, fallback to basic)
      if (!config) {
          if (section === 'personal' && (field === 'nombre' || field === 'telefono')) return true;
          return false;
      }
      return !!config[section]?.[field];
  };

  const validate = () => {
      const newErrors: Record<string, string> = {};
      let isValid = true;
      
      // Check Personal & Documentation fields
      ['personal', 'documentacion'].forEach(section => {
         if (config?.[section]) {
             Object.keys(config[section]).forEach(field => {
                 if (config[section][field]) {
                     // @ts-ignore
                     const val = formData[section][field];
                     if (!val || val.trim() === '') {
                         newErrors[`${section}.${field}`] = 'Campo obligatorio';
                         isValid = false;
                     }
                 }
             });
         }
      });

      // Special handling for Escolaridad and Employment if they are flagged
      if (config?.escolaridad?.ultimoGrado) {
           // Check if at least one school has a name
           const hasSchool = Object.values(formData.escolaridad).some(s => s.nombre.trim() !== '');
           if (!hasSchool) {
               newErrors['escolaridad.general'] = 'Se requiere información escolar';
               isValid = false;
           }
      }
      
      if (config?.empleo?.experiencia) {
           const hasJob = Object.values(formData.empleo).some(j => j.compania.trim() !== '');
           if (!hasJob) {
               newErrors['empleo.general'] = 'Se requiere experiencia laboral';
               isValid = false;
           }
      } else {
           // If no config, keep existing basic check (Name & Phone) handled by parent or here
           if (!formData.personal.nombre) { newErrors['personal.nombre'] = 'Obligatorio'; isValid = false; }
           if (!formData.personal.telefono) { newErrors['personal.telefono'] = 'Obligatorio'; isValid = false; }
      }

      setErrors(newErrors);
      return isValid;
  };

  const handleSubmit = () => {
      if (validate()) {
          if (saveForFuture) {
              localStorage.setItem("saved_application_form", JSON.stringify(formData));
          } else {
              localStorage.removeItem("saved_application_form");
          }
          onSubmit(formData, null);
      }
  };

  const handleChange = (section: string, field: string, value: string) => {
    setFormData(prev => ({
        ...prev,
        [section]: {
            // @ts-ignore
            ...prev[section],
            [field]: value
        }
    }));
    // Clear error
    if (errors[`${section}.${field}`]) {
        setErrors(prev => {
            const next = { ...prev };
            delete next[`${section}.${field}`];
            return next;
        });
    }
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
                        <Label htmlFor="personal-apellidoPaterno">Apellido Paterno {isRequired('personal', 'apellidoPaterno') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-apellidoPaterno" value={formData.personal.apellidoPaterno} onChange={e => handleChange("personal", "apellidoPaterno", e.target.value)} className={errors['personal.apellidoPaterno'] ? "border-red-500" : ""} />
                        {errors['personal.apellidoPaterno'] && <span className="text-xs text-red-500">{errors['personal.apellidoPaterno']}</span>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="personal-apellidoMaterno">Apellido Materno {isRequired('personal', 'apellidoMaterno') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-apellidoMaterno" value={formData.personal.apellidoMaterno} onChange={e => handleChange("personal", "apellidoMaterno", e.target.value)} className={errors['personal.apellidoMaterno'] ? "border-red-500" : ""} />
                        {errors['personal.apellidoMaterno'] && <span className="text-xs text-red-500">{errors['personal.apellidoMaterno']}</span>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="personal-nombre">Nombre(s) {isRequired('personal', 'nombre') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-nombre" value={formData.personal.nombre} onChange={e => handleChange("personal", "nombre", e.target.value)} className={errors['personal.nombre'] ? "border-red-500" : ""} />
                        {errors['personal.nombre'] && <span className="text-xs text-red-500">{errors['personal.nombre']}</span>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="personal-fechaNacimiento">Fecha de Nacimiento {isRequired('personal', 'fechaNacimiento') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-fechaNacimiento" type="date" value={formData.personal.fechaNacimiento} onChange={e => handleChange("personal", "fechaNacimiento", e.target.value)} className={errors['personal.fechaNacimiento'] ? "border-red-500" : ""} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="personal-edad">Edad {isRequired('personal', 'edad') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-edad" type="number" className={`w-20 ${errors['personal.edad'] ? "border-red-500" : ""}`} value={formData.personal.edad} onChange={e => handleChange("personal", "edad", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="personal-sexo">Sexo {isRequired('personal', 'sexo') && <span className="text-red-500">*</span>}</Label>
                         <Select onValueChange={(v: string) => handleChange("personal", "sexo", v)} value={formData.personal.sexo}>
                            <SelectTrigger id="personal-sexo" className={errors['personal.sexo'] ? "border-red-500" : ""}><SelectValue placeholder="Seleccione" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Masculino">Masculino</SelectItem>
                                <SelectItem value="Femenino">Femenino</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="personal-domicilio">Domicilio (Calle y Número) {isRequired('personal', 'domicilio') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-domicilio" value={formData.personal.domicilio} onChange={e => handleChange("personal", "domicilio", e.target.value)} className={errors['personal.domicilio'] ? "border-red-500" : ""} />
                        {errors['personal.domicilio'] && <span className="text-xs text-red-500">{errors['personal.domicilio']}</span>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="personal-colonia">Colonia {isRequired('personal', 'colonia') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-colonia" value={formData.personal.colonia} onChange={e => handleChange("personal", "colonia", e.target.value)} className={errors['personal.colonia'] ? "border-red-500" : ""} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="personal-municipio">Municipio / Alcaldía {isRequired('personal', 'municipio') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-municipio" value={formData.personal.municipio} onChange={e => handleChange("personal", "municipio", e.target.value)} className={errors['personal.municipio'] ? "border-red-500" : ""} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="personal-cp">Código Postal {isRequired('personal', 'cp') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-cp" value={formData.personal.cp} onChange={e => handleChange("personal", "cp", e.target.value)} className={errors['personal.cp'] ? "border-red-500" : ""} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="personal-telefono">Teléfono {isRequired('personal', 'telefono') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-telefono" value={formData.personal.telefono} onChange={e => handleChange("personal", "telefono", e.target.value)} className={errors['personal.telefono'] ? "border-red-500" : ""} />
                        {errors['personal.telefono'] && <span className="text-xs text-red-500">{errors['personal.telefono']}</span>}
                    </div>
                    <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="personal-email">Correo Electrónico {isRequired('personal', 'email') && <span className="text-red-500">*</span>}</Label>
                        <Input id="personal-email" value={formData.personal.email} onChange={e => handleChange("personal", "email", e.target.value)} className={errors['personal.email'] ? "border-red-500" : ""} />
                        {errors['personal.email'] && <span className="text-xs text-red-500">{errors['personal.email']}</span>}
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
                        <Label>CURP {isRequired('documentacion', 'curp') && <span className="text-red-500">*</span>}</Label>
                        <Input value={formData.documentacion.curp} onChange={e => handleChange("documentacion", "curp", e.target.value)} className={errors['documentacion.curp'] ? "border-red-500" : ""} />
                        {errors['documentacion.curp'] && <span className="text-xs text-red-500">{errors['documentacion.curp']}</span>}
                    </div>
                    <div className="space-y-2">
                        <Label>RFC {isRequired('documentacion', 'rfc') && <span className="text-red-500">*</span>}</Label>
                        <Input value={formData.documentacion.rfc} onChange={e => handleChange("documentacion", "rfc", e.target.value)} className={errors['documentacion.rfc'] ? "border-red-500" : ""} />
                        {errors['documentacion.rfc'] && <span className="text-xs text-red-500">{errors['documentacion.rfc']}</span>}
                    </div>
                    <div className="space-y-2">
                        <Label>No. Seguridad Social (IMSS) {isRequired('documentacion', 'nss') && <span className="text-red-500">*</span>}</Label>
                        <Input value={formData.documentacion.nss} onChange={e => handleChange("documentacion", "nss", e.target.value)} className={errors['documentacion.nss'] ? "border-red-500" : ""} />
                        {errors['documentacion.nss'] && <span className="text-xs text-red-500">{errors['documentacion.nss']}</span>}
                    </div>
                    <div className="space-y-2">
                        <Label>AFORE</Label>
                        <Input value={formData.documentacion.afore} onChange={e => handleChange("documentacion", "afore", e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label>¿Tiene Licencia de Manejo? {isRequired('documentacion', 'licencia') && <span className="text-red-500">*</span>}</Label>
                         <Select onValueChange={(v: string) => handleChange("documentacion", "licencia", v)} value={formData.documentacion.licencia}>
                            <SelectTrigger className={errors['documentacion.licencia'] ? "border-red-500" : ""}><SelectValue placeholder="Seleccione" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="No">No</SelectItem>
                                <SelectItem value="Si">Sí</SelectItem>
                            </SelectContent>
                        </Select>
                        {errors['documentacion.licencia'] && <span className="text-xs text-red-500">{errors['documentacion.licencia']}</span>}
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
            <AccordionTrigger>
                3. Escolaridad {config?.escolaridad?.ultimoGrado && <span className="text-red-500 ml-1">*</span>}
                {errors['escolaridad.general'] && <span className="text-xs text-red-500 ml-2 font-normal">({errors['escolaridad.general']})</span>}
            </AccordionTrigger>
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
            <AccordionTrigger>
                4. Experiencia Laboral {config?.empleo?.experiencia && <span className="text-red-500 ml-1">*</span>}
                {errors['empleo.general'] && <span className="text-xs text-red-500 ml-2 font-normal">({errors['empleo.general']})</span>}
            </AccordionTrigger>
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

      <div className="pt-4 flex items-center space-x-2">
         <input 
            type="checkbox" 
            id="save-future" 
            checked={saveForFuture}
            onChange={(e) => setSaveForFuture(e.target.checked)}
            className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
         />
         <Label htmlFor="save-future" className="text-sm font-medium cursor-pointer">
            Guardar esta información para mis futuras postulaciones
         </Label>
      </div>

      <div className="pt-2">
         <Button onClick={handleSubmit} className="w-full h-12 text-lg" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Save className="mr-2 h-5 w-5" />}
            Enviar Solicitud Digital
         </Button>
      </div>

    </div>
  );
}
