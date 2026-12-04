import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

export interface R2Config {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  publicUrl: string
}

export function getR2ConfigStatus(config: R2Config): {
  configured: boolean
  missing: string[]
} {
  const missing: string[] = []
  if (!config.accountId.trim()) missing.push('R2_ACCOUNT_ID')
  if (!config.accessKeyId.trim()) missing.push('R2_ACCESS_KEY_ID')
  if (!config.secretAccessKey.trim()) missing.push('R2_SECRET_ACCESS_KEY')
  if (!config.bucketName.trim()) missing.push('R2_BUCKET_NAME')
  if (!config.publicUrl.trim()) missing.push('R2_PUBLIC_URL')
  return {
    configured: missing.length === 0,
    missing,
  }
}

function createR2Client(config: R2Config): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${config.accountId.trim()}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId.trim(),
      secretAccessKey: config.secretAccessKey.trim(),
    },
  })
}

function sanitizeBaseName(fileName: string): { base: string; ext: string } {
  const cleaned = (fileName || 'lesson-video.mp4').trim()
  const dotIdx = cleaned.lastIndexOf('.')
  const rawBase = dotIdx > 0 ? cleaned.slice(0, dotIdx) : cleaned
  const rawExt = dotIdx > 0 ? cleaned.slice(dotIdx + 1).toLowerCase() : 'mp4'
  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'lesson-video'
  const safeExt = /^(mp4|webm|mov|m4v|ogg)$/.test(rawExt) ? rawExt : 'mp4'
  return { base: safeBase, ext: safeExt }
}

export async function createR2PresignedUpload(
  config: R2Config,
  input: { fileName: string; contentType: string }
): Promise<{ uploadUrl: string; objectKey: string; publicUrl: string }> {
  const status = getR2ConfigStatus(config)
  if (!status.configured) {
    throw new Error(`Missing Cloudflare R2 config: ${status.missing.join(', ')}`)
  }

  const { base, ext } = sanitizeBaseName(input.fileName)
  const rand = Math.random().toString(36).slice(2, 8)
  const objectKey = `portal-videos/${Date.now()}-${rand}-${base}.${ext}`
  const contentType =
    input.contentType && input.contentType.startsWith('video/')
      ? input.contentType
      : `video/${ext === 'mov' ? 'quicktime' : ext}`

  const client = createR2Client(config)
  const command = new PutObjectCommand({
    Bucket: config.bucketName.trim(),
    Key: objectKey,
    ContentType: contentType,
  })

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 900 })
  const normalizedPublicBase = config.publicUrl.trim().replace(/\/+$/, '')

  return {
    uploadUrl,
    objectKey,
    publicUrl: `${normalizedPublicBase}/${objectKey}`,
  }
}

export async function deleteR2ObjectByUrl(
  config: R2Config,
  videoUrl: string
): Promise<boolean> {
  const status = getR2ConfigStatus(config)
  if (!status.configured || !videoUrl) return false

  const normalizedPublicBase = config.publicUrl.trim().replace(/\/+$/, '')
  if (!videoUrl.startsWith(`${normalizedPublicBase}/`)) {
    return false
  }

  const objectKey = decodeURIComponent(
    videoUrl.slice(normalizedPublicBase.length + 1).split('?')[0]
  )
  if (!objectKey) return false

  const client = createR2Client(config)
  await client.send(
    new DeleteObjectCommand({
      Bucket: config.bucketName.trim(),
      Key: objectKey,
    })
  )
  return true
}
