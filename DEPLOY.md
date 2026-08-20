# Getting your ERP live — step by step

You don't need to write any code for this part. About 15–20 minutes.

## 1. Create the database (Supabase)
1. Go to supabase.com → sign up → "New Project."
2. Once it's created, open the **SQL Editor** (left sidebar).
3. Open `supabase/schema.sql` from this project, copy the whole file, paste it into the SQL Editor, and click **Run**. This creates every table, the calculation views, and the security rules in one go.
4. Go to **Authentication → Users** and create your own login (your email + a password). This will be your Admin account.
5. Go to **Table Editor → profiles**, find the row for the user you just created, and set `role` to `admin`.
6. Go to **Settings → API** and copy the **Project URL** and the **anon public key** — you'll need these in step 3.

## 2. Put the code on GitHub
1. Create a free GitHub account if you don't have one.
2. Create a new repository (e.g. "packaging-erp").
3. Upload all the files from this project into that repository (GitHub's web uploader works fine — no command line needed).

## 3. Deploy to Vercel
1. Go to vercel.com → sign up with your GitHub account.
2. Click **New Project** → select the repository you just created.
3. Before clicking Deploy, add two **Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL` → paste the Project URL from step 1.6
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → paste the anon public key from step 1.6
4. Click **Deploy**. In a minute or two you'll get a live web address (like `packaging-erp.vercel.app`) — that's your ERP, accessible from any browser, anywhere.

## 4. Log in
Go to your new address, log in with the admin email/password you created in step 1.4. From there, everything in the app (adding customers, CSRs, orders) is done through the interface — no more setup needed.

---
Once the next modules (Dashboard, CSR performance, China Payments, Expenses & Salaries, Monthly Performance) are built, you'll just re-upload the updated files to GitHub and Vercel redeploys automatically — no repeat of these steps.
