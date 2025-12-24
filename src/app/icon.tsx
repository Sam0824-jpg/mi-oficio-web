import { ImageResponse } from 'next/og'
import { readFileSync } from 'fs'
import { join } from 'path'

// Route segment config
export const runtime = 'nodejs'

// Image metadata
export const size = {
  width: 32,
  height: 32,
}
export const contentType = 'image/png'

// Image generation
export default function Icon() {
  try {
      // Usamos 3.png que es el logo principal
      const iconPath = join(process.cwd(), 'public', '3.png')
      const iconData = readFileSync(iconPath)
      const base64Image = `data:image/png;base64,${iconData.toString('base64')}`

      return new ImageResponse(
        (
          <div
            style={{
              fontSize: 24,
              background: 'white', // Fondo blanco solicitado
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%', // Circular
              overflow: 'hidden',
            }}
          >
            {/* Logo en negro (asumiendo que 3.png es el logo oscuro) */}
            <img 
                src={base64Image} 
                alt="FyNe" 
                width="20" // Un poco más pequeño para dar margen (padding visual)
                height="20"
                style={{
                    width: '20px',
                    height: '20px',
                    objectFit: 'contain'
                }}
            />
          </div>
        ),
        {
          ...size,
        }
      )
  } catch (e) {
      return new ImageResponse(
          (
            <div
              style={{
                fontSize: 20,
                background: 'white',
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'black',
                borderRadius: '50%',
              }}
            >
              F
            </div>
          ),
          { ...size }
      )
  }
}
