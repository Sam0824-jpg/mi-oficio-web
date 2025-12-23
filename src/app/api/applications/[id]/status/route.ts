import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { sendApplicationStatusEmail } from "@/lib/email";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { status } = await req.json();

    if (!["ACCEPTED", "REJECTED"].includes(status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Verify ownership: The user must own the Oficio that posted the Vacante
    const application = await prisma.jobApplication.findUnique({
        where: { id: Number(id) },
        include: {
            vacante: {
                include: {
                    oficio: true
                }
            }
        }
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
            applicant: true,
            vacante: true
        }
    });

    // Send email notification to Candidate
    const candidateEmail = updated.applicant.email;
    const applicantName = updated.applicant.name;
    const jobTitle = updated.vacante.titulo;

    if (candidateEmail) {
        console.log(`[STATUS UPDATE] Attempting to send email to ${candidateEmail} for ${jobTitle} (${status})`);
        try {
            const result = await sendApplicationStatusEmail(candidateEmail, applicantName, jobTitle, status);
            console.log("[STATUS UPDATE] Email result:", result);
        } catch (emailError) {
             console.error("[STATUS UPDATE] Error sending status email:", emailError);
        }
    } else {
        console.warn("[STATUS UPDATE] No candidate email found for application", id);
    }

    return NextResponse.json(updated);

  } catch (error) {
    console.error("Error updating application:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
