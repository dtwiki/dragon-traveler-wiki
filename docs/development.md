# Development

See the [README](../README.md) for quick start and documentation links. General contribution policy lives in the [organization guide](https://github.com/dtwiki/.github/blob/main/CONTRIBUTING.md).

## Setup and checks

Run the commands below from the repository root. Use Node.js 22.18 or newer (CI uses Node.js 24) and install the locked dependencies with `npm ci`.

```sh
npm run check
```

This is the check run by CI. It runs `format:check`, `lint`, `test`, and `typecheck` in sequence; each is also available as its own script. Use `npm run format` to apply formatting. Formatting conventions are defined in `.editorconfig` and `.prettierrc.json`.

Use `npm run dev` for development (`http://localhost:5173`) and `npm run preview` to inspect a production build. `npm run build:analyze` writes a bundle report. When changing dependencies, update and commit `package-lock.json` alongside `package.json`. Dependabot checks npm dependencies and GitHub Actions weekly, with packages that must upgrade together grouped.

### Local data

The dev server and production build read data from `DATA_DIR` and assets from `ASSETS_DIR`. Copy `.env.example` to `.env.local`; its defaults expect [dragon-traveler-data](https://github.com/dtwiki/dragon-traveler-data) cloned alongside this repository. Repository-relative paths are resolved from the repository root, and shell or CI variables take precedence over env files.

### Community API

Public teams and tier lists are served by the Worker in `community-api/`, which has its own [README](../community-api/README.md) covering setup, configuration, endpoints, deployment, and operations. To work on publishing, accounts, or moderation locally:

```sh
cd community-api
npm ci
npx wrangler d1 migrations apply dragon-traveler-community --local
npm run dev        # http://localhost:8787
npm run seed       # optional: dummy content for manual testing
```

The frontend reads `VITE_API_BASE_URL` and `VITE_TURNSTILE_SITE_KEY` from `.env.local`; `.env.example` has local defaults, including Cloudflare's published Turnstile test key.

## Architecture

```text
src/
├── assets/          # Image helper functions (getPortrait, getGearIcon, etc.)
├── components/
│   ├── common/      # Shared application components (RichText, LastUpdated, entity helpers, etc.)
│   ├── layout/      # Page-level shells (AppLayout, ListPageShell, FilteredListShell, etc.)
│   ├── tools/       # Floating tools (SearchModal, ExportButton, SuggestModal, etc.)
│   └── ui/          # Low-level UI primitives (ClassTag, SafeImage, etc.)
├── constants/       # App-wide constants (colors, styles, ui, glass, route-meta, nav-items, ...)
├── contexts/        # React contexts (SearchDataContext, gradient theme, UI opacity, etc.)
├── features/        # Feature modules — each is self-contained
│   ├── characters/
│   ├── community/   # Community accounts, publishing, and moderation client (has its own README)
│   ├── simulator/   # Battle simulator engine that runs the game's skill data (has its own README)
│   ├── teams/
│   ├── tier-list/
│   └── wiki/        # All wiki database features (artifacts, gear, relics, wyrms, etc.)
├── hooks/           # Shared generic hooks (useDataFetch, useFilters, usePagination, etc.)
├── pages/           # Route-focused components; reusable domain code belongs in features/
├── routes/          # AppRoutes.tsx — all React Router route definitions
├── styles/          # Global CSS
├── types/           # Shared TypeScript types not owned by a feature
└── utils/           # Shared utility functions
community-api/       # Cloudflare Worker + D1 for community content
scripts/             # Build-time scripts (version, env loading, route pages, Pages validation)
tests/               # Frontend tests
public/              # Static assets copied as-is to dist
```

Import and barrel rules are in the [import policy](import-policy.md).

### Feature modules

Each feature under `features/` is self-contained:

```text
features/wiki/relics/
├── components/      # UI components specific to this feature
├── types.ts         # TypeScript types
├── form-fields.ts   # (optional) filter/form field definitions
└── utils.ts         # (optional) feature-specific utility functions
```

Data-fetching hooks for wiki entities live in `features/wiki/hooks/use-wiki-data.ts`. Hooks for other features live alongside their feature (e.g. `features/characters/hooks/use-characters-data.ts`).

### Routes

| Route                                                            | Page                                     |
| ---------------------------------------------------------------- | ---------------------------------------- |
| `/`                                                              | Home                                     |
| `/artifacts` / `/artifacts/:name`                                | Artifact list / detail                   |
| `/banners`                                                       | Summon banner history                    |
| `/bosses`                                                        | Weekly Battle, Guild and event bosses    |
| `/bosses/:slug`                                                  | Boss skills, strategy, levels, rewards   |
| `/characters` / `/characters/:name`                              | Character list / detail                  |
| `/cosmetics`                                                     | Cosmetics, wallpapers and themes gallery |
| `/gear` / `/gear-sets/:setName`                                  | Gear list / gear set detail              |
| `/relics` / `/oracle-scrolls/:scrollName`                        | Relic list / oracle scroll detail        |
| `/howlkins` / `/howlkins/:allianceSlug`                          | Howlkin list / golden alliance detail    |
| `/lore` / `/lore/scripts/:slug`                                  | Lore tabs / story or date script reader  |
| `/music`                                                         | In-game music player tracks              |
| `/main-story` / `/main-story/:slug`                              | Main story chapters / chapter detail     |
| `/noble-phantasms` / `/noble-phantasms/:name`                    | Noble phantasm list / detail             |
| `/wyrms` / `/wyrms/:name`                                        | Wyrm list / detail                       |
| `/wyrm-progression`                                              | Stellar Power and the Dragon Crown       |
| `/wyrmspells` / `/wyrmspells/:name`                              | Wyrmspell list / detail                  |
| `/subclasses`                                                    | Subclass list                            |
| `/talent-trees`                                                  | Class talent trees                       |
| `/status-effects`                                                | Status effects list                      |
| `/resources`                                                     | Resources directory                      |
| `/runestones`                                                    | Runestone tiers and summon odds          |
| `/trials`                                                        | Trials and their Fate modifiers          |
| `/temporal-rift`                                                 | Temporal Rift weather and seasons        |
| `/affection`                                                     | Affection gifts, levels and bonuses      |
| `/oaths`                                                         | Oaths, ratings, levels and advancement   |
| `/toolbox/useful-links`                                          | Community links directory                |
| `/tier-list` / `/tier-list/:tierListId/:tierListSlug`            | Tier list viewer/builder / public detail |
| `/teams` / `/teams/:teamId/:teamSlug` / `/teams/saved/:teamSlug` | Team list / public detail / saved team   |
| `/account` / `/moderation`                                       | Community account / moderator queue      |
| `/profile/:userId`                                               | Public community profile                 |
| `/community-guidelines` / `/privacy`                             | Community guidelines / privacy policy    |
| `/codes`                                                         | Redemption codes tracker                 |
| `/events`                                                        | Game events tracker                      |
| `/changelog`                                                     | Changelog                                |
| `/toolbox/faq`                                                   | FAQ                                      |
| `/toolbox/star-upgrade-calculator`                               | Star upgrade calculator                  |
| `/toolbox/mythical-summon-calculator`                            | Mythical Summon calculator               |
| `/toolbox/diamond-calculator`                                    | Diamond calculator                       |
| `/toolbox/affection-calculator`                                  | Affection calculator                     |
| `/toolbox/battle-simulator`                                      | Battle simulator (experimental)          |
| `/toolbox/dtdle`                                                 | Daily character guessing game            |

Routes are defined in `ROUTE_CATALOG` (`constants/route-meta.ts`) and mounted in `routes/AppRoutes.tsx`. After the Vite build, `scripts/generate-route-pages.mjs` writes a static HTML page with each route's metadata, so direct links work on GitHub Pages and carry page-specific previews. Published teams and tier lists get pages too, and so does the profile of each person who has published something (from `GET /v1/users`, which leaves out suspended and banned accounts): the script reads them from the community API at `VITE_API_BASE_URL`. If the API can't be reached, the build logs a warning and leaves those pages out. Items published after a build have no page until the next deploy. Until then GitHub Pages serves `404.html` for them with an HTTP 404 status, but the app still renders them.

Removed pages stay reachable through `RETIRED_ROUTE_REDIRECTS` in `constants/route-meta.ts`: the router redirects each old path (and its `/guides/` form) to the replacement page (the bare `/toolbox` and `/guides` go to the FAQ), and the build writes a static page for it whose canonical link points at the replacement.

## Data integration

Game data is served from localized `data/<locale>/*.json` and shared `data/global/*.json` files. The private data repository is read directly in development and copied into the production artifact during deployment. Its Pydantic schemas define the data contract; update the matching feature `types.ts` and runtime checks together when that contract changes.

**`useDataFetch<T>(path, initial)`** — the core primitive. Fetches a JSON file, caches the result in a module-level `Map` so repeated calls (including across components) share one request, and returns `{ data, loading, error, retry }`. Pages should render `DataFetchError` with `retry` when `error` is set (or `PageFetchError` when the page's primary data failed) rather than treating a failed load as empty or not found.

A detail page section that needs a whole-dataset file for a few rows defers it: mount the component that calls the hook only once the section nears the viewport (`useNearViewport`) or the reader expands it, as the character page does for affection reward names and Heart Trial enemies.

The character change history (`changes/characters.json`) is several megabytes per locale, so only the character History section loads it, once the reader expands it. Everything else uses `useCharacterChangeIndex`, which reads the small `changes/index/characters.json` the data pipeline derives from it: the same keys, each with `added`, its removed/readded records, only its newest field-change record and `update_count` (the number of records in the full history). It is enough for "new"/"updated" badges, for knowing whether a character has a history entry and for the collapsed History header's update count.

**Feature hooks** wrap `useDataFetch` with a fixed path and type, e.g.:

```ts
// features/wiki/hooks/use-wiki-data.ts
export function useRelics() {
  return useDataFetch<Relic[]>('data/relic.json', []);
}
```

**`SearchDataContext`** (`contexts/search-data-context.tsx`) fetches the datasets needed by global search after the search UI is first requested. It consumes the feature hooks, so data file paths remain defined in one place.

Fetched entity collections are checked at runtime for their expected top-level shape before being exposed to components. The data pipeline remains responsible for full schema validation.

### TW/CN-only entries

Entries with `is_global: false` exist only on the TW/CN server so far. The "Server content" setting (`contexts/region*.ts`, stored under `ui:regionMode`) lists them beside global ones by default, or hides them with "Global only". Data hooks always return every entry, so detail pages find TW/CN-only entries from direct links. Lists hide them through the shared helpers in `utils/region.ts` and `hooks/use-region-filter.ts`: `useFilteredPageData`, `useSecondaryTabList`, `useAdjacentItems` and `SearchDataProvider` apply the setting themselves; other lists and counts wrap their data in `useRegionFiltered`. Detail pages that list related entries (a character's noble phantasms, a gear set's recommended characters) filter them with `filterRelatedByRegion`, which keeps every link on a TW/CN-only page. Mark entries with `RegionBadges`, put `TwOnlyNotice` at the top of a detail page, and `RegionNote` above lists that can hold many TW/CN-only entries.

A TW/CN-only character whose `release_date` (its announced global release) is set is "Coming to Global": `getRegionStatus` classifies it, and `RegionBadges`, `TwOnlyBadge`, `TwOnlyNotice` and search results show the date when given `globalReleaseDate`. Until that date "Global only" still hides them. The data repo flips `is_global` only when its data is next updated, so `useCharacters` runs `withArrivedGlobalReleases`, which treats a character whose date is today or earlier (UTC) as global everywhere: lists, badges, counts and search; pass `getGlobalReleaseDate` to `RegionNote` so the hidden-count note says how many are coming soon. DTdle draws its daily answers from global characters only (`getAnswerPool`), whatever the setting, so every reader shares one puzzle. Other files' `release_date` fields mean other things (such as a TW release or an unlock day), so only characters pass it.

### Community-published content

Teams and tier lists are **not** static data-layer content — they're published by signed-in users through the Cloudflare Worker in [`community-api/`](../community-api/README.md). The client lives in `features/community/`, and its architecture (data hooks, pagination, cards, moderation tools, the site-wide tier list reference) is documented in [`features/community/README.md`](../src/features/community/README.md). `features/teams/hooks/use-teams-data.ts` and `features/tier-list/hooks/use-tier-list-data.ts` wrap its hooks; follow that pattern for any future community content type.

### Adding a new database page

Checklist for adding a new dataset (e.g. "Mounts"):

1. **Types** — create `features/wiki/mounts/types.ts`
2. **Data hook** — add `useMounts()` to `features/wiki/hooks/use-wiki-data.ts`
3. **Components** — create `features/wiki/mounts/components/` with list card and detail components
4. **Pages** — create `pages/mounts/ListPage.tsx` (and `DetailPage.tsx` if needed), keeping reusable domain logic in the feature folder
5. **Route catalog** — add a stable route ID, path, metadata, optional search keywords, optional header `summary`, and optional fallback kind to `ROUTE_CATALOG` in `constants/route-meta.ts`; mount the lazy page through `ROUTE_PATH` in `routes/AppRoutes.tsx`
6. **Navigation** — add the catalog route ID through `routeLeaf()` to the fitting topic group under Database in `constants/nav-items.ts` (Characters, Wyrms, Gear & Items, Game Modes, Reference, Collection); every group holds at least two pages. Groups and pages are ordered by how often players use them, not alphabetically; the sidebar opens the group holding the current page, and the header nav's dropdowns split the groups into balanced columns in that order
7. **Search** — add to `SearchDataContextValue`, load it in `SearchDataProvider`, and add its typed adapter to `features/search/search-registry.ts`

### Key shared hooks

| Hook                  | Purpose                                                                       |
| --------------------- | ----------------------------------------------------------------------------- |
| `useDataFetch`        | Fetch + cache a JSON file                                                     |
| `useFilteredPageData` | Filter, sort, paginate a dataset for list pages                               |
| `useFilters`          | Filter state with localStorage persistence                                    |
| `useViewMode`         | Grid/list view persistence; phones start in grid view without a stored choice |
| `usePagination`       | Page/offset state; resets on filter or size change                            |
| `useSortState`        | Sort column/direction state with localStorage persistence                     |
| `useAdjacentItems`    | Previous/next entries for detail page navigation                              |
| `useTabParam`         | Tab state synced to a URL search param (e.g. `?tab=`)                         |
| `useDarkMode`         | Current color scheme                                                          |
| `useIsMobile`         | Responsive breakpoint                                                         |
| `useNearViewport`     | Becomes true once an element nears the viewport, to defer below-the-fold data |

## UI conventions

### Styling

- Use `var(--mantine-color-*)` for theme-aware colors; never hardcode hex values
- App content surfaces: prefer `StaticSurface` or `InteractiveSurface` from `components/ui/Surface`
- Plain bordered Mantine `Paper`/`Card` surfaces are also themed by global CSS, but the surface wrappers make intent clearer
- Non-`Paper` surfaces such as sticky toolbars or custom buttons should use the `dt-themed-surface` class
- Glass chrome/overlays: use `getGlassStyles(isDark)` from `constants/glass`
- Lore or translucent detail panels: use `getLoreGlassStyles(isDark)` from `constants/glass`
- The Settings > Opacity > UI Surfaces slider controls `--dt-surface-opacity`; semantic state colors, media overlays, status badges, and data-color encodings should not use that variable
- Palette-aware accent controls should use `useGradientAccent()` or Mantine primary-color variants rather than hard-coded color names
- Quality-tier border colors: `QUALITY_BORDER_COLOR[quality]` from `constants/colors`
- Row/position colors: red = Front, orange = Middle, blue = Back

### Clickable cards

Community cards (`TeamCard`, `TierListCard`) use the stretched-link pattern: the title is a real `<a>` (`CardTitle`) whose `::after` covers the card (`.dt-link-card` in `styles/interactions.css`), so they're keyboard-focusable and open in a new tab like any link without a `role="link"` container wrapping other controls. Anything that must stay separately clickable inside a card (actions, author link, character portraits) opts in with `.dt-link-card__above`.

### Buttons

Button styles carry a fixed meaning, so pick by emphasis rather than looks:

- **Primary** — `filled`, accent color: the one main action of a dialog or form (Publish, Submit report).
- **Secondary** — `light`, accent color: page-level actions (Edit, Remix, Export Image).
- **Tertiary** — `subtle`: quiet inline actions that repeat (Report, Unlink, Withdraw, Expand). These intentionally have no background at rest, only a hover fill, so a row of them doesn't compete with the content.
- **Cancel** — `outline`, accent color.
- **Destructive** — `red`; a confirmation's confirm button is `filled`, an inline Delete is `light` (`subtle` on compact cards), and moderator "Suspend" is `outline`. Reversible moderator actions are softer: Hide is `light` orange, Restore `light` teal, Dismiss `light` gray.
- **Toggle groups** (view mode, layout) — `filled` for the selected option, `default` for the rest, with `aria-pressed`.

Icon-only buttons (`ActionIcon`) always need an `aria-label`.

### Images

Asset URLs from `src/assets/index.ts` are built from naming patterns, so a URL does not prove the file exists. Render them with `SafeImage` (or `IconBadge` for inline badges): it checks the URL against the published asset manifest (`useAssetAvailability`), never requests a file the manifest lacks, and shows the shared placeholder at the image's size instead. Pass `placeholder={false}` for overlaid layers and inline icons that should disappear instead; `IconBadge` falls back to a plain text badge. If the manifest cannot be loaded, images are requested as before.

### Loading skeletons

All skeleton layouts live in `components/layout/PageLoadingSkeleton.tsx` and are wrapped in `LoadingRegion` (hidden from assistive tech, one announced status). Community-specific ones (`CommunityCardsLoading`, `CommunityBrowseLoading`, `ProfilePageLoading`, `AccountPageLoading`, `TierListPageLoading`) size their placeholders from `COMMUNITY_CARD_HEIGHT` so pages don't jump when content arrives; update those heights if a card's layout changes. Wrap any custom placeholder in `LoadingRegion` too.

### Page layout

Container widths come from `PAGE_WIDTH` in `constants/ui.ts`, chosen by page type so pages of the same kind line up:

- **`PAGE_WIDTH.WIDE`** — grids, tables, and detail layouts (list and detail pages, tools, community pages)
- **`PAGE_WIDTH.READING`** — prose-heavy pages (FAQ, changelog, policies), kept narrow for line length
- **`PAGE_WIDTH.NARROW`** — single messages and small forms (not found, sign-in prompts)

Loading skeletons and heroes use the same widths so a page doesn't shift when it loads. Grids use the shared column constants: `CARD_GRID_COLS` for entity summary cards, `CHARACTER_GRID_COLS` for portrait grids, `BUILDER_GRID_COLS` for builder pools and tier rows, and `CODE_GRID_COLS` / `EVENT_GRID_COLS` for those trackers.

Paginated lists take their page sizes from `PAGE_SIZES` in `constants/ui.ts`, by layout: `GRID` (compact entity cards and portraits, 48 a page, every option a multiple of 24 so pages end on a full row), `CARD` (large text-heavy cards such as codes, events, teams, tier lists, gear sets; 12), `TABLE` (one row per item; 50), `FEED` (the changelog; 10) and `SECTION` (histories inside a detail page; 5). `useFilteredPageData` picks `GRID` or `TABLE` from the view mode.

Tabs that list entries show how many with `TabCount` as the tab's `rightSection`; usage views and reference tables don't. Dated entries (banners, events, Temporal Rift seasons) show `StatusBadge` (Upcoming / Live / Ended). Unknown routes and missing entities both render `NotFoundState`.

Page titles use `ListPageHeader` (title, optional `description`, timestamp, and actions as children). Without a `description` it shows the route's `summary` from `ROUTE_CATALOG`: one plain sentence for players, separate from the longer `meta.description` used for search engines and link previews. Actions stay on the title row at every width; on phones the updated stamp moves under the title instead. Long pages can add `SectionJumpNav`, a sticky row of links to section ids that highlights the current section.

### Page shells

Most list pages use one of two layout shells:

- **`ListPageShell`** — handles loading, errors (`DataFetchError` with retry), and empty data (`EmptyState`); callers provide a page-appropriate `loadingFallback`. With `panel` it puts content that has no toolbar in the shared `ListPanel`
- **`FilteredListShell`** — the one list toolbar pattern: a `ListPanel` with the toolbar (count, search, optional view toggle, filter popover and extra actions), the results, a no-results state, and pagination. Lists with a grid/table toggle pass `viewMode`, `gridContent` and `tableContent`; others pass `children`. Pages using `useFilteredPageData` feed it directly; simpler pages keep single-purpose choices as chip groups in the filter popover with `useChipFilters` (empty group = everything) rather than segmented controls beside the search, so the toolbar stays one row on phones

Pages whose `?tab=` tabs each show one data file (Affection, Oaths, Runestones, Temporal Rift, Wyrm Progression) use **`TabbedDataPage`**: it renders the header with the active tab's last-updated time and export, and wraps each tab in `ListPageShell`.

Enemy lineups from the battle files (Heart Trials, Trials, Main Story) render through `features/wiki/battles/` (`BattleLineupTable`, `TeamLineupTable`, `EnemyLineup`, `WyrmCell`), which share the `BattleEnemy` type and `formatEnemyLevel`. Stat bonuses use the shared `Stat` type (`types/stat.ts`) and `formatStat`/`formatStats`/`formatPercentBonus` (`utils/stats.ts`).

Detail pages for static wiki content use `DetailPageHero` (with `DetailPageTitle`) and `DetailPageNavigation` for the top section, with `useAdjacentItems` resolving the previous/next entries. `DetailPageHero` takes a `reportEntityType` and shows the Report issue button, naming the entry from the last breadcrumb. Below the hero, detail pages use `PAGE_WIDTH.WIDE`, show `LastUpdated` under the title and `ChangeHistory` from the entity's changes file at the end, and add a `SectionJumpNav` (`hiddenFrom="md"`) when they have several sections. The lore script reader keeps `PAGE_WIDTH.READING` for its text. Community-published detail pages (`TeamPage`, `TierListPage`) don't — they use their own header (`TeamHeroSection`, or a plain title for tier lists) and skip prev/next navigation, since an open-ended, popularity-sorted public catalog doesn't have a stable "next item" the way a fixed wiki dataset does.

### Tables

Reference tables use **`DataTable`** (`components/ui/DataTable`), a Mantine `Table` (striped, `verticalSpacing="xs"`) that takes the usual `Table.Thead`/`Table.Tbody` children. Don't wrap it in `ScrollArea` or `Table.ScrollContainer`: it scrolls sideways inside its card on its own, with a shadow on any edge that hides columns. Props:

- **`minWidth`** — the narrowest the table gets before it scrolls. For a column that shouldn't squeeze (long text, stat lists), set `miw` on its `Table.Th` as well.
- **`stickyHeader`** — for long tables: the header row stays below the app header while the table is on screen. Pages can push it further down by setting `--dt-data-table-sticky-top` on an ancestor; `FilteredListShell` does this on phones so headers sit below its sticky toolbar.
- **`pinFirstColumn`** — up to tablet width, the first column stays in place while the rest scrolls. Use it when the first column names the row.
- **`stackOnMobile`** — on phones each row becomes a card: the first cell is its title and every other `Table.Td` needs a `data-label` with its column name. Keep each cell's content in one element so the label and value line up. Use it for the widest tables, or tables whose last columns matter on a phone.

A table that fits its card has no scroll container, so its sticky header sticks to the page natively; once it overflows, the header is moved with a transform as the page scrolls (`getStickyHeaderShift` in `utils/data-table.ts`). An overflowing table's scroll container is a focusable `region` named by `scrollLabel` (or the table's `aria-label`); give list views a `scrollLabel`.

Exceptions keep a plain Mantine `Table`:

- Small fixed tables that always fit their card and never scroll (calculator summaries, affection rewards, golden alliance bonuses).
- The Oracle Scroll progression tables (`OracleScrollDetails`), which scroll vertically inside a fixed-height box with Mantine's own sticky header (`Table.ScrollContainer` with `mah`); `DataTable`'s sticky header follows the page, not an inner scroll box.

### Dates

Date helpers live in `utils/timestamps.ts`; don't format dates or work out "today" inline.

- Data files hold calendar dates as `YYYY-MM-DD` strings (release, banner, event and season days). Compare them as strings against `todayIsoDate()`, the current UTC date, so every reader sees a release or season change at the same moment. Inside a component, call it while rendering rather than at module load, so a long-open tab doesn't keep a stale day; DTdle's `useTodayIsoDate` also refreshes across midnight.
- Print calendar dates with `formatIsoDate`, ranges with `formatDateRange` and months with `formatIsoMonth`. These format in UTC so the printed day matches the data.
- Unix timestamps (`last_updated`, community activity) use `formatShortDate`, `formatRelativeTime` or `formatExactDate` (full date and time, for tooltips and logs), in the viewer's timezone.
- All helpers format with the shared en-US locale, since the UI copy is English whatever the game-data language.
- An entry that arrives on a later date shows `UpcomingReleaseBadge` with a verb for the page ("Releases", "Unlocks"); dated schedules show `StatusBadge`.

## Tests

Run everything with `npm test` (or `npm run check` for the full suite). Test files are `tests/**/*.test.mjs` and use Node's built-in test runner.

| Folder          | What it covers                                                        |
| --------------- | --------------------------------------------------------------------- |
| `architecture/` | Repo-wide rules: import cycles and policy, type ownership, boundaries |
| `build/`        | Build-time scripts: version, env loading, route pages, model bundle   |
| `data/`         | Data paths, validation, legacy slugs, cached/retried fetching         |
| `community/`    | Community-published content logic (pagination, tier list entities)    |
| `unit/`         | Everything else: builders, storage, search, routing metadata, quality |

The Worker in `community-api/` has its own suite (`npm test` inside that folder).

## Deployment

The site is served from GitHub Pages at [dtwiki.org](https://dtwiki.org); the repository's **Settings > Pages** source must be **GitHub Actions**.

- `.github/workflows/ci.yml` runs the reusable `checks.yml` on every pull request and push to `main`. Its `validate` job is the required status check.
- `.github/workflows/deploy-pages.yml` builds and deploys the site after a successful CI run for a push to `main`, when `dragon-traveler-data` sends a `data-updated` repository dispatch, or on manual dispatch. It skips commits that are no longer the head of `main`, so an older run cannot replace a newer site.

The deploy job checks out the private data repository with the `PAT` secret, builds with the `R2_PUBLIC_URL`, `API_BASE_URL`, and `TURNSTILE_SITE_KEY` repository variables, copies `data/` and `assets/manifest.json` into `dist/`, and runs `npm run validate:pages` before publishing. Binary assets are served from R2, not from Pages. Pull request checks never deploy and do not receive the data repository token.

To preview unmerged data, run Deploy Pages manually with `data_branch` set to the data repository branch. This deploys to production, so use it only for data that is ready to publish.

`.github/workflows/community-api.yml` checks the Worker when `community-api/` changes and, on `main`, applies D1 migrations, deploys the Worker, and smoke-tests `https://api.dtwiki.org/v1/health`. See the [Community API README](../community-api/README.md) for its configuration and operations.

## Repository settings

Changes to `main` require a pull request, a passing `validate` check, and resolved review conversations, including changes by administrators. No approving review is required while there is one maintainer. GitHub automatically deletes merged branches. The Pages environment permits deployments only from `main`.

The intended live ruleset is tracked in `.github/rulesets/main.json`; editing that file alone does not apply the settings to GitHub.

## Troubleshooting

- **Missing data in development:** confirm `DATA_DIR` and `ASSETS_DIR` in `.env.local` point to a current `dragon-traveler-data` clone.
- **Checks fail before running:** use Node.js 22.18 or newer and install the locked dependencies with `npm ci`.
- **Deployment missing or stale:** check the CI and Deploy Pages runs, then the data repository's Trigger Wiki Deploy run. A deploy run that reports skipping an older commit is expected when `main` moved.
- **Deploy fails at configuration or data checkout:** confirm the repository variables are set to `https://` URLs and that the `PAT` secret is valid and can read `dragon-traveler-data`.
