# MangalaMate: Wedding Budget Planner for Sri Lankan Couples

*Your wedding budget's best mate.* A friendly, playful, mobile-first wedding budget planner with email reminders and receipt/bank-transfer proof uploads.

## Project docs

| # | Document | What's inside |
|---|---|---|
| 01 | [Market research](docs/01-market-research.md) | Existing budget trackers compared, user complaints, Sri Lankan wedding realities, our opportunity |
| 02 | [Product plan](docs/02-product-plan.md) | Vision, users, design principles, features (MVP / V1 / later), sitemap, flows, default budget split, email reminder spec, design direction, roadmap |
| 03 | [Design](docs/03-design.md) | Colours, fonts, responsive rules, screen-by-screen decisions, picture slots. Live canvas: [MangalaMate Wedding Budget Planner](https://claude.ai/artifact/NRKARzLRarS2W8R4huiGTv) · source copy in [design/canvas](design/canvas/) |
| 04 | [Technical workflow (Next.js + MongoDB)](docs/04-tech/README.md) | Stack & architecture, data model, auth & business logic, receipt uploads, email reminders, UI build guide, dev workflow, build phases, launch checklist. Rules for AI-assisted building: [CLAUDE.md](CLAUDE.md) |
| 05 | [AI image prompts](docs/05-ai-image-prompts.md) | Ready-to-paste prompts for ChatGPT, Midjourney and others: Mate the elephant character sheet, Kandyan Poruwa hero, mascot poses, empty states, social share image, cultural-accuracy notes, export checklist. Finished images: [design/images](design/images/) |

## Run the app locally

Needs Node 22+, pnpm and MongoDB on `localhost:27017` (Windows service, or `pnpm db:up` with Docker).

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm check          # lint, types, unit tests
```

Sign in at `/sign-in` (the link is printed in the server log while `EMAIL_DRY_RUN=true`), then `pnpm seed --email <your email>` and open `/home`. Details: [docs/04-tech/06-dev-workflow-and-phases.md](docs/04-tech/06-dev-workflow-and-phases.md).

## How we're working

One step at a time, with a review after each step: **Plan → Design → Tech docs → Image prompts → Build**.
