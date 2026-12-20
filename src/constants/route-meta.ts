import { matchPath } from 'react-router';

export type RouteMeta = {
  title: string;
  description: string;
};

export type RouteMetaEntry = {
  id: string;
  pattern: string;
  kind?: 'list' | 'detail';
  fallback?: RouteFallbackKind;
  navigationParent?: string;
  searchKeywords?: string;
  /**
   * One plain sentence shown under the page title. `meta.description` is the
   * longer search-engine and link-preview text.
   */
  summary?: string;
  meta: RouteMeta;
};

export type RouteFallbackKind =
  | 'home'
  | 'character-list'
  | 'character-detail'
  | 'detail'
  | 'artifact-list'
  | 'wyrmspell-list'
  | 'wyrm-list'
  | 'resource-list'
  | 'cosmetic-list'
  | 'status-effect-list'
  | 'subclass-list'
  | 'gear-list'
  | 'relic-list'
  | 'howlkin-list'
  | 'noble-phantasm-list'
  | 'event-list'
  | 'code-list'
  | 'team-list'
  | 'tier-list'
  | 'changelog'
  | 'useful-links'
  | 'content';

export const SITE_NAME = 'Dragon Traveler Wiki';
export const DEFAULT_DESCRIPTION =
  'A comprehensive wiki for Dragon Traveler game information, characters, resources, and more.';
export const BASE_URL = 'https://dtwiki.org';
export const DEFAULT_IMAGE = `${BASE_URL}/images/banners/default-social.jpg`;
export const DEFAULT_IMAGE_ALT = 'Dragon Traveler Wiki banner';
export const DEFAULT_IMAGE_WIDTH = '1200';
export const DEFAULT_IMAGE_HEIGHT = '630';

export const ROUTE_CATALOG = [
  {
    id: 'home',
    pattern: '/',
    fallback: 'home',
    meta: {
      title: 'Home',
      description:
        'Your Dragon Traveler hub for character builds, database lookups, progression guides, calculators, and event tools.',
    },
  },
  {
    id: 'affection',
    pattern: '/affection',
    searchKeywords:
      'affection friendship favorability gifts favourite gift levels total affection bonus rewards',
    meta: {
      title: 'Affection',
      description:
        'Affection gifts and the factions that favour them, the points each affection level needs, and the stat bonuses from total affection.',
    },
  },
  {
    id: 'artifacts',
    pattern: '/artifacts',
    fallback: 'artifact-list',
    searchKeywords: 'artifacts database relic equipment',
    summary:
      'Every artifact with its quality, its effect at each level and the treasures that strengthen it.',
    meta: {
      title: 'Artifacts',
      description:
        'Browse artifact data with level effects, quality, lore, and synergy notes for optimized build planning.',
    },
  },
  {
    id: 'artifactDetail',
    pattern: '/artifacts/:name',
    kind: 'detail',
    meta: {
      title: 'Artifact Details',
      description:
        'Full artifact breakdown including level-by-level effects, treasure interactions, and recommended use cases.',
    },
  },
  {
    id: 'banners',
    pattern: '/banners',
    searchKeywords:
      'banners banner history summon limited featured return rerun wyrmspell gacha',
    meta: {
      title: 'Banners',
      description:
        'The history of every Limited Summon, Featured Return, and wyrmspell banner, with their featured characters and dates.',
    },
  },
  {
    id: 'bosses',
    pattern: '/bosses',
    searchKeywords:
      'bosses boss weekly battle guild boss challenge titanborn ladon skills strategy',
    meta: {
      title: 'Bosses',
      description:
        'Every Weekly Battle, Guild Boss and Boss Challenge boss, with its skills, strategy, levels and rewards.',
    },
  },
  {
    id: 'bossDetail',
    pattern: '/bosses/:slug',
    kind: 'detail',
    navigationParent: 'bosses',
    meta: {
      title: 'Boss',
      description:
        'A Dragon Traveler boss with its skills, strategy, levels and first-clear rewards.',
    },
  },
  {
    id: 'characters',
    pattern: '/characters',
    fallback: 'character-list',
    searchKeywords: 'characters database hero heroes',
    summary:
      'Every character with their class, faction and quality, and a page each for their skills, builds and lore.',
    meta: {
      title: 'Characters',
      description:
        'Explore characters with class, faction, quality, and build context for PvE progression and team synergy.',
    },
  },
  {
    id: 'characterDetail',
    pattern: '/characters/:name',
    fallback: 'character-detail',
    kind: 'detail',
    meta: {
      title: 'Character Details',
      description:
        'Detailed character page with kit analysis, recommended gear/artifacts, team role, and progression tips.',
    },
  },
  {
    id: 'cosmetics',
    pattern: '/cosmetics',
    fallback: 'cosmetic-list',
    searchKeywords:
      'cosmetics profile avatars avatar frames titles badges chat bubbles halos stickers wallpapers lobby themes steward skins guild emblems',
    meta: {
      title: 'Cosmetics',
      description:
        'Browse profile avatars, avatar frames, titles, badges, chat bubbles, halos, chat stickers, wallpapers, lobby themes, steward skins, and guild emblems with how to unlock each one.',
    },
  },
  {
    id: 'gear',
    pattern: '/gear',
    fallback: 'gear-list',
    searchKeywords:
      'gear equipment set headgear chestplate bracers boots weapon accessory resonance',
    summary:
      'Every gear piece and gear set with their stats and set bonuses, the Gear Resonance levels, and how many characters recommend each piece.',
    meta: {
      title: 'Gear',
      description:
        'Review gear pieces and sets with set-bonus effects, Gear Resonance levels, and filtering tools for faster optimization.',
    },
  },
  {
    id: 'gearSetDetail',
    pattern: '/gear-sets/:setName',
    navigationParent: 'gear',
    kind: 'detail',
    meta: {
      title: 'Gear Set Details',
      description:
        'See complete set bonus details, ideal users, and practical build paths for each gear set.',
    },
  },
  {
    id: 'howlkins',
    pattern: '/howlkins',
    fallback: 'howlkin-list',
    searchKeywords: 'howlkins database pot howlkin refinement stars star up',
    summary:
      'Every Howlkin with its passive, the Golden Alliances and their bonuses, and the cost of each star upgrade.',
    meta: {
      title: 'Howlkins',
      description:
        'Browse Howlkins and Golden Alliances with passive abilities, alliance bonuses, star upgrade costs, and stat progression by membership level.',
    },
  },
  {
    id: 'howlkinDetail',
    pattern: '/howlkins/:allianceSlug',
    kind: 'detail',
    meta: {
      title: 'Golden Alliance Details',
      description:
        'View all members, stat effects by level, and change history for this Golden Alliance.',
    },
  },
  {
    id: 'lore',
    pattern: '/lore',
    searchKeywords:
      'lore story chapters stages scripts dialogue glossary dates letters',
    meta: {
      title: 'Lore',
      description:
        'Read the Dragon Traveler story chapter by chapter, with every stage script, the glossary, character dates, and letters.',
    },
  },
  {
    id: 'music',
    pattern: '/music',
    searchKeywords: 'music soundtrack bgm songs tracks audio player',
    meta: {
      title: 'Music',
      description:
        'Listen to every track of the in-game music player, with its cover art and when it unlocks.',
    },
  },
  {
    id: 'loreScript',
    pattern: '/lore/scripts/:slug',
    kind: 'detail',
    navigationParent: 'lore',
    meta: {
      title: 'Story Script',
      description:
        'The full dialogue of a Dragon Traveler story stage or character date, with every reply choice.',
    },
  },
  {
    id: 'mainStory',
    pattern: '/main-story',
    searchKeywords:
      'main story campaign chapters stages enemy lineups enemies teams power boss stage rewards',
    meta: {
      title: 'Main Story',
      description:
        'Every main story chapter, with the enemy power, rewards and unlock requirements of its boss stages and the enemy lineups of its final and story stages.',
    },
  },
  {
    id: 'mainStoryDetail',
    pattern: '/main-story/:slug',
    kind: 'detail',
    navigationParent: 'mainStory',
    meta: {
      title: 'Main Story Chapter',
      description:
        'A Dragon Traveler main story chapter with its boss stages, enemy power, rewards and enemy lineups.',
    },
  },
  {
    id: 'oaths',
    pattern: '/oaths',
    searchKeywords:
      'oaths oath value rating class faction runes rune shards oath advanced advancement stat level luminaries deploy',
    meta: {
      title: 'Oaths',
      description:
        'The class and faction Oaths and the stats they grant, Oath ratings, the Oath Value each Luminary adds, Oath levels with their costs, and Oath Advanced stat levels.',
    },
  },
  {
    id: 'noblePhantasms',
    pattern: '/noble-phantasms',
    fallback: 'noble-phantasm-list',
    searchKeywords: 'noble phantasm noble phantasms database',
    summary:
      'Every Noble Phantasm with its character and skills, and how many characters recommend each one.',
    meta: {
      title: 'Noble Phantasms',
      description:
        'Browse Noble Phantasms with skill counts, lore previews, global availability, and links to their characters.',
    },
  },
  {
    id: 'noblePhantasmDetail',
    pattern: '/noble-phantasms/:name',
    kind: 'detail',
    meta: {
      title: 'Noble Phantasm Details',
      description:
        'Noble Phantasm deep dive with tier-based effect tables, skill progression by level, and character attribution.',
    },
  },
  {
    id: 'relics',
    pattern: '/relics',
    fallback: 'relic-list',
    searchKeywords:
      'relics sanctuary fated legendary ritual vessel oracle scroll',
    summary:
      'Every relic with its type, quality and lore, and the Oracle Scrolls that group them.',
    meta: {
      title: 'Relics',
      description:
        'Browse relics with historical lore, oracle scrolls, types, and quality tiers.',
    },
  },
  {
    id: 'oracleScrollDetail',
    pattern: '/oracle-scrolls/:scrollName',
    navigationParent: 'relics',
    kind: 'detail',
    meta: {
      title: 'Oracle Scroll Details',
      description:
        'View all relics belonging to this oracle scroll with lore, type, and quality details.',
    },
  },
  {
    id: 'resources',
    pattern: '/resources',
    fallback: 'resource-list',
    searchKeywords: 'resources materials currency items',
    summary:
      'Every item, material and currency with its category, quality and what it is used for.',
    meta: {
      title: 'Resources',
      description:
        "Search and filter game resources by category and quality, with descriptions covering each item's purpose and use.",
    },
  },
  {
    id: 'runestones',
    pattern: '/runestones',
    searchKeywords:
      'runestones runestone tiers artifact inlay forge mutation affixes dismantle summon odds pool level ring of inspiration',
    meta: {
      title: 'Runestones',
      description:
        'Every runestone type and tier with its stats, forge mutation, affixes, forging and dismantling, plus the Runestone Summon odds at each pool level.',
    },
  },
  {
    id: 'trials',
    pattern: '/trials',
    searchKeywords:
      'trials wyrmbone ruins secret realm elemental wild arcane sanctum otherworld illusion fate modifiers faction boss floors enemy lineups',
    meta: {
      title: 'Trials',
      description:
        'Wyrmbone Ruins and the six faction Trials: when each opens, its areas, the Fate modifiers that lock factions and change battles, and the boss floors with their enemy lineups.',
    },
  },
  {
    id: 'temporalRift',
    pattern: '/temporal-rift',
    searchKeywords:
      'temporal rift chrono rift weather season seasons nibelungen ring faction boost',
    meta: {
      title: 'Temporal Rift',
      description:
        'Temporal Rift weather and the faction each one boosts, plus every season with its dates and featured oracle scroll.',
    },
  },
  {
    id: 'subclasses',
    pattern: '/subclasses',
    fallback: 'subclass-list',
    searchKeywords: 'subclasses class talents tier bonuses effects',
    summary:
      'Every subclass with its class and effects, and how many characters recommend each one.',
    meta: {
      title: 'Subclasses',
      description:
        'Compare subclasses with effects and role fit to choose stronger class enhancements.',
    },
  },
  {
    id: 'wyrmProgression',
    pattern: '/wyrm-progression',
    searchKeywords:
      'wyrm progression stellar power rank tier total wyrm stars dragon crown core faction level dragon soul dragonblood crown skills',
    meta: {
      title: 'Wyrm Progression',
      description:
        'Stellar Power ranks unlocked by total Wyrm stars, with their stat upgrades and rewards, and the Dragon Crown core and faction levels with their costs, requirements and skills.',
    },
  },
  {
    id: 'talentTrees',
    pattern: '/talent-trees',
    searchKeywords:
      'talent trees class talents tree nodes mastery notes fragments stats subclass passives',
    meta: {
      title: 'Talent Trees',
      description:
        "Every class's talent tree, with each node's stats, subclass or passive, prerequisites and per-level costs.",
    },
  },
  {
    id: 'statusEffects',
    pattern: '/status-effects',
    fallback: 'status-effect-list',
    searchKeywords: 'status effects buffs debuffs',
    summary:
      'Every buff, debuff and other status effect that skills can apply in battle, with what it does.',
    meta: {
      title: 'Status Effects',
      description:
        'Reference status effects to understand buffs, debuffs, and tactical combat interactions.',
    },
  },
  {
    id: 'wyrms',
    pattern: '/wyrms',
    fallback: 'wyrm-list',
    searchKeywords: 'wyrms dragons dragon companions battle faction',
    summary: 'Every Wyrm with its type, quality and passive abilities.',
    meta: {
      title: 'Wyrms',
      description:
        'Browse Wyrms with type, quality, and passive ability details.',
    },
  },
  {
    id: 'wyrmDetail',
    pattern: '/wyrms/:name',
    kind: 'detail',
    meta: {
      title: 'Wyrm Details',
      description:
        'Full Wyrm breakdown with passive abilities, quality tiers, and related Wyrmspells.',
    },
  },
  {
    id: 'wyrmspells',
    pattern: '/wyrmspells',
    fallback: 'wyrmspell-list',
    searchKeywords:
      'wyrmspells dragon spells magic magical star chart fringe master resonance',
    summary:
      'Every Wyrmspell with its quality, type and effect, plus the Magical Star Charts and their resonance tiers.',
    meta: {
      title: 'Wyrmspells',
      description:
        'Browse Wyrmspells with quality, type, faction exclusivity, global availability, and max-quality effect descriptions, plus the Magical Star Charts and their resonance tiers.',
    },
  },
  {
    id: 'wyrmspellDetail',
    pattern: '/wyrmspells/:name',
    kind: 'detail',
    meta: {
      title: 'Wyrmspell Details',
      description:
        'Full Wyrmspell breakdown with quality-by-quality effect descriptions, faction exclusivity, and change history.',
    },
  },
  {
    id: 'tierList',
    pattern: '/tier-list',
    fallback: 'tier-list',
    searchKeywords: 'tier list ranking meta best',
    summary:
      'Character tier lists published by the community for each content type, and a builder to make your own.',
    meta: {
      title: 'Tier List',
      description:
        'View and build tier lists with content-type rankings, filterable character grids, and upgrade priority context.',
    },
  },
  {
    id: 'savedTierList',
    pattern: '/tier-list/saved/:tierListSlug',
    kind: 'detail',
    meta: {
      title: 'Saved Tier List',
      description:
        'View a saved custom tier list with its ranked entries and content type.',
    },
  },
  {
    id: 'tierListDetail',
    pattern: '/tier-list/:tierListId/:tierListSlug',
    kind: 'detail',
    meta: {
      title: 'Tier List Details',
      description:
        'Detailed published tier list covering ranked entries, content type, and author context.',
    },
  },
  {
    id: 'teams',
    pattern: '/teams',
    fallback: 'team-list',
    searchKeywords: 'teams compositions squad party',
    summary:
      'Team compositions published by the community, with their Wyrmspells and substitutes, and a builder to make your own.',
    meta: {
      title: 'Teams',
      description:
        'Browse and build teams with faction and content-type filters, Wyrmspell loadouts, and character roster details.',
    },
  },
  {
    id: 'savedTeam',
    pattern: '/teams/saved/:teamSlug',
    kind: 'detail',
    meta: {
      title: 'Saved Team',
      description:
        'View a saved custom team with member roles, substitutes, and faction context.',
    },
  },
  {
    id: 'teamDetail',
    pattern: '/teams/:teamId/:teamSlug',
    kind: 'detail',
    meta: {
      title: 'Team Details',
      description:
        'Detailed team page covering member roles, substitutes, faction context, and practical usage tips.',
    },
  },
  {
    id: 'account',
    pattern: '/account',
    meta: {
      title: 'Account',
      description: 'Manage linked identities and community publications.',
    },
  },
  {
    id: 'profile',
    pattern: '/profile/:userId',
    kind: 'detail',
    meta: {
      title: 'Community Profile',
      description: "A community member's published teams and tier lists.",
    },
  },
  {
    id: 'moderation',
    pattern: '/moderation',
    meta: {
      title: 'Moderation',
      description: 'Review reported community teams and tier lists.',
    },
  },
  {
    id: 'communityGuidelines',
    pattern: '/community-guidelines',
    meta: {
      title: 'Community Guidelines',
      description:
        'What can be published, what is not allowed, and how reporting and moderation work.',
    },
  },
  {
    id: 'privacy',
    pattern: '/privacy',
    meta: {
      title: 'Privacy Policy',
      description:
        'What community account data is collected, how it is used, and how to control or delete it.',
    },
  },
  {
    id: 'codes',
    pattern: '/codes',
    fallback: 'code-list',
    searchKeywords: 'codes redeem rewards gifts',
    summary: 'Redeem codes with their rewards and whether they still work.',
    meta: {
      title: 'Codes',
      description:
        'Find redeem codes with active status tracking and quick reward-claim reference.',
    },
  },
  {
    id: 'events',
    pattern: '/events',
    fallback: 'event-list',
    searchKeywords: 'events special event in-game limited time active',
    summary: 'Active and past in-game events with their dates and details.',
    meta: {
      title: 'Events',
      description:
        'Browse active and past in-game events for Dragon Traveler, automatically synced from the App Store.',
    },
  },
  {
    id: 'usefulLinks',
    pattern: '/toolbox/useful-links',
    fallback: 'useful-links',
    searchKeywords: 'links resources tools external',
    summary:
      'Official and community links for guides, tools and reference material.',
    meta: {
      title: 'Useful Links',
      description:
        'Access curated official and community links for tools, channels, and external references.',
    },
  },
  {
    id: 'changelog',
    pattern: '/changelog',
    fallback: 'changelog',
    searchKeywords:
      'changelog updates history what is new patch notes data changes',
    summary: 'Wiki updates and changes to the game data, newest first.',
    meta: {
      title: 'Changelog',
      description:
        'Track documented wiki updates, including data refreshes and feature improvements.',
    },
  },
  {
    id: 'faq',
    pattern: '/toolbox/faq',
    searchKeywords: 'faq frequently asked questions help guide beginner',
    summary:
      'Quick answers about using the wiki: finding pages, where its data comes from, saved settings, and community publishing.',
    meta: {
      title: 'FAQ',
      description:
        'Frequently asked questions about using the wiki: finding pages, where its data comes from, saved settings, and community publishing.',
    },
  },
  {
    id: 'starUpgradeCalculator',
    pattern: '/toolbox/star-upgrade-calculator',
    searchKeywords: 'calculator star upgrade cost',
    summary:
      'Plan your upgrade path, shard farming timeline and required resources.',
    meta: {
      title: 'Star Upgrade Calculator',
      description:
        'Plan star upgrades by calculating copy and shard requirements before you invest resources.',
    },
  },
  {
    id: 'mythicalSummonCalculator',
    pattern: '/toolbox/mythical-summon-calculator',
    searchKeywords:
      'mythical mythic summon calculator pull rates rewards pity simulation',
    summary:
      'Forecast Mythical Summon outcomes and work out the pulls you need for your goals.',
    meta: {
      title: 'Mythical Summon Calculator',
      description:
        'Estimate Mythical Summon outcomes and required pulls to budget resources with confidence.',
    },
  },
  {
    id: 'diamondCalculator',
    pattern: '/toolbox/diamond-calculator',
    searchKeywords: 'diamond calculator income spending budget projection',
    summary:
      'Estimate average Diamond gain, spend and runway, and project your balance by date.',
    meta: {
      title: 'Diamond Calculator',
      description:
        'Estimate recurring diamond gain and spend, forecast run-out timing, and project your balance by date.',
    },
  },
  {
    id: 'affectionCalculator',
    pattern: '/toolbox/affection-calculator',
    searchKeywords:
      'affection calculator gifts points level favourite favorite faction',
    summary:
      'Work out the affection points to a target level and how far the gifts you own get you.',
    meta: {
      title: 'Affection Calculator',
      description:
        'Calculate the affection points a character needs to reach a target level, how far your gifts go, and how many gifts of each value close the gap.',
    },
  },
  {
    id: 'battleSimulator',
    pattern: '/toolbox/battle-simulator',
    searchKeywords:
      'battle simulator sim damage dps team training dummy story trials bosses skills experimental',
    summary:
      "Run a team against a training dummy or a game battle with the game's own skill data and compare damage.",
    meta: {
      title: 'Battle Simulator',
      description:
        "Experimental battle simulator: run a team of up to six and a wyrm against a training dummy or a story stage, Trial, Heart Trial or boss using the game's own skill data, and compare damage by character and skill.",
    },
  },
  {
    id: 'dtdle',
    pattern: '/toolbox/dtdle',
    searchKeywords:
      'dtdle daily game guess character wordle quiz quote ability illustration',
    summary:
      "Guess today's mystery character: one a day, with unlimited guesses.",
    meta: {
      title: 'DTdle',
      description:
        'Guess the daily Dragon Traveler character across four modes: classic stat hints, quote, ability, or illustration.',
    },
  },
  {
    id: 'notFound',
    pattern: '*',
    meta: {
      title: 'Page Not Found',
      description:
        'The requested page could not be found. Explore the Dragon Traveler Wiki from the homepage.',
    },
  },
] as const satisfies readonly RouteMetaEntry[];

export type RouteId = (typeof ROUTE_CATALOG)[number]['id'];
export type RouteCatalogEntry = (typeof ROUTE_CATALOG)[number];

// Retained for metadata generation and existing external scripts.
export const ROUTE_META: readonly RouteCatalogEntry[] = ROUTE_CATALOG;

export const ROUTE_PATH = Object.fromEntries(
  ROUTE_CATALOG.map(({ id, pattern }) => [id, pattern]),
) as Record<RouteId, string>;

/**
 * Paths of removed pages, kept working by redirecting to their replacement. The
 * bare Toolbox section has no page of its own, so it leads to the FAQ.
 */
export const RETIRED_ROUTE_REDIRECTS: ReadonlyMap<string, string> = new Map([
  ['/toolbox', ROUTE_PATH.faq],
  ['/toolbox/beginner-qa', ROUTE_PATH.faq],
  ['/toolbox/shovel-event', ROUTE_PATH.faq],
  ['/toolbox/mythic-summon-calculator', ROUTE_PATH.mythicalSummonCalculator],
]);

export function getRouteById(id: RouteId): RouteCatalogEntry {
  const route = ROUTE_CATALOG.find((entry) => entry.id === id);
  if (!route) throw new Error(`Unknown route id: ${id}`);
  return route;
}

export function getRouteMetaEntry(
  pathname: string,
): RouteCatalogEntry | undefined {
  return ROUTE_CATALOG.find(
    ({ pattern }) =>
      pattern !== '*' &&
      matchPath({ path: pattern, end: true }, pathname) !== null,
  );
}

export function getRouteSummary(pathname: string): string | undefined {
  const route = getRouteMetaEntry(pathname);
  return route && 'summary' in route ? route.summary : undefined;
}

export function isDetailRoute(pathname: string): boolean {
  const route = getRouteMetaEntry(pathname);
  return Boolean(route && 'kind' in route && route.kind === 'detail');
}

export function getRouteFallbackKind(pathname: string): RouteFallbackKind {
  const route = getRouteMetaEntry(pathname);
  if (!route) return 'content';
  if ('fallback' in route) return route.fallback;
  return 'kind' in route && route.kind === 'detail' ? 'detail' : 'content';
}

export function getNavigationPatterns(routeId: RouteId): string[] {
  return ROUTE_CATALOG.filter(
    (entry) =>
      entry.id === routeId ||
      ('navigationParent' in entry && entry.navigationParent === routeId),
  ).map(({ pattern }) => pattern);
}
