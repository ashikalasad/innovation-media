# Innovation Media PMS — Skerry-inspired UI Refresh

## কী পরিবর্তন হয়েছে
- Collapsible sidebar: expanded অবস্থায় full logo, collapsed অবস্থায় favicon/icon।
- Light/Dark theme toggle (browser-এ preference মনে রাখে)।
- Dashboard-এর clock card বাদ দিয়ে 7-day mini calendar strip।
- Projects-এ Cards / Table view switch।
- Employees-এ Cards / List view switch, role-wise count, weekly task due-date sparkline এবং employee mini summary।
- নতুন Tasks Board/List page।
- নতুন Calendar Month/Agenda page।
- My Profile & Settings: নিজের নাম, ছবি, ঠিকানা, ফোন এবং password পরিবর্তনের UI।
- Mobile bottom navigation ও responsive layout।

## গুরুত্বপূর্ণ: Supabase Setup
Tasks, Calendar এবং self-service profile fields-এর জন্য নতুন database objects প্রয়োজন। Project-এর root-এ থাকা `SUPABASE_REDESIGN_SETUP.sql` ফাইলটি Supabase Dashboard → SQL Editor-এ খুলে একবার Run করুন।

এই SQL:
- `employee_directory`-এ profile fields/auth user link columns যোগ করে (আগের columns/data মুছে না)।
- `pms_tasks` ও `pms_calendar_events` tables তৈরি করে।
- Project-এ Designer / Pasting / Marketing assignment হলে employee-র জন্য automatic task তৈরি/আপডেট করে; project status অনুযায়ী Hold → To do, Design Running → In progress, Completed/Handover → Done।
- Automatic task-এর আলাদা source key থাকে, তাই manual task overwrite হয় না এবং একই assignment-এ duplicate task তৈরি হয় না। Existing assigned project-গুলোর task-ও একবার backfill হয়।
- RLS policy দিয়ে employee-কে assigned task / assigned event এবং manager-কে team-wide access দেয়।
- `employee-photos` bucket থাকলে পুনরায় তৈরি করে না; নিজের profile photo path-এর জন্য storage policy যোগ করে।

**নোট:** Existing `employee_directory` row-এর `auth_user_id` যদি legacy `user_id` UUID বা matching email থেকে নির্ণয় করা না যায়, তাহলে Admin-কে Supabase Table Editor-এ সেই employee row-তে সংশ্লিষ্ট Auth User ID বসাতে হবে। না হলে self-profile update ও employee assignment ওই employee-র জন্য কাজ করবে না।

## Deploy করার আগে
1. ZIP extract করে project folder-এ ঢুকুন।
2. `.env`-এ আপনার existing Vite Supabase URL ও anon/publishable key রাখুন; ZIP-এর `.env` আপনার বর্তমান environment-এর সঙ্গে মিলিয়ে নিন।
3. `npm install` চালান।
4. Supabase SQL migration একবার Run করুন।
5. `npm run build` সফল হলে আগে feature branch-এ push করে Preview Deployment পরীক্ষা করুন; সব ঠিক থাকলে তারপর review/merge করুন।
6. Vercel Production Deployment Ready হলে Tasks, Calendar, Profile, project/employee views পরীক্ষা করুন।

## সংরক্ষিত বিষয়
Existing project, client, billing/invoice, notifications, reports, performance, role permission এবং Supabase integration-এর source files রাখা হয়েছে। নতুন UI পুরোনো feature-এর উপর overlay/extension হিসেবে যুক্ত করা হয়েছে। নতুন Task/Calendar table ছাড়া অন্য existing business table drop বা rename করা হয়নি।

## সীমাবদ্ধতা / যাচাই
- Source-level JSX/TSX syntax validation করা হয়েছে।
- এই environment-এ `vite` dependency install সম্পূর্ণ হয়নি, তাই production build run করা সম্ভব হয়নি।
- Live Supabase database বা live Vercel deployment-এ end-to-end test করা হয়নি।

### Login / SSO configuration
- Forgot Password uses Supabase Auth email reset. Add the deployed Preview/Production URLs to Supabase Authentication → URL Configuration (Site URL + Redirect URLs).
- Google login requires Google provider Client ID/Secret in Supabase Authentication → Providers.
- Microsoft login uses Supabase's `azure` provider; configure the Microsoft Entra app and provider credentials in Supabase. The app's requested scopes/tenant policy should match your organization.
- Remember me stores the Supabase session in local storage; when unchecked, the session is kept in session storage and ends with the browser session.
- SSO buttons will not authenticate until the providers and redirect URLs are configured in Supabase.
