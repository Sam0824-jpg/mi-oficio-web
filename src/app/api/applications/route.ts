import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendNewApplicationEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { vacanteId, type, digitalData, fileUrl } = body;

    if (!vacanteId || !type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Check if already applied
    const existing = await prisma.jobApplication.findFirst({
      where: {
        vacanteId: Number(vacanteId),
        applicantId: userId
      }
    });

    if (existing) {
      return NextResponse.json({ error: "Ya te has postulado a esta vacante" }, { status: 400 });
    }

    const application = await prisma.jobApplication.create({
      data: {
        vacanteId: Number(vacanteId),
        applicantId: userId,
        type,
        digitalData: digitalData ? JSON.stringify(digitalData) : null,
        fileUrl,
        status: "PENDING"
      },
      include: {
        vacante: {
          include: {
            oficio: {
              include: {
                owner: true // Need owner email
              }
            }
          }
        },
        applicant: true // Need applicant name
      }
    });

    // Send email notification to Employer
    const employerEmail = application.vacante.oficio.owner.email;
    const applicantName = application.applicant.name;
    const jobTitle = application.vacante.titulo;

    if (employerEmail) {
        // We don't await this to avoid blocking the response
        sendNewApplicationEmail(employerEmail, applicantName, jobTitle).catch(console.error);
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
        // Get applications for jobs posted by this user
        // First find all vacantes by this user
        // Wait, Vacante is related to Oficio, Oficio to User.
        // We need to find Oficios owned by User, then Vacantes, then Applications.
        
        const applications = await prisma.jobApplication.findMany({
            where: {
                vacante: {
                    oficio: {
                        ownerId: userId
                    }
                }
            },
            include: {
                vacante: {
                    select: { titulo: true, oficio: { select: { titulo: true } } }
                },
                applicant: {
                    select: { name: true, email: true, id: true }
                }
            },
            orderBy: { createdAt: 'desc' }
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
                            select: { titulo: true, logo: true, direccionText: true } 
                        } 
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        return NextResponse.json(applications);
    }

  } catch (error) {
    console.error("Error fetching applications:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
