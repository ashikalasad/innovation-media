# Innovation Media PMS — Skerry UI Redesign

## এই কপির কাজের অবস্থা
- কাজের কপি: `skerry-ui-redesign` (মূল `main` branch থেকে আলাদা রাখার জন্য)
- Dashboard greeting ও weekly calendar একই সারিতে সাজানো হয়েছে।
- Tasks, Calendar এবং My Settings পেজে duplicate global heading সরানো হয়েছে।
- Employee list/card view-তে search ও role filter যোগ করা হয়েছে।
- Chief Designer-কে Graphics Designer role group-এর মধ্যে ধরা হয়েছে; Chief rank আলাদা label হিসেবে থাকে।
- Sidebar-এ সর্বোচ্চ ৮টি primary navigation item এবং অতিরিক্ত item-এর জন্য expandable navigation রাখা হয়েছে।
- Sidebar theme toggle বাদ; theme switch topbar-এ রাখা হয়েছে।
- Page entrance ও hover transition যোগ করা হয়েছে; reduced-motion preference সম্মান করা হয়।
- Footer normal document flow-তে রাখা হয়েছে।

## যাচাই
- `main.jsx` ও `WorkspaceViews.jsx` TypeScript JSX parser দিয়ে syntax parse করা হয়েছে।
- পূর্ণ Vite production build এখনো যাচাই হয়নি; dependency installation environment-এ timeout হয়েছে।
- Supabase SQL migration চালানো হয়নি। Database schema যাচাই না করে `SUPABASE_REDESIGN_SETUP.sql` চালাবেন না।
- Project assignment থেকে automatic task sync, Login password reset/SSO এবং end-to-end Supabase testing এখনো বাকি।

## নিরাপত্তা
- এই কাজের কপি থেকে `.env` বাদ দেওয়া হয়েছে। নিজের environment variable `.env.example` দেখে আলাদাভাবে সেট করুন।
- Supabase secret/service-role key কখনো frontend `.env`-এ বা GitHub-এ প্রকাশ করবেন না।


## Latest implementation pass (2026-12-02)
- App content transitions, hover motion, sidebar transitions and reduced-motion support added.
- Dashboard greeting and week strip kept side-by-side on desktop and stacked on mobile.
- Employee avatars forced to square 1:1 circular crop to prevent stretching.
- Removed duplicate selected-employee modal rendering.
- Added idempotent project-to-task SQL sync using dedicated source columns/index; manual tasks are kept separate. Existing assigned projects are backfilled by the migration.
- Build remains unverified: dependency installation timed out in this environment. Do not deploy until `npm install` and `npm run build` pass locally/CI.
