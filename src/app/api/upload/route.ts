import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { Readable } from "stream";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

import { detectFileType } from "@/lib/media";
import { requireVerifiedUser } from "@/lib/auth";
import { checkRequestLimit } from "@/lib/rate-limit";

// Tipos que la app realmente sube (imágenes de perfil/galería y CV en PDF).
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
  "application/pdf",
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(req: Request) {
  try {
    const authz = await requireVerifiedUser();
    if (!authz.ok) return authz.response;

    const perMinute = await checkRequestLimit(`upload:${authz.userId}`, 8, 60 * 1000);
    const perHour = await checkRequestLimit(`upload-hour:${authz.userId}`, 40, 60 * 60 * 1000);
    if (!perMinute.success || !perHour.success) {
      return NextResponse.json(
        { error: "Has subido demasiados archivos. Inténtalo más tarde." },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.max(perMinute.retryAfterSeconds ?? 0, perHour.retryAfterSeconds ?? 0) || 60),
          },
        },
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Sin estos límites cualquier usuario autenticado podía subir ejecutables o
    // archivos de cientos de MB a nuestra cuenta de Cloudinary.
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Tipo de archivo no permitido. Usa una imagen o un PDF." },
        { status: 415 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "El archivo supera el límite de 10 MB." },
        { status: 413 }
      );
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // El Content-Type lo pone el cliente, así que además se comprueba la cabecera real.
    const detectedType = detectFileType(buffer);
    if (!detectedType || !ALLOWED_MIME_TYPES.has(detectedType)) {
      return NextResponse.json(
        { error: "El contenido del archivo no corresponde a una imagen o PDF válidos." },
        { status: 415 }
      );
    }

    // Upload to Cloudinary using a stream
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "mi-oficio-web", // Optional: organize uploads in a folder
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      
      // Write buffer to stream
      const stream = new Readable();
      stream.push(buffer);
      stream.push(null);
      stream.pipe(uploadStream);
    });

    return NextResponse.json({ url: result.secure_url });

  } catch (error) {
    console.error("Error uploading to Cloudinary:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
