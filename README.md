# Totally Teens · camp website & portals

Public site, parent portal, staff portal and director portal for Camp Totally Teens.
All data lives in the Airtable base **Totally Teens Camp** (`appKnI7HLOpDMlcfb`).

## Who sees what

| Login email matches… | They get |
|---|---|
| a **Staff** record with **Is Director** ✓ | Director portal (`/admin`) |
| a **Staff** record with an **Accepted** application this season | Staff portal (`/staff`) |
| a **Families** record (**Login Email**) | Family page (`/family`) and their daughters' bunk pages |
| anyone else | Registration form (`/register`) or staff application (`/staff`) |

Everything is checked on the server. Parents only ever see their own family and bunks where a daughter is **In**.

## Registration flow
Application submitted → deposit paid (online link or cash marked by director) → **In**.
Recording a deposit in the director portal creates a Payment and sets the registration to **In**.

## New summer
Director → **Seasons & settings** → *Start a new season* → fill in settings → *Make active*.
Families and campers carry over; registrations, schedule, photos and staff are per season.

## Setup (one time)

1. **Airtable token** – airtable.com/create/tokens → scopes `data.records:read`, `data.records:write` → access: *Totally Teens Camp* base.
2. **Clerk (login)** – clerk.com → new application → sign-in with **Email code** only → copy the two API keys.
3. **Cloudinary (photos)** – cloudinary.com free account → Settings → API Keys → copy the `CLOUDINARY_URL`.
4. **Netlify** – Add new site → Import from GitHub → this repo. Add the variables from `.env.example` under *Site configuration → Environment variables*. Deploy.
5. In Clerk → *Domains*, add your Netlify address when you go live.

## Editing
- Text and prices that change each year live in Airtable (**Seasons** table), not in code.
- Homepage copy: `app/page.tsx`. Colors and fonts: `app/globals.css`.
- Photos on the public homepage: `public/img/`.
