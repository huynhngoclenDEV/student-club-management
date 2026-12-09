# Club Card Soft Reveal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace homepage club “Xem đầy đủ” expand buttons with an editorial soft-reveal: click the card to expand the full description in place.

**Architecture:** Extract a reusable `ClubCard` presentational component driven by `expanded` + `onToggle` from `Home`. Collapsed preview strips HTML to plain text with line-clamp + fade; expanded shows rich HTML with a CSS grid `0fr`/`1fr` height reveal. Facebook links stop propagation so they do not toggle.

**Tech Stack:** React 19, TypeScript, Tailwind CSS 4, existing `cn` / `assetUrl` helpers, `@tailwindcss/typography` (`prose`).

## Global Constraints

- No new routes or modals
- No API / schema changes
- No “Xem thêm”, “Xem đầy đủ”, or “Thu gọn” pill buttons
- Click/tap only (no hover-only expand)
- At most one card expanded (`expandedClubId`)
- Accents: blue for student, orange for faculty
- Do not redesign banner, events, or contact sections
- Frontend has no unit test runner; verify with `npm run build` + manual UI checklist
- Only commit when the user explicitly asks (skip commit steps otherwise)

---

## File map

| File | Responsibility |
|------|----------------|
| `frontend/src/components/clubs/ClubCard.tsx` | Single club card UI + soft reveal + a11y toggle |
| `frontend/src/pages/user/Home.tsx` | Wire `ClubCard` into student + faculty grids; keep data/pagination |

---

### Task 1: Create `ClubCard` with soft reveal

**Files:**
- Create: `frontend/src/components/clubs/ClubCard.tsx`
- Spec: `docs/superpowers/specs/2026-08-08-club-card-soft-reveal-design.md`

**Interfaces:**
- Consumes: `Club` from `frontend/src/lib/types.ts`; `assetUrl`, `cn` from `frontend/src/lib/utils`
- Produces:

```ts
export type ClubCardAccent = 'blue' | 'orange';

export interface ClubCardProps {
  club: Club;
  accent?: ClubCardAccent; // default 'blue'
  expanded: boolean;
  onToggle: () => void;
}
```

- [ ] **Step 1: Create the component file**

Create `frontend/src/components/clubs/ClubCard.tsx` with this full implementation:

```tsx
import { assetUrl, cn } from '../../lib/utils';
import type { Club } from '../../lib/types';

export type ClubCardAccent = 'blue' | 'orange';

export interface ClubCardProps {
  club: Club;
  accent?: ClubCardAccent;
  expanded: boolean;
  onToggle: () => void;
}

const accentStyles = {
  blue: {
    ring: 'ring-blue-50',
    facebook: 'bg-blue-600 hover:bg-blue-700',
    hint: 'text-blue-600/80',
    facultyChip: '', // unused for blue
  },
  orange: {
    ring: 'ring-orange-50',
    facebook: 'bg-orange-600 hover:bg-orange-700',
    hint: 'text-orange-600/80',
    facultyChip: 'text-xs text-orange-600 font-semibold mb-2 bg-orange-50 px-3 py-1 rounded-full',
  },
} as const;

function plainText(html: string) {
  return html.replace(/<[^>]*>/g, '');
}

export default function ClubCard({
  club,
  accent = 'blue',
  expanded,
  onToggle,
}: ClubCardProps) {
  const styles = accentStyles[accent];

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      aria-label={`${club.name}. ${expanded ? 'Thu gọn giới thiệu' : 'Đọc thêm giới thiệu'}`}
      onClick={onToggle}
      onKeyDown={onKeyDown}
      className="group relative w-full max-w-lg bg-white rounded-2xl shadow-md hover:shadow-xl hover:-translate-y-1 transition duration-300 p-8 md:p-10 flex flex-col items-center text-center min-h-[340px] overflow-hidden animate-fade-up cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500"
    >
      <div
        className={cn(
          'relative w-32 h-32 md:w-36 md:h-36 mb-6 ring-4 rounded-full overflow-hidden',
          styles.ring
        )}
      >
        {club.image ? (
          <img
            src={assetUrl(club.image)}
            alt={club.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400 text-2xl font-bold">
            {club.name.charAt(0)}
          </div>
        )}
      </div>

      {accent === 'orange' && club.faculty ? (
        <div className={styles.facultyChip}>{club.faculty}</div>
      ) : null}

      <h3 className="font-semibold text-xl md:text-2xl text-gray-900 line-clamp-2 min-h-[3.5rem] md:min-h-[4rem]">
        {club.name}
      </h3>

      <div className="relative w-full mt-5 text-left">
        <p className="text-[11px] uppercase tracking-[0.18em] text-gray-400 font-medium mb-2">
          Giới thiệu
        </p>

        {/* Soft reveal: collapsed preview always in flow; expanded block animates open */}
        <div className="relative">
          {!expanded && (
            <div className="relative">
              <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 whitespace-pre-wrap">
                {plainText(club.description)}
              </p>
              <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-white via-white/80 to-transparent" />
            </div>
          )}

          <div
            className={cn(
              'grid transition-[grid-template-rows] duration-500 ease-in-out',
              expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
            )}
          >
            <div className="overflow-hidden min-h-0">
              <div
                className="text-gray-700 leading-relaxed text-base prose prose-sm max-w-none pt-0"
                dangerouslySetInnerHTML={{ __html: club.description }}
              />
            </div>
          </div>
        </div>

        <p
          className={cn(
            'mt-3 text-center text-xs font-medium tracking-wide',
            styles.hint
          )}
        >
          {expanded ? 'Chạm để thu gọn' : 'Chạm để đọc thêm'}
        </p>
      </div>

      {club.facebookUrl ? (
        <div className="mt-5">
          <a
            href={club.facebookUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className={cn(
              'inline-flex items-center rounded-full text-white text-sm font-semibold px-4 py-2 transition shadow-md',
              styles.facebook
            )}
          >
            Trang Facebook CLB
          </a>
        </div>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript accepts the new file**

Run from `frontend`:

```bash
npx tsc -b --pretty false 2>&1 | Select-String -Pattern "ClubCard" -SimpleMatch
```

Expected: no output mentioning `ClubCard` (no errors in the new file). If `tsc` fails only on unrelated files, note and continue; fix any errors introduced in `ClubCard.tsx`.

- [ ] **Step 3: Commit (only if user asked to commit)**

```bash
git add frontend/src/components/clubs/ClubCard.tsx
git commit -m "$(cat <<'EOF'
feat: add ClubCard soft-reveal component

EOF
)"
```

---

### Task 2: Wire `ClubCard` into `Home.tsx`

**Files:**
- Modify: `frontend/src/pages/user/Home.tsx`
- Uses: `ClubCard` from Task 1

**Interfaces:**
- Consumes: `ClubCard` default export; `expandedClubId` / `setExpandedClubId` already in `Home`
- Produces: Student + faculty grids render `ClubCard` with matching accents; no duplicate expand UI

- [ ] **Step 1: Update imports in `Home.tsx`**

At the top of `frontend/src/pages/user/Home.tsx`:

- Keep: `MainLayout`, `Link`, `useAuth`, `useClubs`, `useEvents`, lucide icons, `useRef`/`useState`, `assetUrl` (still needed for events), `Section`, `Skeleton`
- Remove: `cn` if it becomes unused after deleting inline card markup
- Add:

```tsx
import ClubCard from '../../components/clubs/ClubCard';
```

- [ ] **Step 2: Replace student club card map body**

Inside the student clubs `map`, replace the entire card `<div>...</div>` with:

```tsx
<ClubCard
  key={club.id}
  club={club}
  accent="blue"
  expanded={expandedClubId === club.id}
  onToggle={() =>
    setExpandedClubId(expandedClubId === club.id ? null : club.id)
  }
/>
```

Ensure the gray bordered preview box and the “Xem đầy đủ / Thu gọn” button markup are fully deleted from the student section.

- [ ] **Step 3: Replace faculty club card map body**

Same pattern with `accent="orange"`:

```tsx
<ClubCard
  key={club.id}
  club={club}
  accent="orange"
  expanded={expandedClubId === club.id}
  onToggle={() =>
    setExpandedClubId(expandedClubId === club.id ? null : club.id)
  }
/>
```

Delete the duplicated faculty expand UI (bordered box + orange pill button). Keep faculty section title, pagination, and skeleton loaders unchanged.

- [ ] **Step 4: Build check**

Run from `frontend`:

```bash
npm run build
```

Expected: build succeeds (`tsc -b && vite build` exits 0).

- [ ] **Step 5: Manual UI checklist**

With `npm run dev`, on the homepage:

1. Collapsed card shows 2–3 lines + fade, **no** “Xem đầy đủ” button
2. Hint text “Chạm để đọc thêm” is visible
3. Click card → full description expands smoothly; hint becomes “Chạm để thu gọn”
4. Click again → collapses
5. Open card A, then card B → A closes, B opens
6. Facebook link opens in new tab and does **not** toggle expand
7. Faculty cards use orange accents; student cards use blue
8. Keyboard: Tab to card, Enter/Space toggles

- [ ] **Step 6: Commit (only if user asked to commit)**

```bash
git add frontend/src/pages/user/Home.tsx frontend/src/components/clubs/ClubCard.tsx
git commit -m "$(cat <<'EOF'
feat: soft-reveal club descriptions on homepage cards

EOF
)"
```

---

## Spec coverage (self-review)

| Spec requirement | Task |
|------------------|------|
| Remove see-more pill | Task 1 + 2 |
| Editorial label + no gray box | Task 1 |
| Soft reveal / fade / smooth height | Task 1 |
| Click card toggle | Task 1 |
| Facebook stopPropagation | Task 1 |
| Single open | Task 2 (`expandedClubId`) |
| aria-expanded + keyboard | Task 1 |
| Blue / orange accents | Task 1 props + Task 2 wiring |
| No new routes/API | N/A (not introduced) |
| Extract ClubCard | Task 1 |

No placeholders left; prop names consistent (`accent`, `expanded`, `onToggle`).
