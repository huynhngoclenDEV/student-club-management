# Club Card Soft Reveal — Design Spec

**Date:** 2026-08-08  
**Scope:** Homepage club information cards (student + faculty sections)  
**Status:** Approved for implementation planning

## Problem

Club descriptions on the homepage use a gray bordered preview box with a prominent “Xem đầy đủ / Thu gọn” pill button. The pattern feels utilitarian rather than editorial, and crowds the card.

## Goal

Replace the expand button pattern with an **editorial + soft reveal** interaction: click/tap the card to expand the full description in place, elegantly, without a “see more” CTA.

## Non-goals

- No dedicated club detail page / new routes
- No modal or flip-card
- No API or data model changes
- No redesign of banner, events, or contact sections

## Interaction

| State | Behavior |
|-------|----------|
| Collapsed | Logo, name, 2–3 line plain-text preview, soft bottom fade, optional Facebook link. Tiny text hint: “Chạm để đọc thêm”. |
| Expanded | Same structure; full HTML description with smooth height transition (~400–500ms). Hint: “Chạm để thu gọn”. |
| Toggle | Click/tap anywhere on the card **except** the Facebook link (`stopPropagation`). |
| Single open | At most one card expanded at a time (`expandedClubId`); opening another collapses the previous. |
| Accessibility | Card (or description region) exposes `aria-expanded`; keyboard activation via Enter/Space if using a button semantics or `role="button"` + tabIndex. |

No “Xem thêm”, “Xem đầy đủ”, or “Thu gọn” pill buttons.

## Visual direction

- **Editorial:** Remove the gray bordered description box. Small uppercase tracking label for “Giới thiệu” (muted). Comfortable leading; prose styling when expanded.
- **Soft reveal:** Collapsed state uses line-clamp + white→transparent gradient fade. Expand animates height; no hard cut.
- **Accent:** Keep existing blue (student clubs) / orange (faculty clubs) for Facebook link and subtle hint color only. No new glow, purple themes, or extra pill clusters.
- Preserve existing card chrome (white surface, rounded corners, hover lift) so the change stays within the current homepage language.

## Technical approach

1. Refactor duplicated student/faculty card markup into a reusable `ClubCard` component (props: club, accent variant, expanded, onToggle).
2. Update `Home.tsx` to use `ClubCard` in both grids; keep pagination and data fetching as-is.
3. Expand animation: CSS transition on max-height or CSS grid `0fr`/`1fr` reveal; prefer smooth collapse without layout thrash where practical.
4. Collapsed text: strip HTML tags for preview; expanded: `dangerouslySetInnerHTML` with existing `prose` classes.
5. Facebook `<a>` stops propagation so opening the link does not toggle expand.

## Files likely touched

- `frontend/src/pages/user/Home.tsx`
- `frontend/src/components/.../ClubCard.tsx` (new; exact path under `components` as fits the repo)

## Success criteria

- No visible “see more / collapse” button on club cards
- Click card expands/collapses description smoothly
- Facebook link still works without toggling
- Only one card expanded at a time
- Student and faculty sections share the same interaction/visual pattern (accent color differs)
- Mobile and desktop: tap/click works; no hover-only expand

## Out of scope polish (optional later)

- Dedicated club detail page
- Shared component library extraction beyond `ClubCard`
- Changing global fonts
