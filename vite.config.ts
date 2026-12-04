import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import crypto from 'node:crypto'
import { handlePortalCoursesRequest } from './api/_portalCoursesHandler'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'local-api-middlewares',
      configureServer(server) {
        const localEnv = loadEnv(server.config.mode || 'development', process.cwd(), '')

        server.middlewares.use('/api/portal-courses', async (req, res) => {
          const method = (req.method || 'GET').toUpperCase()
          const finish = (status: number, payload: any) => {
            res.statusCode = status
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
            res.end(JSON.stringify(payload))
          }

          const runWithBody = async (parsedBody: any) => {
            const result = await handlePortalCoursesRequest({
              method,
              body: parsedBody,
              headers: req.headers,
              supabaseUrl:
                localEnv.SUPABASE_URL ||
                localEnv.VITE_SUPABASE_URL ||
                process.env.SUPABASE_URL ||
                process.env.VITE_SUPABASE_URL ||
                'https://akutnisipdhjrrwnupeb.supabase.co',
              serviceRoleKey:
                localEnv.SUPABASE_SERVICE_ROLE_KEY ||
                process.env.SUPABASE_SERVICE_ROLE_KEY ||
                '',
              adminPasskey:
                localEnv.ADMIN_PASSKEY ||
                process.env.ADMIN_PASSKEY ||
                'verbora-relay-2026',
              r2Config: {
                accountId: localEnv.R2_ACCOUNT_ID || process.env.R2_ACCOUNT_ID || '',
                accessKeyId: localEnv.R2_ACCESS_KEY_ID || process.env.R2_ACCESS_KEY_ID || '',
                secretAccessKey: localEnv.R2_SECRET_ACCESS_KEY || process.env.R2_SECRET_ACCESS_KEY || '',
                bucketName: localEnv.R2_BUCKET_NAME || process.env.R2_BUCKET_NAME || '',
                publicUrl: localEnv.R2_PUBLIC_URL || process.env.R2_PUBLIC_URL || '',
              },
            })
            finish(result.status, result.payload)
          }

          if (method === 'GET') {
            await runWithBody(undefined)
            return
          }

          let rawBody = ''
          req.on('data', chunk => {
            rawBody += chunk
          })
          req.on('end', async () => {
            try {
              const parsed = rawBody ? JSON.parse(rawBody) : {}
              await runWithBody(parsed)
            } catch (err: any) {
              finish(400, { error: err?.message || 'Invalid JSON body' })
            }
          })
        })

        server.middlewares.use('/api/home-data', async (req, res) => {
          if (req.method !== 'GET') {
            res.statusCode = 405
            res.end(JSON.stringify({ error: 'Method Not Allowed' }))
            return
          }

          try {
            const supabaseUrl =
              process.env.VITE_SUPABASE_URL || 'https://akutnisipdhjrrwnupeb.supabase.co'
            const supabaseAnonKey =
              process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_nIVc7DMCydkRh3jDWP0OPA_tMfbK1Zj'

            const courseCols =
              'id,title,tagline,short,summary,cover,banner,video,video_size_bytes,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'
            const noBannerCourseCols =
              'id,title,tagline,short,summary,cover,video,video_size_bytes,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'
            const legacyCourseCols =
              'id,title,tagline,short,summary,cover,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'
            const testiCols =
              'id,name,role,image,video,text,badge,is_active,is_spotlight,display_order,created_at'
            const trainerFullCols =
              'id,hero_kicker,name,role_title,quote,bio,photo_url,photo_size_bytes,credential_label,experience_label,learners_label,rating_label,story_heading,story_body,stats,updated_at'
            const trainerCoreCols =
              'id,name,role_title,quote,bio,photo_url,photo_size_bytes,credential_label,experience_label,learners_label,rating_label,story_heading,story_body,updated_at'
            const contestLegacyCols =
              'id,is_active,badge_text,hero_pill_text,title,subtitle,description,deadline_label,entry_fee_label,prizes,steps,rules,updated_at'
            const contestFullCols = `${contestLegacyCols},topic,gmeet_url,start_date,end_date,show_prizes,show_steps`
            const studentRatingCols =
              'id,created_at,image_url,image_size_bytes,label,display_order'
            const headers = {
              apikey: supabaseAnonKey,
              Authorization: `Bearer ${supabaseAnonKey}`,
              Accept: 'application/json',
            }

            let [coursesRes, testimonialsRes, trainerRes, contestRes, studentRatingRes] = await Promise.all([
              fetch(`${supabaseUrl}/rest/v1/courses?select=${courseCols}&is_visible=eq.true&order=display_order.asc`, { headers }),
              fetch(
                `${supabaseUrl}/rest/v1/testimonials?select=${testiCols}&is_active=eq.true&order=display_order.asc,created_at.desc`,
                { headers }
              ),
              fetch(`${supabaseUrl}/rest/v1/trainer_profile?select=${trainerFullCols}&id=eq.master-trainer&limit=1`, { headers }),
              fetch(`${supabaseUrl}/rest/v1/contest_config?select=${contestFullCols}&id=eq.active-contest&limit=1`, { headers }),
              fetch(
                `${supabaseUrl}/rest/v1/student_rating_images?select=${studentRatingCols}&order=display_order.asc,created_at.desc`,
                { headers }
              ),
            ])

            if (coursesRes.status === 400) {
              coursesRes = await fetch(
                `${supabaseUrl}/rest/v1/courses?select=${noBannerCourseCols}&is_visible=eq.true&order=display_order.asc`,
                { headers }
              )
            }

            if (coursesRes.status === 400) {
              coursesRes = await fetch(
                `${supabaseUrl}/rest/v1/courses?select=${legacyCourseCols}&order=display_order.asc`,
                { headers }
              )
            }

            if (trainerRes.status === 400) {
              trainerRes = await fetch(
                `${supabaseUrl}/rest/v1/trainer_profile?select=${trainerCoreCols}&id=eq.master-trainer&limit=1`,
                { headers }
              )
            }

            if (contestRes.status === 400) {
              contestRes = await fetch(
                `${supabaseUrl}/rest/v1/contest_config?select=${contestLegacyCols}&id=eq.active-contest&limit=1`,
                { headers }
              )
            }

            if (!coursesRes.ok || !testimonialsRes.ok) {
              res.statusCode = !coursesRes.ok ? coursesRes.status : testimonialsRes.status
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Upstream Supabase query failed' }))
              return
            }

            const [courses, testimonials, trainerRows, contestRows, studentRatingRows] = await Promise.all([
              coursesRes.json(),
              testimonialsRes.json(),
              trainerRes.ok ? trainerRes.json().catch(() => null) : Promise.resolve(null),
              contestRes.ok ? contestRes.json().catch(() => null) : Promise.resolve(null),
              studentRatingRes.ok ? studentRatingRes.json().catch(() => null) : Promise.resolve(null),
            ])

            const trainerProfile = Array.isArray(trainerRows) ? trainerRows[0] || null : null
            const contestConfig = Array.isArray(contestRows) ? contestRows[0] || null : null
            const studentRatingImages = Array.isArray(studentRatingRows) ? studentRatingRows : null

            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json')
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
            res.end(JSON.stringify({ courses, testimonials, trainerProfile, contestConfig, studentRatingImages }))
          } catch (err: any) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: err?.message || 'Server error' }))
          }
        })

        server.middlewares.use('/api/delete-media', async (req, res) => {
          if (req.method !== 'POST') {
            res.statusCode = 405
            res.end(JSON.stringify({ error: 'Method Not Allowed' }))
            return
          }

          let body = ''
          req.on('data', chunk => { body += chunk })
          req.on('end', async () => {
            try {
              const { public_id, resource_type = 'video' } = JSON.parse(body || '{}')
              if (!public_id) {
                res.statusCode = 400
                res.end(JSON.stringify({ error: 'Missing public_id' }))
                return
              }

              const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'mtjv4nu9'
              const apiKey = process.env.CLOUDINARY_API_KEY || '166842895279799'
              const apiSecret = process.env.CLOUDINARY_API_SECRET || 'rmDaG9U92ql1w0M3220JV14ZDcA'

              const timestamp = Math.round(new Date().getTime() / 1000)
              const signaturePayload = `public_id=${public_id}&timestamp=${timestamp}${apiSecret}`
              const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex')

              const formData = new URLSearchParams()
              formData.append('public_id', public_id)
              formData.append('api_key', apiKey)
              formData.append('timestamp', timestamp.toString())
              formData.append('signature', signature)

              const destroyEndpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resource_type}/destroy`
              const cldRes = await fetch(destroyEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString()
              })
              const data = await cldRes.json()
              res.setHeader('Content-Type', 'application/json')
              if (data.result === 'ok' || data.result === 'not found') {
                res.statusCode = 200
                res.end(JSON.stringify({ success: true, result: data.result }))
              } else {
                res.statusCode = 400
                res.end(JSON.stringify({ success: false, error: data.result }))
              }
            } catch (err: any) {
              res.statusCode = 500
              res.end(JSON.stringify({ error: err?.message || 'Server error' }))
            }
          })
        })
      }
    }
  ],
  base: '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-tanstack': ['@tanstack/react-router'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-lucide': ['lucide-react'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})
