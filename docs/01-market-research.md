# 01 · Market Research: Wedding Budget Trackers

> Step 1 of the project. What already exists, what couples complain about, and what a Sri Lankan couple needs that nobody offers.
> Researched: 23 Dec 2026. Sources are listed at the bottom. Most comparison articles are affiliate or vendor content, so treat their claims as pointers, not facts.

---

## 1. TL;DR

- The big wedding apps (Zola, The Knot, WeddingWire, Joy) are built for US weddings. Their budget tools are a **side feature** used to sell vendors, registries and upgrades.
- Couples still **keep a spreadsheet next to the app** because the budget tools are thin, and then hate the spreadsheet because it is joyless and hard for two people (plus parents) to share.
- **None of the tools we found handle the things that drive a Sri Lankan wedding budget:** LKR, cost per plate × guest count, the hotel "++" (service charge + taxes), several events (engagement, wedding, homecoming), bride's side vs groom's side contributions, and payment-due reminders for advances and balances.
- The few Sri Lankan options (Magul.lk 2019, MyWish.lk 2013, "Plan a Wedding") are old, vendor-directory-led, or don't say whether they support LKR.
- **The gap:** a friendly, mobile-first, ad-free budget planner that thinks in *per-plate, ++ and two families*, and emails you before money is due.

---

## 2. Global apps compared

| App | Budget tool | Strengths | Weaknesses / complaints |
|---|---|---|---|
| **Zola** | Free budget tracker + checklist in one login | All-in-one: registry, website, guest list | Paid extras in iOS app (seating chart, SMS); 2.5% card fee on cash gifts despite "free" marketing; smaller vendor list |
| **The Knot** | Budget + checklist, estimates from "typical couples" | Huge US vendor directory, free app | Dashboard pushes partner promotions; one enquiry → 10–20 vendor contacts (lead spam); reports of budget items resetting/duplicating after an update; website removed a year after the wedding |
| **WeddingWire** | Budget, checklist, vendor manager | Fastest setup, free seating chart | Same vendor spam as The Knot; mobile crashes; promo emails after account deletion |
| **Joy** | "Minimal" budget tracker | Best free guest list + RSVP | Couples pair it with a spreadsheet; upsell prompts mid-flow |
| **Minted** | None | Beautiful stationery | Not a budget tool at all |
| **Bridebook (UK)** | Free budget calculator | Simple | UK-centric, no table planner |
| **WedSites** | Budget only in the US$199 tier | — | Paywalled; site goes offline when the plan ends |
| **Goodbudget** | Envelope budgeting shared by 2 people | Real shared budgeting | Not wedding-specific |
| **Splitwise** | Who paid / who owes | Great for splitting costs | Not a planner |
| **Excel / Google Sheets** | Free templates | Flexible, parents understand it | Boring, error-prone, awful on a phone, no reminders |
| **Small iOS apps** (WedBudget, Wedding Wallet, etc.) | Category limits, expenses | Focused | Single-device, no partner sharing, no LKR logic |

### Sri Lankan options found

| Option | What it is | Status |
|---|---|---|
| **Magul.lk** | One-stop wedding planning app (Daily FT, 2019) | Old article; budget tracker not confirmed. **Note: the name "Magul" is taken, so we should not use it.** |
| **MyWish.lk** | Wedding services platform with a "Wedding Budget Planner" (2013) | Could not confirm it still runs |
| **Plan a Wedding** | Free app for Sri Lankan weddings: budget, guests, seating, partner sharing | Landing page doesn't mention LKR or per-plate logic |
| **Fiverr Google Sheets templates** | Custom spreadsheets | The "boring table" the couple wants to avoid |

---

## 3. Recurring complaints across all apps

1. **Vendor spam and upsells.** The budget tool is bait for vendor leads.
2. **Paywalls in the middle of a task.** "Unlock seating for $14.99" while you're working.
3. **Spreadsheet fallback.** The budget tool is too thin, so couples keep a sheet as well.
4. **Data that goes missing.** Budget lines reset, RSVPs vanish after updates.
5. **Bad on mobile.** Builders and tables that don't work on a phone, which is where couples actually plan (on the bus, at the vendor's shop).
6. **No payment-due reminders.** Not one source mentioned reminders for deposits or balance payments. Couples log deposits by hand and remember the due dates themselves.
7. **No multi-currency / local logic.** Nothing mentions LKR, per-plate pricing or service charges.
8. **Weak collaboration.** Partner sharing is rare and parents are never considered, yet in Sri Lanka the families often pay.
9. **The site disappears after the wedding.** Couples lose their records.

---

## 4. What makes a Sri Lankan wedding budget different

These drive the feature list in [02-product-plan.md](02-product-plan.md).

| Reality | What it means for the app |
|---|---|
| **Cost is driven by guest count × per-plate price.** Hotels and halls quote per head (e.g. Hilton Colombo ballroom lunch packages from Rs. 10,000/person in 2025 and Rs. 11,000 in 2026; budget halls quote far less). | Venue/catering must be a **per-plate calculator**, not a single number. A guest-count slider shows the money impact live. |
| **"Nett" vs "++" quotes.** Hotel prices are often quoted "++" (plus service charge plus taxes), or "taxes extra". | A built-in **"++" toggle** that adds service charge and taxes, so the couple compares quotes fairly. Rates must be editable because they change. |
| **More than one event.** Engagement, wedding day (Poruwa / church / Hindu / Nikah), homecoming, sometimes a registration day and a pre-shoot. | Budgets split by **event**, each with its own guests and date. |
| **Two families pay.** Costs are often split between the bride's side, the groom's side and the couple. | Every expense can be tagged **who's paying**: Bride's family / Groom's family / Couple / Shared. |
| **Advances and balances.** Vendors take an advance on booking and the balance before or on the day. | Each vendor has a **payment schedule**, and every due date triggers **email reminders**. |
| **Culture-specific costs.** Nekath / astrologer, Poruwa decoration, Jayamangala Gatha singers, Ashtaka, drummers and dancers, wedding cake structure plus cake boxes for guests, Kandyan bridal dressing (Osariya), going-away outfit, kiribath and kavili for the homecoming, liquor and corkage, wedding car, thali for Tamil weddings, Nikah and Walima costs for Muslim weddings. | **Ready-made category templates** for Sinhala Buddhist, Tamil Hindu, Muslim, Christian and mixed weddings, so the couple doesn't start from a blank sheet. |
| **Cash gifts (envelopes).** Guests often give cash, which offsets the cost. | Optional **gifts-received tracker** showing the real net cost. |
| **Rising costs, smaller weddings.** Couples are cutting guest lists (one went from about 400 guests to close family only) and moving money towards a home or travel. | "What-if" mode: *"Cutting 50 guests saves Rs. 650,000."* |
| **People talk in lakhs.** "The hall is 12 lakhs." | Show **Rs. 1,200,000 (12 lakhs)** and accept lakh input. |
| **Planning happens on phones and WhatsApp.** | **Mobile-first**, installable as an app, one-tap WhatsApp/call buttons for vendors. |
| **Three languages.** | English first, then Sinhala and Tamil (phase 2). |

---

## 5. Our opportunity (positioning)

> **"The friendly wedding budget planner made for Sri Lankan couples, and their families."**

- **No vendor spam, no ads, no paywalls in the middle of a task.**
- **Thinks the way a Sri Lankan wedding is paid for:** per plate, "++", two families, several events, advances and balances.
- **Reminds you before money is due**, by email.
- **Feels like an app, not a spreadsheet:** cards, progress rings, quick-add, little celebrations. The spreadsheet is still there as an export for the parents.
- **Your data stays.** Export to PDF/Excel at any time and keep it after the wedding.

---

## Sources

- [Zola: Best wedding planning apps](https://www.zola.com/expert-advice/best-wedding-planning-apps)
- [The Knot: Top apps for wedding planning](https://www.theknot.com/content/top-apps-need-for-wedding-planning)
- [Unstar: Zola, The Knot, Joy, WeddingWire, Minted ranked 2026](https://unstar.app/ar/blog/zola-the-knot-joy-weddingwire-minted-wedding-planning-apps-ranked-2026)
- [Lilach Bullock: Best wedding budget apps](https://www.lilachbullock.com/best-wedding-budget-apps/)
- [Knowledgelib: Best wedding planning apps 2026](https://knowledgelib.io/lifestyle/wedding/wedding-planning-apps/2026)
- [Daily FT: Magul.lk, a one-stop app for wedding planning](https://www.ft.lk/lifestyle/Magul-lk-a-one-stop-app-for-wedding-planning/8-688582)
- [YourStory: MyWish.lk](https://yourstory.com/2013/08/sri-lankas-mywish-lk-an-all-in-one-platform-for-wedding-services)
- [Plan a Wedding (landing page)](https://plan-a-wedding-landing.pages.dev/)
- [Life.lk: How much you actually paid for Aunty Ranjini's plate](https://www.life.lk/lankanweddings/15287/How-much-you-actually-paid-for-aunty-Ranjinis-plate) (2016 per-plate prices, now outdated)
- [Life.lk: The end of the big fat Sri Lankan wedding?](https://www.life.lk/article/plus/The-End-of-the-Big-Fat-Sri-Lankan-Wedding/253/21982)
- [The Morning: Sri Lanka and destination weddings (2026)](https://www.themorning.lk/articles/4TgugwEnBvR6tBX9lQlT)
- [WedMeGood: Sri Lanka wedding venues](https://www.wedmegood.com/vendors/sri-lanka/wedding-venues/) (per-plate listings, "taxes extra")
- [Magzter / Daily FT: Hilton Sri Lanka wedding offers](https://www.magzter.com/hi/stories/newspaper/Daily-FT/HILTON-HOTELS-IN-SRI-LANKA-LAUNCH-NEW-EXCLUSIVE-OFFERS-FOR-WEDDINGS)

**Gaps in the research:** we found no reliable current source for service charge, VAT or SSCL rates on wedding packages, and no recent full cost breakdown in LKR. Before launch, ask 3–5 venues for real 2027 quotes to tune the default templates.
