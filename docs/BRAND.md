# The Christmas cup, as a design system (current)

Source: `public/cup/gossips-cup.glb`, supplied by the client on 2026-12-25.

| From the cup | On the site |
|---|---|
| Olive knit in shade `#4B4029` / light `#6C6048` | brand pages, buttons, dashboard rail |
| Cream thread `#F0D8AE` | text and stitches on olive |
| Deer orange `#DE8A5A`, in shade `#9A4B22` | accents, new orders / late orders and errors |
| Paper rim `#F8F1E5` | menu, forms, dashboard |
| Chocolate `#2A1A12` | text on paper |
| GO&SIPS lettering on the band | the logo everywhere (`public/brand/gossips.svg`, traced) |
| Deer row | hero band, order progress, app icon |
| Snowflake row | footer, season page |
| Zigzag and chain rows | edges of cards and sections |
| One cross-stitch | one drink on the Sips card |

**Check with the client:** the Arabic name on the sleeve reads as جوسس, without the letters ي and ب of جوسيبس. It is
left as supplied on the cup; the site itself writes جوسيبس.

---

# Earlier reading of their Instagram (before the cup)

Source: the 8 screenshots in `docs/brand-reference/` (01-logo … 08-pumpkin-cups). This is a reading,
not an official guide. Anything we could not see is a `TODO(gossips)` in `docs/OPEN_ITEMS.md`.

1. **Name and mark.** "GO&SIPS" set as a heavy, wide grotesk with the ampersand doing the pun
   (go + sips = gossips). The site uses a typeset stand-in (`components/ui/Wordmark.tsx`) until we get the vector.
2. **Line.** "GO FAST. SIP SLOW." Order fast, drink slowly. The product promise and the site's job in one line:
   ordering is quick and quiet, the brand layer is slow and pretty.
3. **Palette.** Soft and powdery: blush pink, cream, warm paper, sage, sand, taupe, with a dark warm brown for text.
   No pure black, no pure white. Raspberry appears only in handwritten Arabic accents (07).
4. **Type.** One loud display face for the wordmark and big headlines, an elegant italic serif for labels
   ("Pumpkin Pie Latte"), and small, wide-tracked uppercase micro-copy in the four corners of posters.
5. **Four-corner micro-copy.** Posters frame the photo with tiny text in each corner
   ("EST. OBOUR", "SKIP THE LINE" …). The hero and season pages reuse this frame (`FourCorners`).
6. **The cup is the hero.** Clear plastic cups with layered milk and coffee, ice, a dome lid, often a charm on
   the lid (pumpkin at Halloween). The 3D hero is that cup; seasons swap the liquid, sleeve and lid charm.
7. **Seasons drive the feed.** Halloween/pumpkin, Christmas (Santa post), and Ramadan next. Each season has its
   own drinks, a charm, its own accent colour and corner copy, so seasons are data in the dashboard, not code.
8. **Mascot.** A small, friendly character used as a sticker-like accent, never as the main image.
   Stand-in drawing in `components/ui/Mascot.tsx` until the vector arrives.
9. **Voice.** Short, playful, Egyptian colloquial in Arabic, a little cheeky ("me with money" reel), never corporate.
   English is the secondary language and stays short.
10. **Place.** A bright, small store in a mall in Obour City, with a menu board behind the counter. Takeaway and
    "skip the line" pickup fit how people use it; dine-in tables are few.
