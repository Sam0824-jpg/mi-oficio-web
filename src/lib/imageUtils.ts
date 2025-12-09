/**
 * Processes an image file:
 * 1. Loads the image
 * 2. Centers and crops it to a square
 * 3. Resizes it to 500x500px
 * 4. Converts it to JPEG with 0.8 quality
 */
export async function processImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Target dimensions
        const TARGET_SIZE = 500;
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;

        // Calculate crop
        const minDimension = Math.min(img.width, img.height);
        const sx = (img.width - minDimension) / 2;
        const sy = (img.height - minDimension) / 2;

        // Draw cropped and resized image
        ctx.drawImage(
          img,
          sx, sy, minDimension, minDimension, // Source: crop center
          0, 0, TARGET_SIZE, TARGET_SIZE      // Destination: resize to target
        );

        // Export as JPEG
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}
