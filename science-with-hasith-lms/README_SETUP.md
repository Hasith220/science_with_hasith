# Science With Hasith — Quick Setup (Vercel + Supabase)

1. Push this folder to a GitHub repository (private or public).
2. Go to https://vercel.com -> Add New Project -> Import your GitHub repo.
3. In Vercel -> Settings -> Environment Variables, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD` (choose any password for Teacher Admin login)
   - `SMS_API_URL` (your SMS gateway endpoint)
   - `SMS_API_TOKEN` (your SMS API token)
   - `SMS_SENDER_ID` (optional sender ID)
4. Click **Deploy**. Your site will be live in ~2 minutes!
5. Student Login URL format: `https://your-domain.vercel.app/portal/28734000` (or login from the home page using Index Number).
