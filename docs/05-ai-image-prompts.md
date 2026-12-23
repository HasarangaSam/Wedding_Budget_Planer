# 05 · AI Image Prompts

> Step 4. Ready-to-paste prompts for ChatGPT (image generation), Midjourney, Ideogram, Gemini or Adobe Firefly, for every picture MangalaMate needs.
> Picture slots are defined in [03-design.md §5](03-design.md#5-picture-slots-filled-in-step-4). File names match the [UI build guide §6](04-tech/05-ui-build-guide.md#6-images-from-step-4).

---

## 1. What we need

| ID | Image | Where it goes | Shape | Export | Priority |
|---|---|---|---|---|---|
| **C0** | Mate character sheet | Reference only (keeps Mate looking the same everywhere) | 3:2 | — | Do first |
| **H1** | Kandyan couple on the Poruwa with Mate | Landing hero, inside the gold arch | 4:5 | `hero-poruwa.webp` 1600×2000 + 800×1000 | Must |
| **M1** | Mate waving, in Perahera dress | Landing final call to action (on the red band) | 4:5, transparent | `mate-wave.webp` 1200×1500 | Must |
| **M2** | Mate holding a gold till box | Onboarding ("What's your total wedding budget?") | 4:5, transparent | `mate-till.webp` 1200×1500 | Must |
| **M3** | Mate ringing a small brass bell | Reminder email header (88 px box) | 1:1 | `mate-bell.png` 176×176 (2× for sharp phones) | Must |
| **E1** | Mate with a scroll of receipts | Receipts page empty state | 1:1, transparent | `mate-receipts.webp` 800×800 | Nice |
| **E2** | Mate celebrating in gold petals | "All paid" / milestone celebrations | 1:1, transparent | `mate-celebrate.webp` 800×800 | Nice |
| **E3** | Mate peeking out behind a lotus | 404 and error pages | 1:1, transparent | `mate-oops.webp` 800×800 | Nice |
| **E4** | Mate with an oil lamp and empty pot | Empty budget / no vendors yet | 1:1, transparent | `mate-start.webp` 800×800 | Nice |
| **S1** | Social share image | Link previews (WhatsApp, Facebook) | 1200×630 | `og-image.jpg` | Must before launch |

**Not AI images:** the logo wordmark, Liyawela band, lotus divider and icons stay as hand-made SVG (already in the design). AI tools can't draw clean, repeatable vector patterns or readable text.

---

## 2. Before you start: the style block

Paste this **style block** at the end of every prompt, so all images look like one family:

```text
STYLE: warm, joyful storybook illustration with a soft gouache texture, clean confident outlines,
gentle rounded shapes, subtle paper grain. Colour palette: ivory (#FBF6EC), sandalwood beige
(#F5E9D3), antique gold (#C9962B), deep Kandyan red (#8C1C13), betel-leaf green (#2F6B3F),
dark brown ink (#2B1A12). Soft, warm morning light. Elegant, festive Sri Lankan Kandyan wedding
mood: playful but graceful, never cartoonishly silly. No text, no letters, no watermark, no logo.
```

**Things to avoid** (paste as a negative prompt, or Midjourney `--no …`):

```text
text, letters, words, watermark, signature, logo, photo-realism, 3D render, plastic look,
neon colours, harsh shadows, extra limbs, extra fingers, distorted hands, distorted faces,
Indian North-Indian bridal lehenga, Kerala temple elephant headdress (nettipattam),
cluttered background
```

### Cultural details to get right

AI tools often mix Sri Lankan weddings up with Indian ones. Keep these words in the prompts:

| Item | Describe it as |
|---|---|
| **Kandyan bride** | White-and-gold **Kandyan osariya** saree (draped with a frilled pleat at the waist and a short puffed-sleeve blouse), layered gold **Kandyan jewellery**: forehead ornament (nalal patiya), several stacked necklaces (padakkam, a long chain), gold bangles, a low hair bun with gold hair ornaments, jasmine |
| **Kandyan groom** | Traditional **Kandyan "Mul Anduma"** costume: a richly embroidered dark velvet jacket with gold work, layered white cloth wrapped at the waist, a decorative belt, and the **four-cornered embroidered Kandyan hat (toppiya)** |
| **Poruwa** | A raised, carved wooden wedding platform, white and gold, with four slim decorated pillars and a small canopy, decorated with white jasmine, lotus flowers, betel leaves and young coconut-flower (pol mal) sprays |
| **Around it** | A **Punkalasa** (brass pot of plenty with coconut flowers), a tall brass oil lamp (**pahana**) with small flames, betel leaves, rice |
| **Mate the elephant** | A small, round, friendly baby elephant wearing a **Kandy Perahera** style ceremonial covering: a full-body red cloth with gold embroidery and borders, and a matching face cloth with a gold edge |

**Be respectful:** don't put Buddha images, the Temple of the Tooth, the Tooth Relic casket or monks into this commercial art. Don't add any real person's face or name.

---

## 3. How to get consistent results

1. **Make the character sheet (C0) first.** Generate until you love Mate, then save it.
2. **ChatGPT:** keep one chat for all Mate images. Upload the chosen character sheet with every new prompt and say *"Use this exact character design"*.
3. **Midjourney:** upload the character sheet and use it as a character / omni reference image (the reference feature in the current version), plus the style block. Add `--ar 4:5` or `--ar 1:1`.
4. **Ideogram / Firefly / Gemini:** use their "reference image" or "style reference" upload with the character sheet.
5. **Transparent backgrounds:** ChatGPT can make a transparent PNG if you ask for it. Otherwise generate on a plain ivory background and remove it with a background-removal tool (Photoshop, Canva, remove.bg or similar).
6. Generate 4–8 versions of each and pick the best. Write down the prompt and any seed number in the log at the end of this doc.

---

## 4. Prompts

### C0 · Mate character sheet (do first)

```text
Character design sheet of "Mate", the mascot of a Sri Lankan wedding budget app. Mate is a small,
round, friendly baby elephant with big kind eyes, a short curled trunk, soft grey skin with a
light warm tint, rosy cheeks and small rounded ears. Mate wears a Kandy Perahera style ceremonial
covering: a full-body deep red cloth with antique-gold embroidery and borders, and a matching
red face cloth with a gold edge between the eyes. Show Mate three times on one sheet: front view,
three-quarter view and side view, standing, smiling, same proportions in each. Plain ivory
background, even lighting, no props.
[STYLE BLOCK]
```
Midjourney: add `--ar 3:2`.

### H1 · Landing hero: Kandyan couple on the Poruwa with Mate

```text
A joyful Sri Lankan Kandyan wedding couple standing together on a decorated white-and-gold
Poruwa (a raised carved wooden wedding platform with four slim pillars and a small canopy covered
in white jasmine, lotus flowers, betel leaves and coconut-flower sprays). The bride wears a
white-and-gold Kandyan osariya saree with a frilled pleat at the waist and layered gold Kandyan
jewellery, a forehead ornament and a low bun with jasmine. The groom wears the traditional Kandyan
Mul Anduma costume: an embroidered dark velvet jacket with gold work, layered white waist cloth,
and the four-cornered embroidered Kandyan hat. They smile at each other, holding hands, warm and
graceful. At the foot of the Poruwa, Mate the small friendly baby elephant in a red-and-gold
Perahera covering looks up happily. A brass Punkalasa pot of plenty and a tall brass oil lamp
with small flames stand at the side. Soft ivory and sandalwood background with faint gold
sparkles. Vertical composition, the couple in the upper-middle, Mate in the lower third, generous
empty space around the edges so it fits inside a tall rounded arch frame.
[STYLE BLOCK]
```
Midjourney: add `--ar 4:5`. Use the C0 sheet as the reference for Mate.
**Check:** both faces look natural and kind; hands have 5 fingers; the groom's hat has four corners; no Indian-style red bridal lehenga.

### M1 · Mate waving, in Perahera dress

```text
Mate, the small round friendly baby elephant from the reference sheet, standing and waving
cheerfully with the trunk raised high in a happy greeting, one front foot slightly lifted. Mate
wears the full red-and-gold Kandy Perahera ceremonial covering with gold borders and a gold-edged
face cloth, plus a tiny garland of white jasmine around the neck. Full body, centred, facing the
viewer, big smile. Transparent background (or plain ivory if transparency isn't available).
[STYLE BLOCK]
```
Midjourney: `--ar 4:5`. **Placed on the Kandyan red band**, so check that Mate's red cloth still stands out. If not, ask for "a slightly brighter red cloth with more gold".

### M2 · Mate holding a gold till box

```text
Mate, the small round friendly baby elephant from the reference sheet, sitting and proudly
holding a small ornate antique-gold money box (a traditional till box with a coin slot and lotus
engraving) with its trunk and front feet. A few gold coins and a jasmine flower rest beside it.
Mate looks confident and encouraging, as if saying "let's plan this together". Mate wears the
red-and-gold Perahera covering. Full body, centred. Transparent background (or plain ivory).
[STYLE BLOCK]
```
Midjourney: `--ar 4:5`.

### M3 · Mate ringing a small brass bell (email)

```text
Mate, the small round friendly baby elephant from the reference sheet, gently ringing a small
polished brass hand bell held in its curled trunk, with two or three tiny gold sparkle lines
showing the sound. Cheerful, friendly reminder feeling. Mate wears the red-and-gold Perahera
covering. Head and shoulders, centred, filling most of a square frame, bold simple shapes that
still read clearly when shown very small (about 88 pixels). Plain ivory (#FBF6EC) background.
[STYLE BLOCK]
```
Midjourney: `--ar 1:1`. Use an **ivory background, not transparent**: some email apps show transparent images on dark backgrounds.

### E1 · Receipts empty state

```text
Mate, the small round friendly baby elephant from the reference sheet, happily holding a neat
rolled paper scroll and a small stack of paper receipts tied with a red ribbon, with a tiny
phone showing a green tick beside it. Organised and reassuring feeling: "keep your proof here".
Mate wears the red-and-gold Perahera covering. Full body, centred. Transparent background.
[STYLE BLOCK]
```

### E2 · Celebration (all paid / milestones)

```text
Mate, the small round friendly baby elephant from the reference sheet, jumping for joy with the
trunk raised, surrounded by softly falling gold petals and white jasmine flowers, tiny gold
sparkles. Pure celebration. Mate wears the red-and-gold Perahera covering. Full body, centred.
Transparent background.
[STYLE BLOCK]
```

### E3 · Oops (404 / error)

```text
Mate, the small round friendly baby elephant from the reference sheet, peeking out shyly from
behind a large pink-and-white lotus flower and leaf, one ear showing, with a gentle, slightly
puzzled but sweet expression. Mate wears the red-and-gold Perahera covering. Centred.
Transparent background.
[STYLE BLOCK]
```

### E4 · Getting started (empty budget / no vendors)

```text
Mate, the small round friendly baby elephant from the reference sheet, carefully lighting a small
brass oil lamp (pahana) with a tiny flame, next to an empty brass Punkalasa pot waiting to be
filled. Hopeful "new beginning" feeling. Mate wears the red-and-gold Perahera covering. Full body.
Transparent background.
[STYLE BLOCK]
```

### S1 · Social share image (1200×630)

Generate the art, then **add the words in Canva or Figma** (AI text comes out garbled).

```text
Wide banner illustration for a Sri Lankan wedding budget app. On the right third: Mate, the small
round friendly baby elephant from the reference sheet in the red-and-gold Perahera covering,
standing beside a decorated white-and-gold Poruwa corner with jasmine and a brass oil lamp. The
left two-thirds is calm, empty ivory space with a faint gold Liyawela-style vine border along the
top and bottom edges, ready for a title to be added later.
[STYLE BLOCK]
```
Midjourney: `--ar 40:21`. Then add, in Canva/Figma with the real fonts: **"MangalaMate"** (Cormorant Garamond 700, Kandyan red) and **"Your wedding budget's best mate."** (Plus Jakarta Sans).

---

## 5. Quick fixes when a result is wrong

| Problem | Add to the prompt |
|---|---|
| Looks Indian, not Sri Lankan | "Sri Lankan **Kandyan** wedding, white-and-gold osariya, not a red lehenga, not North Indian" |
| Elephant wears a Kerala-style gold headplate | "soft embroidered **cloth** face covering like a Kandy Esala Perahera elephant, no metal headplate" |
| Mate looks different each time | Upload the C0 sheet again; repeat "same character, same proportions, same red-and-gold covering" |
| Too busy for the arch frame | "simple composition, lots of plain ivory space around the edges" |
| Colours too bright or neon | "muted, warm, earthy palette exactly as listed" |
| Random text appears | "no text, no letters, no writing anywhere" |
| Hands or faces look odd | Regenerate, or use the tool's edit/inpaint brush on just that area |

---

## 6. After generating: checklist

- [ ] Mate looks the same in every image (compare with C0 side by side)
- [ ] Bride, groom and Poruwa details match the cultural table in §2
- [ ] No text, watermarks or odd hands/faces
- [ ] Transparent images have clean edges (check on the red band and on ivory)
- [ ] Resized to the export sizes in §1 and saved as **WebP** (quality ~80); M3 as **PNG**, S1 as **JPG**
- [ ] Each file under 250 KB (hero under 350 KB)
- [ ] Saved in `public/images/` with the file names from §1
- [ ] Alt text written (see below)
- [ ] Checked the AI tool's terms allow commercial use of the images; prompts don't name living artists
- [ ] Dropped into the design canvas slots to check they fit

**Alt text:**

| File | Alt text |
|---|---|
| `hero-poruwa.webp` | "A Kandyan bride and groom on a decorated Poruwa, with Mate the little elephant" |
| `mate-wave.webp` | "Mate the elephant waving hello" |
| `mate-till.webp` | "Mate the elephant holding a gold money box" |
| `mate-bell.png` | "Mate the elephant ringing a reminder bell" |
| Empty-state images | `""` (decorative, because the text next to them says the same thing) |

---

## 7. Prompt log

All ten images were generated on **23 Dec 2026** with the prompts above (ChatGPT image generation), in the order C0 → S1. Originals are in [design/images/originals/](../design/images/originals/); the exported files are in [design/images/](../design/images/). **Copy `design/images/*` into the app's `public/images/`** (and `og-image.jpg` into `public/`) when the build starts.

| ID | Exported file | Size | Notes from review |
|---|---|---|---|
| C0 | `mate-character-sheet.webp` | 1248×832 | Reference only. Mate's design is settled: grey baby elephant, red-and-gold face cloth and side cloth, tufted tail. |
| H1 | `hero-poruwa.webp` | 895×1120 | Good. The groom's hat reads as a round cap rather than the four-cornered toppiya; regenerate with "four-cornered Kandyan hat" if the couple notice. The Punkalasa holds paddy instead of coconut flowers, which is fine. Smaller than 1600×2000 but sharp enough for the ~500 px hero; ask for a larger version before launch if possible. |
| M1 | `mate-wave.webp` | 895×1120, transparent | Placed on an ivory arch so the red cloth stands out against the red band. |
| M2 | `mate-till.webp` | 895×1120, transparent | Good. |
| M3 | `mate-bell.png` | 176×176, ivory | Reads well at 88 px. |
| E1 | `mate-receipts.webp` | 800×800, transparent | Good. |
| E2 | `mate-celebrate.webp` | 800×800, transparent | Good. |
| E3 | `mate-oops.webp` | 800×800, transparent | Mate stands beside the lotus rather than peeking; still works for 404. |
| E4 | `mate-start.webp` | 800×800, transparent | Good. |
| S1 | `og-image.jpg` | 1200×630 | Add the title text in Canva/Figma on the empty left side before launch. |
