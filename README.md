# IBS Hyderabad — DAP Portal

Full-stack portal for managing the **Digital Assistantship Program (DAP)**: 30 MBA student ambassadors (15 Year 1 + 15 Year 2, including 3 DAP Heads), faculty event coverage requests, in-app Google Drive/YouTube video verification with Brand Safety sign-off, Off-Campus Evergreen Backup Bank, Gemini Idea Studio, monthly 10-point performance reviews, stipend status tracking, mid-June recruitment, private incidents log, and monthly HQ reports for the VP of Marketing.

Built with **Next.js 14 (JavaScript / App Router)** + **Tailwind CSS** + **Supabase PostgreSQL** — designed for zero-error deployment on Vercel.

---

## Step 1: Set Up Supabase Database (2 Minutes)

1. Go to [https://supabase.com](https://supabase.com) and create a new project (or open your existing project).
2. Open **SQL Editor → New Query**.
3. Copy the entire contents of `supabase/schema.sql` (also provided separately as `supabase_schema.sql`), paste it in, and click **Run**.
4. Go to **Project Settings → API** and copy two values:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **`service_role` secret key** (keep this private — **never** share it publicly or prefix it with `NEXT_PUBLIC_`).

---

## Step 2: Upload Project to GitHub

1. Create a new private repository on GitHub (e.g., `ibs-dap-portal`).
2. Extract this ZIP file on your computer.
3. Upload **all files and folders inside it** so `package.json`, `app/`, `components/`, `lib/`, and `supabase/` sit at the **root** of your GitHub repository.

---

## Step 3: Deploy on Vercel

1. Go to [https://vercel.com](https://vercel.com) → **Add New → Project** → import your GitHub repository.
2. Under **Environment Variables**, add these keys (leave Framework Preset as **Next.js**):

| Key | Value | Required? |
| :--- | :--- | :--- |
| `SUPABASE_URL` | Your Supabase Project URL | **Yes** |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase `service_role` key | **Yes** |
| `SESSION_SECRET` | Any random 32+ character string (e.g. a long passphrase) | **Yes** |
| `COORDINATOR_EMAIL` | Your login email (e.g., `coordinator@ibsindia.org`) | **Yes** |
| `COORDINATOR_PASSWORD` | A strong password for your Coordinator login | **Yes** |
| `GEMINI_API_KEY` | Key from [Google AI Studio](https://aistudio.google.com/apikey) | Optional |
| `GEMINI_MODEL` | `gemini-2.5-flash` (default) | Optional |

3. Click **Deploy**.

> **Note:** Even without `GEMINI_API_KEY`, the Gemini Idea Studio still works via the **Copy Prompt & Open Gemini** button.

---

## Step 4: Connect a Custom Domain (Optional)

1. In Vercel, open your project → **Settings → Domains**.
2. Add your domain (e.g., `dap.ibsexams.in` or `ibsdap.in`).
3. Add the `CNAME` (for subdomains) or `A` record shown by Vercel in your GoDaddy / registrar DNS panel.
4. HTTPS activates automatically once DNS propagates.

---

## Step 5: First-Time Setup Inside the Portal

1. Visit `/login` → **Coordinator** tab → sign in with your `COORDINATOR_EMAIL` and `COORDINATOR_PASSWORD`.
2. Open **Roster & Bench → Bulk Add** and paste your 30 active students (plus any bench candidates):
   ```text
   24BSP0101, Student Name One, 2, head, 9876543210, yes, iPhone 15 Pro, active
   25BSP0205, Student Name Two, 1, student, 9123456780, no, Pixel 8, active
   ```
3. Ask the students to visit `/login` → **First-Time Set PIN**, enter their Enrollment Number, and create a personal 4–6 digit PIN.
4. Share `/request-event` with faculty coordinators for event coverage requests.
5. In mid-June, open **Recruitment** and toggle **Applications OPEN** so 1st-year students can apply at `/apply`.

---

## Security: One-Time Reset Code Flow

- Student PINs are encrypted using Node.js `scrypt` + random per-user salt (never stored in plain text).
- If a student clicks **Forgot PIN?**, **nothing is unlocked**. The request appears in your **PIN Resets** tab.
- After verifying the student on WhatsApp or in person, click **Generate Code** to create a single-use 6-digit code valid for **15 minutes** (auto-locks after 5 wrong guesses).
- Copy the pre-formatted WhatsApp message and send it to the student.

---

## Adding Your Official Payment Note Template Later

Once you have the sample payment note format, only **`app/print/stipend/page.js`** needs to be updated to match your exact college wording, table columns, and signature blocks — no database changes or rebuild of the rest of the portal is required.
