import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import bcrypt from "bcryptjs"; // Assuming bcryptjs is used, need to check if installed, otherwise install it. 
// Wait, package.json didn't show bcryptjs, but user model has password. Let's check how register/login does it.
// Checking package.json again... it's not there? Maybe I missed it or it's using something else.
// I'll check register route first. For now, I'll assume bcryptjs and if not I'll install it.

export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();

    if (!token || !password) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const prisma = getPrisma();

    // Find user with valid token
    const user = await prisma.user.findFirst({
      where: {
        resetToken: token,
        resetTokenExpiry: {
          gt: new Date()
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });
    }

    // Hash new password
    // We need to verify what hashing library is used.
    // I will use a placeholder for now and verify in the next step.
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null
      }
    });

    return NextResponse.json({ message: "Password updated successfully" });

  } catch (error) {
    console.error("Reset Password Error:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
