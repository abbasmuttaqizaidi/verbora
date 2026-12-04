# VERBORA Education — Website Domain, Brand & Home Page Sections Brief

Use this document as a complete reference for designing a new UI/layout for **VERBORA**.

---

## 1. Domain & Brand Identity

- **Brand Name:** VERBORA (`VERBORA Education`)
- **Domain / Niche:** Online & Offline **Spoken English, Business Communication, Public Speaking, Interview Preparation, Personality Development, and Executive Communication Coaching** (EdTech / Communication Skills Academy).
- **Core Value Proposition:**
  - Practical speaking-first methodology (80% active speaking practice, zero-judgment safe space, real-world fluency instead of textbook grammar memorization).
  - Live interactive 1-on-1 & small-batch coaching via Zoom/Google Meet + offline hub workshops in Bangalore.
- **Target Audience:**
  - Working professionals (software engineers, managers, founders, client-facing teams)
  - Job seekers & college graduates preparing for HR/behavioral interviews & group discussions
  - Aspiring public speakers
  - Everyday learners looking to overcome English hesitation and speak naturally
- **Official Contact & Operations:**
  - **Email:** `connect@verbora.in`
  - **Phone / WhatsApp:** `+91 6362747891`
  - **Address:** `SG Palya, Bangalore, Karnataka 560029`
  - **Hours:** `Mon – Sat: 9 AM – 8 PM`
  - **Batch Schedule:** `Batches start every Monday`
- **Visual Brand Palette (Current Design Tokens):**
  - Deep Navy / Midnight Slate (`#020817`, `#061435`, `#0b1c3e`)
  - Electric Cyan / Sky Blue (`#38bdf8`, `#0ea5e9`, `#0e5ec7`, `#2563eb`)
  - Gold Guarantee Accent (`#f8d254`, `#eab308`, `#c99015`)
  - Clean Light Surface Cards (`#ffffff`, `#f8fafc`) for content sections below the Hero
  - **Fonts:** `Montserrat`, `Manrope`, `DM Sans`

---

## 2. Home Page (`/`) — Complete Section-by-Section Breakdown (In Order)

### 0. Top Navigation Header (`SiteHeader`)
- **Style:** Transparent navbar floating over the dark Hero on the home page (white/light surface on subpages).
- **Elements:**
  - Brand logo (`VERBORA` symbol + wordmark)
  - Nav Links: `Home`, `About Us`, `Trainer`, `Courses` (dropdown with all active courses), `Contest` (with `LIVE` badge when active), `Success Stories`, `Contact`
  - Action Controls: Course Search button/panel (`Find the right program…`), primary CTA button `Book Free Demo`

---

### 1. Hero Section (`Hero`)
- **Visual Style:** Full-viewport (`100dvh`) dark atmospheric backdrop with interactive 3D elements (no background video):
  - Real-time 3D rotating wireframe communication globe + 3 layered 3D voice-wave ribbons + depth bokeh particles + cursor spotlight + receding 3D horizon grid + 3D gyroscopic orbital rings.
- **Left Column (`hero-copy`):**
  - **H1 Headline:** `Speak Confidently. Communicate Professionally.` (with gradient shimmer & hand-drawn underline SVG on `Professionally.`)
  - **Subheadline:** `VERBORA helps you build essential communication skills with practical learning, expert guidance, and the confidence to express yourself.`
  - **Primary & Secondary CTAs:**
    - Primary: `Join Speech Contest` (links to `/contest` when contest is active, otherwise `Explore Courses`)
    - Secondary: `How It Works` (scrolls to `#about`)
  - **3 Key Highlights Strip:**
    1. `Practical` — `Skill Building`
    2. `Guided` — `Learning`
    3. `Focused` — `On Your Goals`
  - **Student Rating Glass Banner:**
    - Label: `Student Rating` — `Trusted by thousands of learners`
    - Score: `4.8 / 5` + 5 Gold Stars
    - Student Proof: 4 rotating student avatar photos + `500+ Happy Students`
- **Right Column (`HeroGuaranteeCard` — Interactive 3D Tilt Card):**
  - Top overlapping 3D gold & royal blue shield checkmark badge
  - Heading: `Our Confidence Guarantee`
  - Copy: `If you don’t feel more confident in your communication within` → `15 days`
  - Refund Callout Box: `Get 15% Course Fee Refund`
  - Tagline: `Your Learning. Our Responsibility.`

---

### 2. Our Courses Section (`CoursesSection`, `#courses`)
- **Header:**
  - Pill: `Our Courses`
  - Heading: `Comprehensive Courses for Your Growth`
  - Subtitle: `Choose a structured program designed to build fluent, confident, and professional speech.`
- **6 Course Cards Grid (Dynamic from DB, clickable to `/courses/$courseSlug`):**
  1. **Spoken English** — *"Speak fluently. Connect naturally."* (`Be confident.`)
     - Summary: Build the confidence to express yourself clearly in everyday conversations, discussions, and new situations.
     - Topics: Everyday conversation practice, Pronunciation and clarity, Vocabulary in real situations, Building fluency without hesitation.
  2. **Business English** — *"Sound clear. Work confidently."* (`Excel professionally.`)
     - Summary: Communicate with clarity at work, from professional emails and meetings to presenting your ideas with confidence.
     - Topics: Professional conversations, Meetings and workplace vocabulary, Email and written communication, Confident presentations.
  3. **Public Speaking** — *"Find your voice. Own the room."* (`Speak with impact.`)
     - Summary: Learn to organize your thoughts, speak with presence, and deliver a message that people remember.
     - Topics: Structuring a compelling talk, Voice and body language, Handling nerves and questions, Storytelling and audience connection.
  4. **Interview Preparation** — *"Show your strengths. Get ready."* (`Get Hired.`)
     - Summary: Practice answering questions, communicating your strengths, and approaching important interviews with greater confidence.
     - Topics: Introducing yourself effectively, Common interview scenarios, Answer structure and delivery, Mock interviews and feedback.
  5. **Personality Development** — *"Unlock your potential. Be your best."* (`Be Your Best.`)
     - Summary: Develop personal presence, emotional intelligence, body language, and the mindset to succeed in personal and professional life.
     - Topics: Body language and self-presence, Active listening and emotional intelligence, Overcoming self-doubt and hesitation, Etiquette and professional demeanor.
  6. **Executive Communication** — *"Lead conversations. Influence rooms."* (`Lead with presence.`)
     - Summary: Master high-stakes stakeholder conversations, strategic persuasion, leadership presence, and crisp executive storytelling.
     - Topics: Boardroom & stakeholder pitching, Persuasive framing & conciseness, Handling tough Q&A with poise, Cross-cultural leadership fluency.
  - *(Each card supports cover artwork, fee & discount %, and optional upcoming/blurred badge.)*

---

### 3. Career Readiness / Placements Marquee (`PlacementsSection`, `#placements`)
- **Header:**
  - Heading: `Career Readiness for Leading Global Companies`
  - Subtitle: `Learners who complete our communication programs build the fluency and interview confidence needed to get hired and excel at top employers.`
- **Infinite Horizontal Logo Marquee (10 Companies):**
  1. `TCS` (Tata Consultancy Services)
  2. `Wipro` (Technology & Consulting)
  3. `Infosys` (Global Digital Services)
  4. `Accenture` (Strategy & Consulting)
  5. `Genpact` (Enterprise Operations)
  6. `Deloitte` (Audit, Tax & Advisory)
  7. `Microsoft` (Cloud & Enterprise Tech)
  8. `Google` (Search, AI & Cloud)
  9. `Netflix` (Global Streaming & Tech)
  10. `Apple` (Consumer Hardware & AI)

---

### 4. VERBORA Communication Gym (`CommunicationGymSection`, `#communication-gym`)
- **Concept:** A recurring community membership for regular live speaking practice.
- **Left Column:**
  - Status Pills: `Admissions Open` (with live dot) + `₹1,399 / Month`
  - Title: `VERBORA Communication Gym`
  - Tagline: `Speak. Debate. Role-play. Grow.`
  - Description: `A practical communication community where you build fluency, confidence and public-speaking skills through real conversations, interactive activities and consistent practice.`
  - 4 Highlight Mini-Cards: `Only 12 Members` | `5 Days a Week` | `Interactive Sessions` | `Confidence for Life`
  - `WHAT HAPPENS IN THE GYM?` Activity Pills:
    - `Group Discussions`
    - `Debates & Role Plays`
    - `Extempore Speaking`
    - `English Learning`
    - `Storytelling & More!`
  - CTA Button: `Join the Communication Gym` + Note: `Limited to 12 members per batch`
- **Center Column:**
  - Live group speaking practice session photograph
- **Right Column:**
  - `HOW IT WORKS` Card (3 Steps):
    - `01` **Join a Small Group** — Learn alongside 9 other enthusiastic learners from different walks of life.
    - `02` **Train Three Days a Week** — Participate in debates, role plays, impromptu speaking and English practice.
    - `03` **Build Confidence** — Get personalised feedback and see your progress.
  - `FOUNDING MEMBERSHIP` Pricing Card:
    - Price: `₹1,399 / month`
    - Meta: `5 Days per week • 6-12 Members per Batch`
    - Pill: `A Practical Speaking Community for Life.`

---

### 5. Why Trust VERBORA (`WhySection`, `#about`)
- **Left Editorial Column:**
  - Kicker: `WHY TRUST VERBORA?`
  - Headline: `Because every voice deserves to be heard, respected and developed.`
  - Lead Copy: Explains that communication cannot be mastered via textbooks or memorized sentences, and grows in a respectful, encouraging environment.
  - Highlight Callout Card: `At Verbora, we don't just train people to communicate. We create an environment where they discover the power of their own voice.`
  - CTA Button: `Book Free 1-on-1 Assessment`
- **Right Belief Column (3 Numbered Pillars):**
  - `01` Holistic personal growth (thinking independently, active listening, real-world confidence).
  - `02` Personalized guidance, spontaneous speaking exercises, and meaningful interactions over repetitive lessons.
  - `03` Building a generation of articulate, confident, independent individuals who lead with conviction.

---

### 6. Master Coach / Trainer Profile (`HomeTrainerSection`, `#trainer-profile`)
- **Header:**
  - Heading: `Meet Your Master Coach`
  - Subtitle: `Guided personally by Bijay Adhikari — learn proven fluency frameworks, stage confidence, and practical mentorship.`
- **Top Showcase Grid:**
  - **Portrait Card:** Coach photo (`Bijay Adhikari`) with floating badges (`10+ Yrs Mentorship`, `Certified TESOL Coach`, `12,000+ Alumni`).
  - **Info Column:**
    - Name: `Bijay Adhikari`
    - Role: `Founder & Lead Communication Coach at VERBORA`
    - Quote: `“Fluency isn’t about using complex, difficult words. It’s about calming your mind, organizing your thoughts with clarity, and speaking with unwavering confidence.”`
    - Bio summary (10+ years speech mentorship, 12,000+ students coached)
    - 4 Credential Chips: `Certified TESOL Coach`, `10+ Yrs Mentorship`, `12,000+ Alumni`, `4.9★ Rated`
    - CTAs: `Book 1-on-1 Consultation` + `View Full Trainer Profile` (`/trainer`)
- **Bottom Blocks:**
  - Optional Trainer Stats Strip (editable from admin)
  - `The Story Behind VERBORA` narrative block (`“I saw brilliant minds silenced by communication fear.”`)

---

### 7. Testimonials / Success Stories (`StoriesSection`, `#stories`)
- **Header:**
  - Heading: `Testimonials`
  - Subtitle: `Hear directly from learners who transformed their fluency and confidence.`
- **Layout:** Horizontally scrolling single-row card track (powered by Supabase `testimonials` with static fallback).
- **Each Card Contains:**
  - Student avatar, Name, Role & Course, Category badge (e.g., `Fluency & Workplace English`)
  - Quote text
  - Optional `Watch Video Testimonial` button (opens `StoryVideoModal`)

---

### 8. Site Footer (`SiteFooter`, `#contact`)
- **Pre-Footer CTA Banner:**
  - Badge: `Free Demo`
  - Heading: `Ready to Speak with Confidence?`
  - Copy: `Join ambitious learners and professionals who unlocked fluency and career growth with VERBORA.`
  - CTA: `Book Free Demo` (`Free 1:1 Consultation · Expert Feedback`)
- **4-Column Footer Grid:**
  1. **Brand & Mission:** Logo, mission statement, social links (`LinkedIn`, `Instagram`, `YouTube`)
  2. **Our Programs:** Dynamic links to all course detail pages
  3. **Navigation:** `Home`, `About Us`, `Meet the Trainer`, `Success Stories`, `Contact Us`, `Book Demo`
  4. **Get in Touch:** Email, Phone, Bangalore address, Hours, `Batches start every Monday` live badge
- **Bottom Legal Bar:** `© 2026 VERBORA Education. All rights reserved.` + `Privacy • Terms • Cookies`

---

### 9. Global Interactive Overlays on Home Page
- **`DemoModal`:** Opens either in `Book Free Demo` mode or `Join the Communication Gym` mode (also auto-opens once after 1.2s on first visit with a 48-hour cooldown).
- **`WhatsAppFloatingButton`:** Persistent floating WhatsApp chat trigger.

---

## 3. Other Public Routes in the App (For Design Consistency)
- `/about` — About Us (Stats, Why We Built VERBORA, 4 Coaching Pillars, 4-Step Methodology, Target Cohorts)
- `/trainer` — Full Master Coach Profile (Hero, Stats, Story, 4 Pillars, Specializations, 1-on-1 Mentorship Steps, Alumni Reviews, Credentials)
- `/courses` & `/courses/$courseSlug` — Course Catalog & Individual Course Detail Page (banner/preview video, syllabus topics, fee & discount pricing, enrol/demo form)
- `/contest` — Spoken English & Confidence Challenge (active topic, live Google Meet link, dates, prizes, steps, rules, registration form)
- `/stories` — Success Stories & Video Testimonials showcase
- `/contact` — Diagnostic Demo & Contact Enquiry page
