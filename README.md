# HomeHub — first prototype

A mobile-first household organiser prototype built with React + Vite.

## Run locally
```bash
npm install
npm run dev
```

## Current prototype features
- Responsive dashboard and navigation
- Demo family member switcher
- Tasks and chores with assignment and completion
- Weekly meal planner (edit meals)
- Stock cupboard with quantity controls and low-stock list action
- Shared shopping list
- Family profiles (demo data)
- Upload photo memories (local browser preview)

## Important prototype limitations
This first version stores structured demo data in the current browser's localStorage. Uploaded memory photos are held as local object URLs and are not shared or permanently stored. The family accounts, secure parent/child permissions, real-time cross-device sync, chat, cloud photo storage, notifications and authentication are not connected yet.

## Next production steps
1. Create a private GitHub repository and push this project.
2. Create Supabase project, configure environment variables and schema.
3. Implement household invitations, authentication, roles and row-level security.
4. Persist tasks, meals, inventory and shopping list in Supabase.
5. Store photos in private Supabase Storage and apply family membership checks.
6. Add live updates, messaging, notifications and PWA install support.
