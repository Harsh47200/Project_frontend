# Mamta Engineering Works — Site Improvement Plan

A prioritized, actionable roadmap to harden security, optimize storage/performance, and expand customer & admin features across the Next.js + Spring Boot + PostgreSQL application.

---

## Phase 1: Security & Production Hardening (Immediate)

1. **Protect Rental Requests Endpoint**
   - **Current state**: `GET /api/contact/rent-requests` in `backend/src/main/java/com/mamtaengineering/backend/controller/ContactController.java` is publicly accessible.
   - **Action**: Require `AdminAuthGuard` (`X-Admin-Token`) on `GET /api/admin/rent-requests` and display rental inquiries in a dedicated tab inside `/admin/maintenance`.

2. **Fix CORS Allowed Origins**
   - **Current state**: `backend/src/main/java/com/mamtaengineering/backend/config/CorsConfig.java` hardcodes `@Value("*")`.
   - **Action**: Change to `@Value("${app.cors.allowed-origins:*}")` so `application-prod.properties` (`CORS_ALLOWED_ORIGINS`) restricts production access to your Vercel/custom domain.

3. **Verify Custom Domain in Resend**
   - **Current state**: Default `onboarding@resend.dev` sender only delivers emails to the Resend account owner.
   - **Action**: Verify your domain DNS records in Resend and set `RESEND_FROM` in Render environment variables so customer confirmations and status-update emails reach external inboxes.

4. **Disable Swagger UI in Production (Optional)**
   - **Action**: Add `springdoc.swagger-ui.enabled=false` and `springdoc.api-docs.enabled=false` to `application-prod.properties` while keeping `/swagger-ui.html` enabled in `dev`.

---

## Phase 2: Storage & Mobile Performance (Short Term)

1. **Move Uploaded Photos to Cloud Object Storage**
   - **Current state**: `maintenance_request_images` stores images as `BYTEA` directly in Neon PostgreSQL.
   - **Action**: Integrate Cloudinary or Cloudflare R2 / AWS S3 to store images externally and save only `image_url` in `maintenance_request_images`, keeping Neon database size well within free-tier limits.

2. **Client-Side Image Compression**
   - **Action**: Compress uploaded photos in `frontend/src/component/MaintenanceRequestSection/index.tsx` before upload (target ~300–500 KB max width 1280px) so mobile users on 4G networks submit requests in under 1 second.

3. **Persistent Admin Sessions (Optional)**
   - **Current state**: `AdminAuthGuard` stores active `X-Admin-Token` sessions in an in-memory `ConcurrentHashMap` (cleared on backend restart).
   - **Action**: Persist sessions in a `user_sessions` table or switch to stateless signed JWTs so Render restarts don't log out active admins.

---

## Phase 3: Customer & Admin UX Upgrades (Medium Term)

1. **Unified Admin Dashboard (`/admin/maintenance`)**
   - Add a **Rental Inquiries** tab alongside **Service Requests**, **Catalog**, and **Users & Password**.
   - Add a **One-Click WhatsApp Update** button in the Request Detail Modal to send status/technician updates directly to the customer's mobile number.

2. **Enhanced Customer Request Tracker**
   - Display uploaded machine photos inside the **Track Existing Request** accordion in `MaintenanceRequestSection/index.tsx`.
   - Display assigned technician contact info when status is `SCHEDULED` or `IN_PROGRESS`.

3. **Full India Location / PIN Code Lookup**
   - Expand `india_states`, `india_districts`, and `india_villages` or integrate a PIN-code autocomplete lookup so every village/taluka across India is covered automatically.

---

## Phase 4: SEO, Analytics & Business Growth (Long Term)

1. **SEO & Local Search Optimization**
   - Add `<Head>` metadata (`<title>`, meta description, OpenGraph tags) and `LocalBusiness` JSON-LD structured data targeting `"JCB & Hitachi Repair and Rental in Unjha, Mehsana, Gujarat"`.
   - Generate `sitemap.xml` and `robots.txt`.

2. **Analytics & Conversion Tracking**
   - Track form submissions, WhatsApp clicks, and service-request tracking lookups with privacy-friendly analytics (e.g., Plausible or Google Analytics 4).

3. **Preventive Maintenance Reminders**
   - Scheduled background job to remind past customers when periodic 250-hour / 500-hour JCB or Hitachi servicing is due.

