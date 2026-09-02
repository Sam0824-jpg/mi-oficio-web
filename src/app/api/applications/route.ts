import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendNewApplicationEmail } from "@/lib/email";
import { parseBody } from "@/lib/parse-body";
import { createApplicationBody } from "@/lib/schemas";
import { clampLimit, olderThanCursor, takePage } from "@/lib/cursor";
import { isUniqueConstraintError } from "@/lib/prisma-error";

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
      select: {
        id: true,
        vacante: {
          select: {
            titulo: true,
            oficio: {
              select: {
                owner: { select: { email: true } },
              },
            },
          },
        },
        applicant: { select: { name: true } },
      },
    });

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

    return NextResponse.json({ id: application.id });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json({ error: "Ya te has postulado a esta vacante" }, { status: 400 });
    }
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
    const limit = clampLimit(searchParams.get("limit"), 20, 50);
    const cursorFilter = olderThanCursor(searchParams.get("cursor"), "createdAt");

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
            where: { AND: [whereClause, cursorFilter] },
            select: {
                id: true,
                status: true,
                type: true,
                digitalData: true,
                fileUrl: true,
                createdAt: true,
                vacante: {
                    select: { titulo: true, oficio: { select: { titulo: true } } }
                },
                applicant: {
                    select: { name: true, email: true, id: true }
                }
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
        });
        return NextResponse.json(
            takePage(applications, limit, (a) => ({ id: a.id, at: a.createdAt }))
        );

    } else {
        const applications = await prisma.jobApplication.findMany({
            where: {
                AND: [{ applicantId: userId }, cursorFilter],
            },
            select: {
                id: true,
                status: true,
                createdAt: true,
                vacante: {
                    select: { 
                        titulo: true, 
                        oficio: { 
                            select: { id: true, titulo: true, logo: true, localidad: true, estado: true, ownerId: true } 
                        } 
                    }
                }
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
        });
        return NextResponse.json(
            takePage(applications, limit, (a) => ({ id: a.id, at: a.createdAt }))
        );
    }

  } catch (error) {
    console.error("Error fetching applications:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
