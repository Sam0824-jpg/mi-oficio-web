import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendNewApplicationEmail } from "@/lib/email";
import { parseBody } from "@/lib/parse-body";
import { createApplicationBody } from "@/lib/schemas";

export async function POST(req: Request) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = parseBody(createApplicationBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { vacanteId, type, digitalData, fileUrl } = parsed.data;

    const prisma = getPrisma();

    // Check if already applied
    const existing = await prisma.jobApplication.findFirst({
      where: {
        vacanteId,
        applicantId: userId
      },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json({ error: "Ya te has postulado a esta vacante" }, { status: 400 });
    }

    const application = await prisma.jobApplication.create({
      data: {
        vacanteId,
        applicantId: userId,
        type,
        digitalData: digitalData ? JSON.stringify(digitalData) : null,
        fileUrl,
        status: "PENDING"
      },
      include: {
        vacante: {
          select: {
            id: true,
            titulo: true,
            oficio: {
              select: {
                id: true,
                titulo: true,
                // Solo los campos que necesita la notificación por email.
                // Un `include` completo devolvía el hash de la contraseña y el
                // token de reseteo del empleador al postulante.
                owner: { select: { id: true, name: true, email: true } }
              }
            }
          }
        },
        applicant: { select: { id: true, name: true } }
      }
    });

    // Send email notification to Employer
    const employerEmail = application.vacante.oficio.owner.email;
    const applicantName = application.applicant.name;
    const jobTitle = application.vacante.titulo;

    if (employerEmail) {
        try {
            await sendNewApplicationEmail(employerEmail, applicantName, jobTitle);
        } catch (emailError) {
            console.error("Error sending email:", emailError);
        }
    }

    return NextResponse.json(application);
  } catch (error) {
    console.error("Error creating application:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role"); // 'candidate' or 'employer'

    const prisma = getPrisma();

    if (role === 'employer') {
        const oficioIdParam = searchParams.get("oficioId");
        const vacanteIdParam = searchParams.get("vacanteId");
        
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const whereClause: any = {
            vacante: {
                oficio: {
                    ownerId: userId
                }
            }
        };

        if (oficioIdParam) {
            whereClause.vacante.oficio.id = parseInt(oficioIdParam);
        }
        
        if (vacanteIdParam) {
            whereClause.vacante.id = parseInt(vacanteIdParam);
        }

        const applications = await prisma.jobApplication.findMany({
            where: whereClause,
            include: {
                vacante: {
                    select: { titulo: true, oficio: { select: { titulo: true } } }
                },
                applicant: {
                    select: { name: true, email: true, id: true }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
        return NextResponse.json(applications);

    } else {
        // Default: Get applications made BY this user (Candidate view)
        const applications = await prisma.jobApplication.findMany({
            where: {
                applicantId: userId
            },
            include: {
                vacante: {
                    select: { 
                        titulo: true, 
                        oficio: { 
                            select: { titulo: true, logo: true, localidad: true, estado: true, ownerId: true } 
                        } 
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
        return NextResponse.json(applications);
    }

  } catch (error) {
    console.error("Error fetching applications:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
