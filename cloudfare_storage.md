# Cloudflare R2 Video Storage & Portal Courses Integration

Status: **Backend, API, Player & Admin UI implemented; Admin Panel route temporarily commented out** (nothing deleted).

---

## 1. Current State Summary

- **Live Supabase Database (`public.portal_videos`):**
  - Existing columns: `id` (uuid PK), `name` (text), `link` (text), `parent_id` (text nullable), `child_id` (text nullable), `created_at` (timestamptz), `updated_at` (timestamptz).
  - Currently `anon` does not have `SELECT`/write privileges on `portal_videos` (`42501 permission denied`), so all reads/writes go securely through the server endpoint `/api/portal-courses` using `SUPABASE_SERVICE_ROLE_KEY`.
  - No extra Supabase tables were created; courses and video mappings both live inside `public.portal_videos`:
    - **Course metadata row:** `parent_id = '__portal_course__'`, `link = 'portal-course://metadata'`, `name = '<Course Name>'`, `child_id = '{"parts":[1,2,3]}'`.
    - **Mapped video row:** `parent_id = '<course_id>'`, `child_id = '<part_no>'` (e.g. `'1'`, `'2'`).
    - Deleting a course or removing a part safely unmaps videos (`parent_id = null`, `child_id = null`) without deleting video records.

- **Admin Panel Route (Temporarily Commented Out):**
  - Commented out in `src/main.tsx` and `scripts/emit-static-routes.mjs` so it does not appear in the live admin sidebar/routes yet:
    - `/verbora-edu-admin/portal-courses`
    - `/shivam-admin/portal-courses`
    - `/admin/portal-courses`
  - All implementation files remain intact and ready to re-enable anytime.

---

## 2. Implemented Files

### Server & Storage Layer
- `api/_r2Storage.ts`
  - Uses `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`.
  - `getR2ConfigStatus(config)` — validates the 5 required R2 env vars.
  - `createR2PresignedUpload(config, { fileName, contentType })` — generates a 15-minute presigned `PUT` URL (`portal-videos/<timestamp>-<rand>-<slug>.<ext>`) so browser uploads go straight to Cloudflare R2 (bypassing Vercel's 4.5 MB serverless body limit).
  - `deleteR2ObjectByUrl(config, videoUrl)` — deletes the R2 object when a video hosted on `R2_PUBLIC_URL` is deleted.
- `api/_portalCoursesHandler.ts`
  - Shared request handler protected by `x-admin-passkey` (`ADMIN_PASSKEY` / `verbora-relay-2026`) and `SUPABASE_SERVICE_ROLE_KEY`.
  - `GET` returns `{ courses, videos, r2Configured, r2MissingKeys }`.
  - `POST` actions:
    - `create-course`, `update-course`, `delete-course`
    - `map-video`, `unmap-video`
    - `get-r2-upload-url`, `create-video`, `delete-video`
- `api/portal-courses.ts`
  - Vercel Node.js serverless endpoint calling `handlePortalCoursesRequest`.
- `vite.config.ts`
  - Dev middleware mounting `/api/portal-courses` via `loadEnv` so `.env.local` works in `npm run dev`.

### Client API, Types & Video Player
- `src/types/database.ts` — `PortalCourse`, `PortalVideo`, `PortalCoursesData`.
- `src/api/portalCourses.ts` (exported via `src/api/index.ts`):
  - `getPortalCoursesData`, `createPortalCourse`, `updatePortalCourse`, `deletePortalCourse`, `mapVideoToCoursePart`, `unmapVideoFromCourse`, `createPortalVideo`, `deletePortalVideo`, `uploadVideoToCloudflareR2` (with XHR upload progress).
- `src/lib/videoEmbed.ts`
  - Recognizes direct MP4/WebM/MOV/M4V, `.r2.dev`, `.r2.cloudflarestorage.com`, Cloudinary videos (`kind: 'video'`), YouTube (`kind: 'youtube'`), Vimeo, and Google Drive.
- `src/components/VerboraSmartVideoModal.tsx`
  - `VerboraVideoThumbnail`: zero-iframe facade thumbnail (renders YouTube thumbnail or native `<video src="...#t=0.5" preload="metadata">` frame preview with VERBORA badge + play icon).
  - `VerboraSmartVideoModal`: VERBORA-branded modal powered by `plyr` (`plyr@3.8.5`), supporting both 16:9 landscape and 9:16 vertical R2 MP4 videos (`max-height: 72vh`, natural aspect ratio), custom pause/resume overlay, and End-of-Video VERBORA Course Enrolment CTA (`Enrol / Book Free Demo`, `Explore Courses`, `Replay Lesson`).
- `src/components/PortalCoursesSection.tsx` & `src/adjustments.css`
  - Create courses + part numbers, add/remove parts, rename/delete courses.
  - **Add Video to `portal_videos`**: `Upload to Cloudflare R2` tab (with progress bar & missing-env notice) + `Add by URL` tab + optional auto-map to Course & Part No.
  - Map/unmap/switch parts + delete videos + embedded preview modal.

---

## 3. Environment Variables Required

Configured in `.env.example` (set actual secrets in `.env.local` for local dev and in Vercel Project Settings → Environment Variables for production):

```env
# Supabase Server Key (already added to local .env.local)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Cloudflare R2 Storage
R2_ACCOUNT_ID=your-cloudflare-account-id
R2_ACCESS_KEY_ID=your-r2-access-key-id
R2_SECRET_ACCESS_KEY=your-r2-secret-access-key
R2_BUCKET_NAME=verbora-portal-videos
R2_PUBLIC_URL=https://pub-your-bucket-id.r2.dev
```

---

## 4. Cloudflare R2 Bucket Setup Checklist (Pending User Setup)

1. **Create Bucket:** Cloudflare Dashboard → **R2 Object Storage** → Create bucket (e.g., `verbora-portal-videos`).
2. **Enable Public Access:** Bucket **Settings → Public Development URL** (`r2.dev`) or connect a custom domain → copy URL to `R2_PUBLIC_URL`.
3. **Create S3 API Token:** R2 Overview → **Manage R2 API Tokens → Create API Token** with **Object Read & Write** permissions → copy `Access Key ID`, `Secret Access Key`, and `Account ID`.
4. **Configure Bucket CORS Policy** (required for direct browser `PUT` uploads):
   ```json
   [
     {
       "AllowedOrigins": [
         "http://localhost:5173",
         "https://your-production-domain.com"
       ],
       "AllowedMethods": ["GET", "PUT", "HEAD"],
       "AllowedHeaders": ["Content-Type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

---

## 5. How to Re-Enable the Admin Panel Route Later

Uncomment the blocks marked `Temporarily disabled / commented out — see cloudfare_storage.md` in:
1. `src/main.tsx` (imports `Layers` & `PortalCoursesSection`, `portalCoursesRoutePath`, `portalCoursesDbError`, `adminPortalCoursesQuery`, `queryClient.invalidateQueries(['admin-portal-courses'])`, sidebar `<Link>`, `{activeSection === 'portal-courses' && ...}`, the 3 route declarations, and their entries in `routeTree`).
2. `scripts/emit-static-routes.mjs` (the 3 `portal-courses` static route entries).
3. Run `npm run build` to verify.

---

## 6. Verification Done So Far

- `npx tsc --noEmit` on `api/_r2Storage.ts`, `api/_portalCoursesHandler.ts`, `api/portal-courses.ts` passed.
- `npm run build` (`tsc -b && vite build && node scripts/emit-static-routes.mjs`) passed.
- Verified `createR2PresignedUpload` and `resolveVideoPreviewSource` for `.r2.dev` / `.mp4` URLs.
- Verified live Supabase `portal_videos` operations (`GET`, `create-course`, `map-video`, `unmap-video`, `delete-course`, `create-video`, `delete-video`).
