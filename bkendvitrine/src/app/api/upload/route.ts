import { getUserFromRequest, apiResponse, apiError, unauthorizedError } from '@/lib/auth'
import { NextRequest } from 'next/server'
import sharp from 'sharp'
import path from 'path'
import fs from 'fs/promises'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
const VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo', 'video/x-matroska']
const MAX_IMAGE_SIZE = 10 * 1024 * 1024   // 10 MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024  // 100 MB

// POST /api/upload — Upload file, convert images to WebP and videos to WebM, return URL
export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request as any)
    if (!user) return unauthorizedError()

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const fileType = (formData.get('type') as string) || 'image' // 'image' or 'video'

    if (!file) {
      return apiError('Nenhum arquivo enviado', 400)
    }

    const isImage = IMAGE_TYPES.includes(file.type)
    const isVideo = VIDEO_TYPES.includes(file.type)

    if (!isImage && !isVideo) {
      return apiError(
        'Tipo de arquivo não suportado. Use JPEG, PNG, WebP, GIF, SVG para imagens ou MP4, MOV, WebM, AVI, MKV para vídeos.',
        400
      )
    }

    // Validate file size
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE
    if (file.size > maxSize) {
      return apiError(
        `Arquivo muito grande. Máximo ${isVideo ? '100MB' : '10MB'}.`,
        400
      )
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads')
    try {
      await fs.mkdir(uploadDir, { recursive: true })
    } catch {}

    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 8)

    if (isVideo) {
      // ─── Video: save temporarily, convert to WebM with ffmpeg, return URL ───
      const tempInput = path.join(uploadDir, `_temp_${timestamp}-${random}${path.extname(file.name) || '.mp4'}`)
      const outputFilename = `${timestamp}-${random}.webm`
      const outputPath = path.join(uploadDir, outputFilename)

      // Write temp file
      const arrayBuffer = await file.arrayBuffer()
      await fs.writeFile(tempInput, Buffer.from(arrayBuffer))

      try {
        // Convert video to WebM using ffmpeg
        const ffmpeg = require('fluent-ffmpeg')
        
        await new Promise<void>((resolve, reject) => {
          ffmpeg(tempInput)
            .outputOptions([
              '-c:v libvpx-vp9',       // VP9 codec
              '-crf 35',               // Quality (higher = smaller, 0-63 for VP9)
              '-b:v 0',                // Use CRF mode
              '-c:a libopus',          // Opus audio codec
              '-b:a 64k',              // Audio bitrate
              '-vf scale=-2:720',      // Scale to 720p max, preserve aspect ratio
              '-movflags +faststart',
              '-row-mt 1',             // Row-based multithreading for faster encoding
            ])
            .output(outputPath)
            .on('end', () => resolve())
            .on('error', (err: Error) => reject(err))
            .run()
        })
      } finally {
        // Clean up temp input file
        try { await fs.unlink(tempInput) } catch {}
      }

      const url = `/uploads/${outputFilename}`
      return apiResponse({ url, path: url, key: outputFilename, contentType: 'video/webm' })

    } else {
      // ─── Image: convert to WebP using sharp ───
      const arrayBuffer = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)

      let outputBuffer: Buffer
      let contentType = 'image/webp'
      let ext = 'webp'

      if (file.type === 'image/svg+xml') {
        outputBuffer = buffer
        contentType = 'image/svg+xml'
        ext = 'svg'
      } else {
        outputBuffer = await sharp(buffer)
          .webp({ quality: 85 })
          .toBuffer()
      }

      const filename = `${timestamp}-${random}.${ext}`
      const filePath = path.join(uploadDir, filename)
      await fs.writeFile(filePath, outputBuffer)

      const url = `/uploads/${filename}`
      return apiResponse({ url, path: url, key: filename, contentType })
    }

  } catch (error) {
    console.error('Upload error:', error)
    return apiError('Erro ao fazer upload: ' + (error instanceof Error ? error.message : String(error)), 500)
  }
}
