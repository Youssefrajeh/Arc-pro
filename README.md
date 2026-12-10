# ARC Prosthetics & Mobility website

Static site (Arabic/English) with online booking. Bookings are stored in Supabase.
Until Supabase is connected, the booking form sends the request to WhatsApp instead.

## 1. Database (Supabase) — already set up
Project "arc-booking" (eu-central-1) has the tables, security rules and admin email, and `config.js` is filled in.
Only step left: Supabase dashboard > arc-booking > Authentication > Users > Add user:
arcprosthetic@gmail.com with a strong password (tick "Auto confirm"). That is Ahmad's admin login.
Optional: Authentication > Sign In / Providers > turn off "Allow new users to sign up".

## 2. Deploy (Vercel)
    npm i -g vercel
    cd arc-site
    vercel --prod
Choose "Other" as the framework, no build command, output directory `.`.

## 3. Use it
- Customers book on the home page.
- Ahmad opens `/admin.html`, logs in, then confirms (sends a WhatsApp confirmation), calls, marks done or cancels.
- Opening hours, days and slot length are in `config.js`.
