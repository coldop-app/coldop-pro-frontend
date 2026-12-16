import type { Font as FontType } from '@react-pdf/renderer'

let registered = false

/**
 * Registers Inter (400/700) and Outfit (700) for @react-pdf/renderer.
 * Uses fontsource TTF via jsDelivr — variable woff2 packages are not usable here.
 * Pass `Font` from a dynamic `import('@react-pdf/renderer')` so the PDF bundle stays lazy.
 */
export function registerPdfFonts(Font: typeof FontType) {
  if (registered) return

  Font.register({
    family: 'Inter',
    fonts: [
      {
        src: 'https://cdn.jsdelivr.net/fontsource/fonts/inter@5.2.5/latin-400-normal.ttf',
        fontWeight: 400,
      },
      {
        src: 'https://cdn.jsdelivr.net/fontsource/fonts/inter@5.2.5/latin-700-normal.ttf',
        fontWeight: 700,
      },
    ],
  })

  Font.register({
    family: 'Outfit',
    fonts: [
      {
        src: 'https://cdn.jsdelivr.net/fontsource/fonts/outfit@5.2.5/latin-700-normal.ttf',
        fontWeight: 700,
      },
    ],
  })

  registered = true
}
