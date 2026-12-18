ZepMail merged frontend project

This folder combines the two uploaded frontend archives.

Merge decisions:
- Used zep-mail-web.zip as the base because it contains the newer multi-account
  account menu/session implementation and updated API/Login changes.
- Preserved the newer independent panel-scrolling CSS from
  zep-mail-frontend_2(2).zip.
- Added the global unread Inbox badge logic from
  zep-mail-frontend_2(2).zip, and made it refresh when the active account changes.
- Kept AccountMenuPopup.jsx and accountStore.js from zep-mail-web.zip.

Before running:
1. Open this folder in VS Code.
2. Create a local .env file in the project root.
3. Add your own backend URL, for example:
   VITE_API_BASE_URL=http://localhost:8080/api
   Use the exact URL/path expected by your Spring Boot backend.
4. Run:
   npm install
   npm run dev

The .env file, node_modules, dist, and .git were intentionally excluded.
This avoids sharing credentials, generated build files, installed dependencies,
or one archive's Git history inside the merged project.
