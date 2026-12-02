# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v58.0.0/ before writing any code.

# How this app is organized

Sightline is an Expo / React Native app backed by Firebase. These are the conventions the codebase follows; keep new
code consistent with them.

## Where code goes (`src/`)

| Folder | What belongs there | What doesn't |
|---|---|---|
| `app/` | Screens (Expo Router routes). A screen file holds only the screen. | Helper components, data fetching |
| `components/ui/` | The design system: generic UI matching the Figma library. Its Storybook stories are in `components/ui/stories/` | Anything that knows about floods, reports or users |
| `components/<feature>/` | Components for one part of the app (`feed/`, `report/`, `profile/`, `auth/`) | Generic UI that other features could reuse (move it to `ui/`) |
| `hooks/` | React hooks, one per file (`use-feed.ts`) | Hooks defined inside components or `lib/` |
| `api/` | Everything with side effects: Firebase reads and writes, network, device services (location, geocoding, place search) | Pure logic |
| `context/` | React context providers | Hooks (the matching hook goes in `hooks/`) |
| `lib/` | Plain TypeScript: types, enums, conversions, math. No Firebase, Expo or React imports (type-only imports are fine) | Anything that calls a service or renders |
| `constants/` | Theme tokens and app-wide constants | |

The split matters because `lib/` stays easy to test and reuse: `api/feed.ts` fetches and pages, and `lib/feed.ts`
turns documents into posts. When a file mixes the two, split it the same way (`lib/x.ts` + `api/x.ts`).

## Design system

- **Use `components/ui/` instead of styling primitives by hand**: `Button`, `TextField`, `SearchBar`, `FilterChip`,
  `Card`, `Toggle`, `Dialog`, `BottomSheet` and `EditButton`. If a screen needs a variant, extend the component; don't copy its
  styles.
- **Style with tokens from `constants/theme.ts`:**
  - `Palette`: colors, named after the Figma variables (`brand/primary/default` → `Palette.brand.primary.default`)
  - `Type`: text styles
  - `Spacing`: padding, margin and gap. Lint warns on raw numbers; `0` is fine.
  - `BorderWidth`: `hairline`, `default`, `thick`

  The per-feature color sets (`ReportColors`, `FeedColors`, ...) predate `Palette`. Prefer `Palette` in new code.
- **Don't invent tokens.** If no spacing step or color fits, check the Figma file or ask design before adding one.
- **Prefer composition over long prop lists.** Components take children and small parts rather than a prop for every
  label and color:
  ```tsx
  <Dialog open={open} onOpenChange={setOpen}>
    <DialogClose />
    <DialogTitle icon={...}>Delete this report?</DialogTitle>
    <DialogDescription>...</DialogDescription>
    <DialogActions>
      <DialogCancel><Button label="Cancel" variant="tertiary" /></DialogCancel>
      <Button label="Delete report" variant="destructive" onPress={handleDelete} />
    </DialogActions>
  </Dialog>
  ```
  `BottomSheet` works the same way: content as children, and `<BottomSheetHeader>` for a title area that also drags
  the sheet. `Card` is only the bordered container; each use lays out its own content.
- **Storybook:** every `ui/` component has a story in `ui/stories/` (`ui/button.tsx` → `ui/stories/button.stories.tsx`). Dev builds include Storybook: open the dev
  menu (the floating gear, or Cmd+D) and pick "Toggle Storybook" to switch between it and the app. Switching back
  restarts the app's screens, so you land on the first screen again. `npm run storybook` (from the repo root or
  `mobile/`) does the same as `npm run dev` but opens into Storybook. Tap the menu at the bottom to pick a story.
  Release builds leave Storybook out. Add or update a story when you add or change a `ui/` component.
- **Accessibility primitives come from `@rn-primitives`** (`Dialog` uses `alert-dialog`, `TextField` uses `label`).
  Use them when adding interactive components so roles, screen-reader escape and the Android back button work.
- **Figma vs. code:** the library is the
  [Sightline Design System](https://www.figma.com/design/sn81GwWNaRzA12rlazcVZH/Sightline-Design-System?node-id=2185-2735).
  The bottom sheet ("pop up") and the confirmation modal aren't library components; designers draw them per screen.
  Only build a `ui/` component once the app actually uses it, and delete components nothing imports.

## Files and components

- **One component per file isn't the rule.** Closely related pieces share a file: a set of tags (`feed-tags.tsx`), a
  field and its presets (`form-field.tsx`), a row and its edit mode (`profile-field.tsx`). Unrelated pieces get their
  own file. Tiny helpers used by one component stay next to it.
- **Name files in kebab-case** after their main export (`bottom-sheet.tsx` → `BottomSheet`). Use names other teams
  would recognize: `BottomSheet` rather than `Sheet` or `HalfSheet`.
- **Use a well-known library over hand-written algorithms** (geohashing uses `ngeohash`). Check that new packages are
  pure JavaScript; native ones mean everyone has to rebuild the dev client (`npm run ios:setup -- --rebuild`).

## Data conventions

- **Check data at the edges with Zod.** Anything the type system can't vouch for goes through a schema: Firestore
  documents, API responses, `JSON.parse` results, form input, and the payload before a write. Schemas live in `lib/`
  next to the code that uses them, and types come from them (`type ReportDoc = z.infer<typeof ReportDocSchema>`)
  rather than being written twice. Reads use `safeParse` and skip what doesn't match; writes use `parse`. Don't cast
  with `as`.
- **Store stable keys, display labels in code.** `ConcernType` values are snake_case keys (`standing_water`); their
  text lives in one map, `CONCERN_LABELS`, so wording can change without migrating data. Free text the user typed
  (custom "Other" evidence) is stored as typed.
- **Reports carry what the community feed needs**, because other users can't read `/users`:
  - `username`: copied from the profile
  - `geohash4`: for the 50-mile radius query
  - `placeName`: reverse-geocoded once on submit, since the device geocoder is rate-limited
- **Keep `firebase/firestore.rules` in step with the submit payload.** A field the rules don't allow fails the write,
  and the rules validate each field's type.
- **Feed queries page by `createdAt`.** That's why the radius search uses geohash cells with `in` (at most 30 values
  per query) instead of a geohash range query.

## Comments

Write as few comments as possible. Clear names and small functions should carry the meaning; add a comment only for
what the code can't say:
- where the code differs from Figma
- external constraints (Firestore limits, rate limits, platform quirks)
- non-obvious workarounds

Keep each one short: one line where possible, plain words, no filler. Don't restate the code or the function name,
don't document obvious props, and don't write comments that only name the matching Figma component.

## Before you open a PR

- `npm run typecheck` and `npm run lint` in `mobile/` pass, with no new spacing warnings.
- Check the change in the app: `npm run dev` from the repo root, then `npm run seed:reports` for feed data (see the
  README). Use the iOS 26.1 simulator; iOS 26.5+ can't reach the Firestore emulator.
- Known simulator quirks, not app bugs:
  - The first Firestore request after about a minute idle can stall around 90 seconds.
  - The dev client's floating gear button can cover a dialog's close button.
- Changes after review go in PR comments; keep the description for the overall summary.
