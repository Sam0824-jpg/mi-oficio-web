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
      const iconPath = join(process.cwd(), 'public', 'icon-light.png')
      const iconData = readFileSync(iconPath)
      const base64Image = `data:image/png;base64,${iconData.toString('base64')}`

      return new ImageResponse(
        (
          <div
            style={{
              fontSize: 24,
              background: 'white',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
              overflow: 'hidden',
            }}
          >
            <img 
                src={base64Image} 
                alt="FyNe" 
                width="32" 
                height="32" 
                style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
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
                background: 'black',
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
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
