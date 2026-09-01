import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendApplicationStatusEmail } from "@/lib/email";
import { parseBody } from "@/lib/parse-body";
import { applicationStatusBody } from "@/lib/schemas";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const parsed = parseBody(applicationStatusBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const { status } = parsed.data;

    const prisma = getPrisma();

    // Verify ownership: The user must own the Oficio that posted the Vacante
    const application = await prisma.jobApplication.findUnique({
        where: { id: Number(id) },
        include: {
            vacante: {
                select: {
                    oficio: { select: { ownerId: true } },
                },
            },
        },
    });

    if (!application) {
        return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    if (application.vacante.oficio.ownerId !== userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.jobApplication.update({
        where: { id: Number(id) },
        data: { status },
        include: {
            // Sin `select` se devolvía el hash de la contraseña y el token de
            // reseteo del postulante al empleador.
            applicant: { select: { id: true, name: true, email: true } },
            vacante: { select: { id: true, titulo: true } }
        }
    });

    // Send email notification to Candidate
    const candidateEmail = updated.applicant.email;
    const applicantName = updated.applicant.name;
    const jobTitle = updated.vacante.titulo;

    if (candidateEmail) {
        try {
            await sendApplicationStatusEmail(candidateEmail, applicantName, jobTitle, status);
        } catch (emailError) {
             console.error("Error sending status email:", emailError);
        }
    }

    return NextResponse.json(updated);

  } catch (error) {
    console.error("Error updating application:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
