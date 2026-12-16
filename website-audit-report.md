# Website audit and Partnerships implementation

## Implementation summary

- Added the `/partnerships/` static route with a responsive hero, four partner benefits, white-label/referral/strategic partnership models, a four-step process, accessible application form, and contact CTA.
- Added Partnerships to desktop and mobile navigation and company-page footer navigation across the existing HTML pages; added the route to the sitemap and a slash-normalizing redirect.
- Added custom partnership collaboration artwork and responsive card/form styling that uses the existing brand palette and bundled Sora/DM Sans fonts.
- Extended the existing FormSubmit-based contact form script to submit partnership applications with a distinct subject and the applicant's name/model, without changing the existing contact enquiry fields.
- Raised the specified small shared type sizes and corrected the heading font token to use the bundled Sora font.

## Usability fixes

| Issue | Status | Implementation |
| --- | --- | --- |
| Footer brand label at 8px | Fixed | Footer section labels now use 12px desktop / 11px mobile. |
| Footer copyright text at 8px | Fixed | Footer bottom text now uses 12px desktop / 11px mobile. |
| Footer email link at 8px | Fixed | Footer links inherit 14px desktop / 13px mobile sizing. |
| Inconsistent typography | Fixed | Heading token uses bundled Sora; body token uses bundled DM Sans. |
| Header CTA at 10px | Fixed | Small header CTA uses 12px. |
| Services eyebrow at 10px | Fixed | Shared and services eyebrow labels use 12px. |
| Footer description at 11px | Fixed | Footer description uses 14px desktop / 13px mobile. |
| Footer navigation link at 11px | Fixed | Footer links use 14px desktop / 13px mobile. |
| Footer CTA at 10px | Fixed | Footer CTA uses a 30px desktop title treatment. |

## Verification

- `node --check assets/contact-form.js` passed.
- Opened `/partnerships/` locally and confirmed the page, artwork, navigation, application fields, and status region render.
- Exercised valid form submission with the FormSubmit request intercepted and stubbed as successful; the accessible success message appeared. No real email was sent.
- Checked viewport widths 320, 375, 425, 768, 1024, 1440, and 1920px; the Partnerships page had no horizontal overflow.
- Opened the mobile navigation at 375px; the Partnerships link appeared once and resolved to the route.
- Browser page-error check on the Partnerships route returned no errors.
- Verified relative Partnerships links resolve correctly from the root, a one-level page, a nested work-detail page, and the Partnerships page itself.

## Remaining issue

The site is static and has no first-party backend. The application uses the existing external FormSubmit AJAX endpoint and email address. Its browser success path was verified with a stubbed response; actual delivery still depends on the external FormSubmit configuration/activation and was not triggered during this check.

## Homepage usability audit fixes

Scoped to the homepage with `body.home-page`, the fixes use shared type and radius tokens while preserving semantic headings, readable control labels, visible focus styles, and the existing active-state distinction.

1. **Many button styles — Major.** Root cause: the header's `.btn-small` repeated the outlined button appearance as a separate variant, and control/button sizes were scattered across breakpoint rules. The small button is now treated as a size modifier of the outlined style; homepage `.btn` variants and scene controls share `--type-xs` and `--radius-control`. Example: `.home-page .btn-small,.home-page .btn-outline { background: var(--brand-primary-soft); border-color: rgba(23,105,117,.35); }`.
2. **Hero eyebrow at 9px — Major.** Root cause: `.hero-copy .eyebrow` and responsive overrides set it below the shared label size. It now uses the 12px type token: `.home-page .hero-copy .eyebrow { font-size: var(--type-xs)!important; }`.
3. **Drag hint at 7px — Major.** Root cause: `.art-controls > span` was styled as tiny decorative metadata. It is an instruction and is now 12px: `.home-page .art-controls > span { font-size: var(--type-xs)!important; }`.
4. **“Technology That Supports Your Work” at 8px — Major.** Root cause: `.hero-bottom > a` was treated as a micro-label. It is now a readable 12px link with unconstrained wrapping on narrow screens.
5. **28 font sizes — Minor.** Root cause: per-component and breakpoint-specific numeric sizes created a fragmented scale. Homepage tokens now define 12/14/16/20/24/32px plus display sizes for h1/h2; homepage headings, paragraphs, labels, and controls map to those roles. Browser inspection found 9 text sizes at 1440px and 7 at 375px.
6. **13 corner radii — Minor.** Root cause: individual card and control rules used unrelated radii. Homepage controls, surfaces, pills, and round controls now map to shared 8px, 12px, 999px, and 50% tokens; the remaining 20%/decorative ring radii retain their illustration shapes. Browser inspection found 6 radii at both tested widths.
7. **“Explore Technology Services” at 11px — Minor.** Root cause: hero button sizing was reduced independently in responsive rules. Hero buttons now share the 12px button label token.
8. **“The right work, in the right order” at 10px — Minor.** Root cause: `.hero-bottom > p` used compact footer-like text sizing. It now uses the 12px label token.
9. **Audit mini-label at 10px — Minor.** Root cause: `.mini-label` was defined for tiny metadata and reused for meaningful review context. Homepage mini-labels now use 12px.
10. **Footer “Explore Our Solutions” at 10px — Minor.** Root cause: `.footer-next > .text-link` had an `!important` 10px override. It now shares the 12px link token, including at mobile breakpoints.

The seven small-copy targets were rechecked in the browser at 1440px and 375px; each computes to at least 12px. Both widths had no horizontal overflow. The homepage’s computed text-size and radius counts were also checked after the token changes.
