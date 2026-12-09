# Editing the wiki in the browser

Go to `/admin` on the site and choose **Sign in with token**.

1. On GitHub (signed in as an owner of the Spiritual-Experience-Institute organization): Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
2. Repository access: only `Spiritual-Experience-Institute/tandoraworld`. Permissions: **Contents: Read and write**.
3. Paste the token into the editor. It is kept in your browser only.

Every save is a commit to the `main` branch, and Vercel rebuilds in about a minute.

## Keeping Obsidian in step

The Digital Garden plugin only pushes Obsidian → site. Its next publish can overwrite or delete pages edited here.
To edit in both places, switch Obsidian to a Git sync plugin that mirrors **only** the `src/site/notes/Tandora` folder of this repo.
Keep the Canon Bible (DM secrets) out of that folder and out of this repo.
