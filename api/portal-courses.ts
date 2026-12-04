import { handlePortalCoursesRequest } from './_portalCoursesHandler.ts'

declare const process: { env: Record<string, string | undefined> }

export const config = {
  runtime: 'nodejs',
}

export default async function handler(req: any, res: any) {
  const supabaseUrl =
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    'https://akutnisipdhjrrwnupeb.supabase.co'
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  const adminPasskey = process.env.ADMIN_PASSKEY || 'verbora-relay-2026'

  const result = await handlePortalCoursesRequest({
    method: req.method || 'GET',
    body: req.body,
    headers: req.headers,
    supabaseUrl,
    serviceRoleKey,
    adminPasskey,
    r2Config: {
      accountId: process.env.R2_ACCOUNT_ID || '',
      accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      bucketName: process.env.R2_BUCKET_NAME || '',
      publicUrl: process.env.R2_PUBLIC_URL || '',
    },
  })

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
  return res.status(result.status).json(result.payload)
}
