// Verda · Tokyo Press — Multimedia Story Center sample data.
// Static design data; no backend wiring in this pass.

export type StoryKind = "brand";

/** Cover-image categories — the public/img/<kind>/ folders the CLI writes. */
export type ImageKind = "stories" | "social";

/**
 * The canonical content sections (issue #87).
 *
 * `Section` is a first-class content-model concept that replaces the older
 * free-form `cat` string for grouping stories. The five values are the
 * existing brand categories — Mindful Living, Nutrition, Movement, Earth &
 * Garden, and Recipes — promoted to a typed taxonomy so listing filters,
 * section-browse pages (#98), search (#99), and related-content (#100)
 * can rely on a stable, queryable set rather than a free-form label.
 */
export interface Section {
  /** Stable id used as the storage key (e.g. `mindful-living`). */
  id: string;
  /** Display name shown in the UI (e.g. `Mindful Living`). */
  name: string;
}

/**
 * Multi-part-story grouping (issue #87).
 *
 * A story belongs to a series via `{ name, ordinal }` (e.g.
 * `{ name: "Quiet rituals", ordinal: 1 }`). The renderer uses `ordinal`
 * to surface a `Part 01 · 02` indicator on the public reader and on the
 * story card. Series is purely additive — most stories carry no series.
 */
export interface SeriesRef {
  /** Display name of the series (e.g. `Quiet rituals`). */
  name: string;
  /** 1-based part number within the series. */
  ordinal: number;
}

/**
 * The five canonical sections seeded into the content store.
 *
 * Order is editorial (Mindful Living first); the seeder iterates this list
 * to prime the `sections` table on first boot, and the CMS editor + the
 * public listing render selects from these ids.
 */
export const SECTIONS: Section[] = [
  { id: "mindful-living", name: "Mindful Living" },
  { id: "nutrition", name: "Nutrition" },
  { id: "movement", name: "Movement" },
  { id: "earth-garden", name: "Earth & Garden" },
  { id: "recipes", name: "Recipes" },
];

/**
 * Convenience: the editorial section names. Used by the listing's section
 * filter buttons; mirrors the `name` field of `SECTIONS` in display order.
 */
export const SECTION_NAMES: string[] = SECTIONS.map((s) => s.name);

/**
 * Map a free-form `cat` label to a canonical section id. Returns
 * `undefined` if no canonical section matches; callers fall back to
 * the legacy `cat` string in that case (additive migration, issue #87).
 */
export function sectionIdFromCat(cat: string | undefined): string | undefined {
  if (!cat) {
    return;
  }
  const target = cat.trim().toLowerCase();
  return SECTIONS.find((s) => s.name.toLowerCase() === target)?.id;
}

export interface Story {
  author: string;
  cat: string;
  date: string;
  id: string;
  /** Prompt for the apps/cli cover generator. */
  imagePrompt: string;
  imageSeed: number;
  /** CSS gradient used as the cover backdrop / fallback. */
  img: string;
  jp: string;
  kind: StoryKind;
  /** Reading time in minutes. */
  read: number;
  /**
   * Stable id of the section this story belongs to (issue #87). Mirrors a
   * row in `SECTIONS`; `cat` is kept alongside for back-compat with the
   * existing CMS filter and listing API while the content model migrates.
   */
  section: string;
  /** Optional multi-part-series grouping (issue #87). */
  series?: SeriesRef;
  slug: string;
  /**
   * Optional reference to the member who submitted this content (issue #87).
   * Brand stories leave this unset; reader-contributed items (kind=social)
   * carry a real member id so the public reader profile (#103) and the
   * community reward pipeline (#104) can attribute them.
   */
  submittedBy?: string;
  sum: string;
  tag: string;
  title: string;
}

export const STORIES: Story[] = [
  {
    author: "Lin K.",
    cat: "Mindful Living",
    date: "May 18",
    id: "s01",
    imagePrompt:
      "a quiet sunlit breakfast nook at dawn, a single ceramic cup of tea on a worn wooden table, soft folded linen, calm minimal still life",
    imageSeed: 401,
    img: "linear-gradient(135deg, #d6d3c8, #4a4a45)",
    jp: "静かな朝の儀式",
    kind: "brand",
    read: 6,
    section: "mindful-living",
    series: { name: "Quiet rituals", ordinal: 1 },
    slug: "quiet-rituals-slower-morning",
    sum: "On choosing one small thing — and letting it stay small.",
    tag: "morning",
    title: "The quiet rituals that shape a slower morning",
  },
  {
    author: "Sora M.",
    cat: "Nutrition",
    date: "May 16",
    id: "s02",
    imagePrompt:
      "an overhead flat lay of a colorful grain bowl with vegetables in five colors, rustic ceramic bowl, soft daylight",
    imageSeed: 402,
    img: "linear-gradient(135deg, #f0e1c3, #c2603a)",
    jp: "春の五色丼",
    kind: "brand",
    read: 4,
    section: "nutrition",
    slug: "spring-bowl-five-colors",
    sum: "How a handful of soaked grains became a habit.",
    tag: "recipe",
    title: "A spring bowl, in five colors",
  },
  {
    author: "A. Chen",
    cat: "Earth & Garden",
    date: "May 14",
    id: "s03",
    imagePrompt:
      "close-up of a potted basil plant in a terracotta pot on a windowsill, rich dark soil, soft natural light",
    imageSeed: 403,
    img: "linear-gradient(135deg, #d7c8a0, #5a5a3a)",
    jp: "土を読む",
    kind: "brand",
    read: 8,
    section: "earth-garden",
    slug: "reading-the-soil",
    sum: "Curling, yellow tips, and the patience of clay.",
    tag: "season",
    title: "Reading the soil — what your basil is telling you",
  },
  {
    author: "J. Park",
    cat: "Movement",
    date: "May 12",
    id: "s04",
    imagePrompt:
      "a tree-lined path at dusk after rain, soft golden streetlight, a lone figure walking away, calm atmospheric mood",
    imageSeed: 404,
    img: "linear-gradient(135deg, #e5cdbf, #c8261d)",
    jp: "夕食後の一歩",
    kind: "brand",
    read: 3,
    section: "movement",
    slug: "a-walk-after-dinner",
    sum: "The smallest practice that survived the year.",
    tag: "practice",
    title: "A walk, after dinner, in any weather",
  },
  {
    author: "Lin K.",
    cat: "Mindful Living",
    date: "May 10",
    id: "s05",
    imagePrompt:
      "an open handwritten paper journal with a fountain pen resting on a wooden desk, soft morning light, intimate still life",
    imageSeed: 405,
    img: "linear-gradient(135deg, #d8d8d0, #6a6a62)",
    jp: "手帳の余白",
    kind: "brand",
    read: 5,
    section: "mindful-living",
    series: { name: "Quiet rituals", ordinal: 2 },
    slug: "paper-journal-week-19",
    sum: "What I kept, what I crossed out, what I felt at 6am.",
    tag: "journal",
    title: "Notes from a paper journal, week 19",
  },
  {
    author: "Sora M.",
    cat: "Nutrition",
    date: "May 08",
    id: "s06",
    imagePrompt:
      "a tidy pantry shelf of glass jars filled with grains and spices, warm kitchen light, editorial food still life",
    imageSeed: 406,
    img: "linear-gradient(135deg, #e6d3b8, #8a6c40)",
    jp: "六つの常備品",
    kind: "brand",
    read: 6,
    section: "nutrition",
    slug: "six-pantry-items",
    sum: "On building flavor without buying more.",
    tag: "pantry",
    title: "Six pantry items I now refuse to be without",
  },
  // Section-fill stories (issue #96) — ~14 medium pieces (~400-700 words)
  // spread across all five sections so each has multiple published stories,
  // including a second multi-part series ("Walks worth keeping" in
  // Movement). Dates are intentionally earlier than the existing newest
  // (May 18 / s01) so the homepage hero anchor and the topics smoke
  // tests stay stable; bodies live in the seeder so the data package
  // stays focused on metadata.
  {
    author: "Lin K.",
    cat: "Mindful Living",
    date: "May 06",
    id: "s07",
    imagePrompt:
      "an empty sunlit corner room with one chair, off-white walls, pine floor, soft afternoon light, calm minimal interior, editorial photography",
    imageSeed: 407,
    img: "linear-gradient(135deg, #ece4d4, #6c685a)",
    jp: "一室、空のまま",
    kind: "brand",
    read: 5,
    section: "mindful-living",
    slug: "one-room-undecorated",
    sum: "On the kindness of an unfinished room — and the empty drawers it taught me to keep elsewhere.",
    tag: "morning",
    title: "Why I left one room undecorated",
  },
  {
    author: "Lin K.",
    cat: "Mindful Living",
    date: "May 04",
    id: "s08",
    imagePrompt:
      "a small stovetop kettle whistling on a gas hob, steam rising in soft morning light, two empty teacups beside it on a wooden counter, calm domestic still life",
    imageSeed: 408,
    img: "linear-gradient(135deg, #e8d8c2, #7a5a3c)",
    jp: "お湯を沸かす",
    kind: "brand",
    read: 4,
    section: "mindful-living",
    slug: "kettle-on-for-someone-else",
    sum: "A wide-open ritual — four patient minutes of expecting another person, without waiting for them.",
    tag: "morning",
    title: "On putting the kettle on for someone else",
  },
  {
    author: "Sora M.",
    cat: "Nutrition",
    date: "May 02",
    id: "s09",
    imagePrompt:
      "three open glass jars of brown rice rolled oats and pearl barley on a wooden pantry shelf, warm low light, editorial food still life",
    imageSeed: 409,
    img: "linear-gradient(135deg, #efdcb8, #8a6e3c)",
    jp: "食べきる穀物",
    kind: "brand",
    read: 4,
    section: "nutrition",
    slug: "wholegrains-i-actually-finish",
    sum: "On clearing out the good-intentions shelf and keeping the three bags that always empty.",
    tag: "pantry",
    title: "Wholegrains I actually finish",
  },
  {
    author: "Sora M.",
    cat: "Nutrition",
    date: "Apr 30",
    id: "s10",
    imagePrompt:
      "an overhead flat lay of three small breakfast bowls — rice with egg, oat porridge with grated apple, toast with butter — on a linen tablecloth, soft daylight, editorial food still life",
    imageSeed: 410,
    img: "linear-gradient(135deg, #f1e4cc, #b27a3a)",
    jp: "静かな朝食",
    kind: "brand",
    read: 5,
    section: "nutrition",
    slug: "three-slow-breakfasts",
    sum: "Rice and egg, oats and grated apple, toast and salt — small repeatable mornings that get me to lunch.",
    tag: "recipe",
    title: "Three slow breakfasts in a quiet week",
  },
  {
    author: "J. Park",
    cat: "Movement",
    date: "Apr 28",
    id: "s11",
    imagePrompt:
      "a quiet residential street on a spring morning, a small post office at the far corner, cherry trees lining the pavement, soft light, calm urban photograph",
    imageSeed: 411,
    img: "linear-gradient(135deg, #d8d3c2, #4a6058)",
    jp: "寄り道する",
    kind: "brand",
    read: 4,
    section: "movement",
    slug: "walking-to-the-post-office",
    sum: "On errand-shaped walks — the long route that survives where pure exercise quietly does not.",
    tag: "practice",
    title: "Walking to the post office on purpose",
  },
  {
    author: "J. Park",
    cat: "Movement",
    date: "Apr 26",
    id: "s12",
    imagePrompt:
      "a city bus pulling away from a quiet stop on a tree-lined avenue, late afternoon light, a single figure walking away from the camera with hands in pockets, calm urban street photograph",
    imageSeed: 412,
    img: "linear-gradient(135deg, #d6dcd0, #4a5e4a)",
    jp: "二駅の散歩",
    kind: "brand",
    read: 5,
    section: "movement",
    series: { name: "Walks worth keeping", ordinal: 1 },
    slug: "rule-of-two-stops",
    sum: "A small default — get off two stops early, walk the rest of the way — and what the unbussed minutes give back.",
    tag: "practice",
    title: "On the rule of two stops",
  },
  {
    author: "J. Park",
    cat: "Movement",
    date: "Apr 24",
    id: "s13",
    imagePrompt:
      "a person in a raincoat walking on a wet pavement under a grey overcast sky, mild drizzle, leaves on the ground, atmospheric calm street photograph",
    imageSeed: 413,
    img: "linear-gradient(135deg, #c8d4d4, #3a4a52)",
    jp: "天気と歩く",
    kind: "brand",
    read: 5,
    section: "movement",
    series: { name: "Walks worth keeping", ordinal: 2 },
    slug: "weather-argues-with-you",
    sum: "Part two of the two-stops rule — the soft arguments the weather makes, and the three minutes that decide the walk.",
    tag: "practice",
    title: "When the weather argues with you",
  },
  {
    author: "A. Chen",
    cat: "Earth & Garden",
    date: "Apr 22",
    id: "s14",
    imagePrompt:
      "a small apartment balcony with three terracotta pots of mint basil and rosemary, late afternoon sun, neutral railing, soft editorial photograph",
    imageSeed: 414,
    img: "linear-gradient(135deg, #d8d3a8, #4a5a32)",
    jp: "バルコニーの草",
    kind: "brand",
    read: 5,
    section: "earth-garden",
    slug: "balcony-herbs-real-needs",
    sum: "Sun, water, root — three honest numbers that finally let the basil go and made the mint enormous.",
    tag: "season",
    title: "What balcony herbs really need",
  },
  {
    author: "A. Chen",
    cat: "Earth & Garden",
    date: "Apr 20",
    id: "s15",
    imagePrompt:
      "a small front-yard herb garden the morning after rain, droplets on green leaves, scattered soil, soft overcast light, calm garden still life",
    imageSeed: 415,
    img: "linear-gradient(135deg, #c8d4c2, #3e5a4a)",
    jp: "雨と庭",
    kind: "brand",
    read: 4,
    section: "earth-garden",
    slug: "rain-rearranges-garden",
    sum: "The most thorough gardener I know is the rain — and the small politics of the corner it always shows me.",
    tag: "season",
    title: "How rain rearranges a small garden",
  },
  {
    author: "A. Chen",
    cat: "Earth & Garden",
    date: "Apr 18",
    id: "s16",
    imagePrompt:
      "a healthy potted pothos plant on a wooden desk by a window, trailing leaves, soft morning light, calm domestic still life",
    imageSeed: 416,
    img: "linear-gradient(135deg, #d6d3b8, #5a6a3a)",
    jp: "水のやりすぎ",
    kind: "brand",
    read: 4,
    section: "earth-garden",
    slug: "overwatering-apologising-plants",
    sum: "I have killed more plants by loving them than by ignoring them — and what the pothos and I worked out.",
    tag: "practice",
    title: "On overwatering, and apologising to plants",
  },
  {
    author: "Sora M.",
    cat: "Recipes",
    date: "Apr 16",
    id: "s17",
    imagePrompt:
      "a wide cast iron pan of golden toasted rice with a soft fried egg on top, scallions and sesame seeds, warm kitchen light, editorial food still life",
    imageSeed: 417,
    img: "linear-gradient(135deg, #e8c8a0, #a05a2a)",
    jp: "炒り米のごはん",
    kind: "brand",
    read: 4,
    section: "recipes",
    slug: "toasted-rice-whatever-around",
    sum: "Less a recipe, more a habit — fifteen minutes of patience built around a pan of cold rice.",
    tag: "recipe",
    title: "Toasted rice with whatever's around",
  },
  {
    author: "Sora M.",
    cat: "Recipes",
    date: "Apr 14",
    id: "s18",
    imagePrompt:
      "a small ceramic bowl of miso soup with tofu cubes and seaweed, wisp of steam, on a wooden table, warm low light, editorial food still life",
    imageSeed: 418,
    img: "linear-gradient(135deg, #efd5b8, #8a4a2a)",
    jp: "その日の味噌汁",
    kind: "brand",
    read: 4,
    section: "recipes",
    slug: "miso-soup-depends-on-day",
    sum: "Not one soup but a shape — and the only step I will not bend is taking the pot off the heat.",
    tag: "recipe",
    title: "A miso soup that depends on the day",
  },
  {
    author: "Sora M.",
    cat: "Recipes",
    date: "Apr 12",
    id: "s19",
    imagePrompt:
      "three small clear glass jars of refrigerator pickles — cucumber daikon and mixed vegetables — on a wooden shelf, soft kitchen light, editorial food still life",
    imageSeed: 419,
    img: "linear-gradient(135deg, #e0d4b2, #6a8048)",
    jp: "三つの漬物",
    kind: "brand",
    read: 5,
    section: "recipes",
    slug: "simplest-pickle-three-jars",
    sum: "Half a cup of vinegar, half a cup of water, two teaspoons of sugar, a teaspoon of salt — the whole technique.",
    tag: "pantry",
    title: "The simplest pickle, in three jars",
  },
  // Flagship long reads (issue #95) — four editorial anchors, including
  // the 3-part "House with seasons" series. Bodies live in STORY_BODIES
  // as rich Tiptap docs with headings, pull-quotes, and two figures each.
  {
    author: "Lin K.",
    cat: "Mindful Living",
    date: "Apr 08",
    id: "s21",
    imagePrompt:
      "a calm apartment room in early spring with open windows, linen curtains moving in soft air, a low wooden table with tea and notebooks, muted green view outside",
    imageSeed: 421,
    img: "linear-gradient(135deg, #e8dfcf, #5f6d5f)",
    jp: "季節の家・窓を開ける",
    kind: "brand",
    read: 7,
    section: "mindful-living",
    series: { name: "House with seasons", ordinal: 1 },
    slug: "house-with-seasons-opening-windows",
    sum: "Part one of a slower-home series — how spring begins with airing the room before improving it.",
    tag: "seasonal",
    title: "The house with seasons: opening the windows",
  },
  {
    author: "Sora M.",
    cat: "Nutrition",
    date: "Apr 06",
    id: "s22",
    imagePrompt:
      "a summer kitchen counter with a clay water pitcher, sliced stone fruit, tomatoes in a shallow bowl, folded towel, warm late afternoon daylight",
    imageSeed: 422,
    img: "linear-gradient(135deg, #f0dfbf, #b06f3f)",
    jp: "季節の家・夏の台所",
    kind: "brand",
    read: 7,
    section: "nutrition",
    series: { name: "House with seasons", ordinal: 2 },
    slug: "house-with-seasons-summer-counter",
    sum: "Part two — a kitchen counter arranged for heat, water, fruit, and dinners that do not ask too much.",
    tag: "seasonal",
    title: "The house with seasons: the summer counter",
  },
  {
    author: "Lin K.",
    cat: "Recipes",
    date: "Apr 04",
    id: "s23",
    imagePrompt:
      "a winter dining table at dusk with a pot of soup, small bowls, amber lamp light, wool blanket on a chair, quiet warm domestic scene",
    imageSeed: 423,
    img: "linear-gradient(135deg, #eadac8, #5a463f)",
    jp: "季節の家・冬の食卓",
    kind: "brand",
    read: 8,
    section: "recipes",
    series: { name: "House with seasons", ordinal: 3 },
    slug: "house-with-seasons-winter-table",
    sum: "Part three — soup, lamplight, repair, and the room that gathers everyone close without performing warmth.",
    tag: "seasonal",
    title: "The house with seasons: the winter table",
  },
  {
    author: "A. Chen",
    cat: "Earth & Garden",
    date: "Apr 02",
    id: "s24",
    imagePrompt:
      "a small balcony compost bin beside terracotta herb pots, dried leaves, citrus peels in a bowl, city apartment railing, soft overcast morning",
    imageSeed: 424,
    img: "linear-gradient(135deg, #d9d2a8, #4f6339)",
    jp: "小さなベランダの堆肥ノート",
    kind: "brand",
    read: 8,
    section: "earth-garden",
    slug: "compost-notes-small-balcony",
    sum: "A long look at scraps, soil, smell, and the patience of making waste useful at apartment scale.",
    tag: "practice",
    title: "Compost notes from a small balcony",
  },
  {
    author: "Lin K.",
    cat: "Recipes",
    date: "Apr 10",
    id: "s20",
    imagePrompt:
      "a small ceramic bowl of plain rice porridge with a soft-boiled egg on top, ginger and scallion, soft kitchen light, calm food still life",
    imageSeed: 420,
    img: "linear-gradient(135deg, #ece4d0, #8a6c40)",
    jp: "疲れた日のお粥",
    kind: "brand",
    read: 5,
    section: "recipes",
    slug: "rice-porridge-bad-day",
    sum: "A small bag of rice and ten times the water — a quiet bad-day shelf the kitchen learned to keep.",
    tag: "recipe",
    title: "Rice porridge when the day asked too much",
  },

  // Editorial expansion — ten additional evergreen pieces so the public
  // library feels like an active magazine rather than a sparse demo.
  {
    author: "Sora M.",
    cat: "Nutrition",
    date: "Mar 30",
    id: "s25",
    imagePrompt:
      "a folded handwritten grocery list beside mushrooms greens citrus and a paper bag on a kitchen table, rainy window light, editorial still life",
    imageSeed: 425,
    img: "linear-gradient(135deg, #ead8b8, #6f6a42)",
    jp: "雨の週の買い物リスト",
    kind: "brand",
    read: 6,
    section: "nutrition",
    slug: "market-list-for-a-rainy-week",
    sum: "Seven flexible ingredients that can become soup, toast, bowls, or a quiet dinner without another errand.",
    tag: "pantry",
    title: "A market list for a rainy week",
  },
  {
    author: "Lin K.",
    cat: "Mindful Living",
    date: "Mar 28",
    id: "s26",
    imagePrompt:
      "a tidy wooden desk with one notebook, a ceramic cup, a small plant, afternoon light through linen curtains, calm editorial photograph",
    imageSeed: 426,
    img: "linear-gradient(135deg, #e4dfd2, #5f6260)",
    jp: "午後前の机リセット",
    kind: "brand",
    read: 5,
    section: "mindful-living",
    slug: "desk-reset-before-afternoon",
    sum: "A small practice for clearing the work surface without pretending the whole life is organized.",
    tag: "journal",
    title: "The five-minute desk reset before afternoon",
  },
  {
    author: "J. Park",
    cat: "Movement",
    date: "Mar 26",
    id: "s27",
    imagePrompt:
      "a compact apartment kitchen with morning light, a person stretching one arm against the counter, calm domestic editorial photograph",
    imageSeed: 427,
    img: "linear-gradient(135deg, #d8ddd2, #53624f)",
    jp: "小さな台所のストレッチ",
    kind: "brand",
    read: 4,
    section: "movement",
    slug: "stretches-for-small-kitchens",
    sum: "Three practical movements that fit between the kettle, the sink, and the minute before dinner.",
    tag: "practice",
    title: "Stretches for small kitchens",
  },
  {
    author: "A. Chen",
    cat: "Earth & Garden",
    date: "Mar 24",
    id: "s28",
    imagePrompt:
      "a small seed tray with tiny green sprouts on a bright apartment windowsill, handwritten labels, soft spring light, macro editorial photograph",
    imageSeed: 428,
    img: "linear-gradient(135deg, #d7d8b8, #4e6840)",
    jp: "窓辺の種まき",
    kind: "brand",
    read: 6,
    section: "earth-garden",
    slug: "seed-tray-on-the-windowsill",
    sum: "How ten cells of soil made spring visible before anything outside agreed to bloom.",
    tag: "season",
    title: "A seed tray on the windowsill",
  },
  {
    author: "Sora M.",
    cat: "Recipes",
    date: "Mar 22",
    id: "s29",
    imagePrompt:
      "a steaming bowl of clear brothy noodles with market greens mushrooms and herbs on a wooden table, warm kitchen light, editorial food photograph",
    imageSeed: 429,
    img: "linear-gradient(135deg, #ecd0b2, #7b3f2f)",
    jp: "市場帰りの汁麺",
    kind: "brand",
    read: 5,
    section: "recipes",
    slug: "brothy-noodles-after-market",
    sum: "A flexible bowl built from greens, broth, noodles, and the one thing you bought because it smelled good.",
    tag: "recipe",
    title: "Brothy noodles after the market",
  },
  {
    author: "Lin K.",
    cat: "Mindful Living",
    date: "Mar 20",
    id: "s30",
    imagePrompt:
      "a library card, three borrowed books, and a receipt on a quiet reading table near a window, soft natural light, editorial still life",
    imageSeed: 430,
    img: "linear-gradient(135deg, #dcd8cc, #4f4a42)",
    jp: "季節の図書カード",
    kind: "brand",
    read: 6,
    section: "mindful-living",
    slug: "library-card-as-a-seasonal-tool",
    sum: "Borrowing less, returning sooner, and letting the public shelf choose part of the month.",
    tag: "journal",
    title: "The library card as a seasonal tool",
  },
  {
    author: "J. Park",
    cat: "Movement",
    date: "Mar 18",
    id: "s31",
    imagePrompt:
      "an old apartment stairwell with soft daylight, grocery bag on a landing, quiet urban domestic atmosphere, editorial photograph",
    imageSeed: 431,
    img: "linear-gradient(135deg, #d4d7d0, #4b5658)",
    jp: "運動と呼ばない階段",
    kind: "brand",
    read: 4,
    section: "movement",
    slug: "stairs-instead-of-a-workout",
    sum: "On choosing useful exertion — four floors, one bag of groceries, and no performance metrics.",
    tag: "practice",
    title: "Taking the stairs instead of calling it a workout",
  },
  {
    author: "A. Chen",
    cat: "Earth & Garden",
    date: "Mar 16",
    id: "s32",
    imagePrompt:
      "a balcony planter with tomatoes basil marigolds and leafy greens growing together, handwritten plant markers, bright morning light, editorial garden photograph",
    imageSeed: 432,
    img: "linear-gradient(135deg, #d5d7aa, #466936)",
    jp: "せっかちな人の混植",
    kind: "brand",
    read: 6,
    section: "earth-garden",
    slug: "companion-planting-for-impatient-people",
    sum: "A practical balcony map: basil with tomatoes, flowers with greens, and enough distance to prevent drama.",
    tag: "practice",
    title: "Companion planting for impatient people",
  },
  {
    author: "Sora M.",
    cat: "Recipes",
    date: "Mar 14",
    id: "s33",
    imagePrompt:
      "small freezer containers of cooked beans labeled by hand beside a bowl of brothy beans with herbs, warm kitchen light, editorial food still life",
    imageSeed: 433,
    img: "linear-gradient(135deg, #ead6bb, #74503a)",
    jp: "冷凍庫で待つ豆",
    kind: "brand",
    read: 5,
    section: "recipes",
    slug: "beans-that-wait-in-the-freezer",
    sum: "One pot of beans, four future dinners, and the relief of finding care already cooked.",
    tag: "pantry",
    title: "Beans that wait in the freezer",
  },
  {
    author: "A. Chen",
    cat: "Earth & Garden",
    date: "Mar 12",
    id: "s34",
    imagePrompt:
      "a small shared apartment courtyard at golden hour with potted plants, watering cans, bicycles, and warm windows, calm editorial photograph",
    imageSeed: 434,
    img: "linear-gradient(135deg, #d8d0b2, #425f45)",
    jp: "中庭の夕方の光",
    kind: "brand",
    read: 7,
    section: "earth-garden",
    slug: "evening-light-in-the-shared-courtyard",
    sum: "What a building learns when neighbors water plants at the same hour without arranging to meet.",
    tag: "season",
    title: "Evening light in the shared courtyard",
  },
];

export type SocialKind = "submission" | "repost" | "remix";

export interface Social {
  date: string;
  id: string;
  imagePrompt: string;
  imageSeed: number;
  img: string;
  kind: SocialKind;
  slug: string;
  src: string;
  /**
   * Optional id of the member who submitted this reader item (issue #87).
   * Used by reader profiles (#103) and the community reward pipeline (#104)
   * to attribute submissions/reposts/remixes back to a real member.
   */
  submittedBy?: string;
  tag: string;
  title: string;
}

export const SOCIAL: Social[] = [
  {
    date: "2d",
    id: "r01",
    imagePrompt:
      "a warm bowl of golden turmeric porridge topped with seeds and herbs, cozy home kitchen, soft light",
    imageSeed: 501,
    img: "linear-gradient(135deg, #f3d6a8, #c87a3a)",
    kind: "submission",
    slug: "turmeric-porridge",
    src: "@maya.cooks",
    submittedBy: "m_5102",
    tag: "reader",
    title: "Reader recipe: turmeric porridge, my mother's way",
  },
  {
    date: "3d",
    id: "r02",
    imagePrompt:
      "a small lush pop-up garden behind a stationery shop in the city, potted green plants, charming urban corner",
    imageSeed: 502,
    img: "linear-gradient(135deg, #c8d8c4, #4a6b48)",
    kind: "repost",
    slug: "pop-up-garden",
    src: "Instagram · @leaf",
    submittedBy: "m_6033",
    tag: "spotted",
    title: "A pop-up garden in the city, behind a stationery shop",
  },
  {
    date: "5d",
    id: "r03",
    imagePrompt:
      "a collage of handwritten field notes and pressed leaves on textured paper, soft daylight, editorial flat lay",
    imageSeed: 503,
    img: "linear-gradient(135deg, #e9c4d0, #9a4a68)",
    kind: "remix",
    slug: "field-notes-remix",
    src: "Verda × @studioh",
    submittedBy: "m_7188",
    tag: "remix",
    title: "Field notes — a remix of three reader essays",
  },
  // Reader-section fill (issue #97) — 12 net-new reader items so the
  // /readers listing and homepage sidebar look populated on first load.
  // Distribution (15 total): 6 submissions, 5 reposts, 4 remixes. Each
  // item's `submittedBy` maps to a member id seeded by the web seeder
  // (see apps/web/app/lib/seed.ts); reposts and remixes carry the
  // attribution fields the public reader detail surfaces.
  {
    date: "6d",
    id: "r04",
    imagePrompt:
      "a neatly packed wooden bento box of small portions of rice tamagoyaki and pickled vegetables on a train tray table, soft window light, calm food still life",
    imageSeed: 504,
    img: "linear-gradient(135deg, #f1dec0, #a07a3a)",
    kind: "submission",
    slug: "small-bento-long-train",
    src: "@sora.bento",
    submittedBy: "m_5102",
    tag: "reader",
    title: "A small bento on a long train",
  },
  {
    date: "7d",
    id: "r05",
    imagePrompt:
      "three small clear glass jars of refrigerator pickles on a sunny windowsill, soft daylight, calm domestic still life",
    imageSeed: 505,
    img: "linear-gradient(135deg, #e8e0c8, #6c8048)",
    kind: "submission",
    slug: "three-pickles-before-may",
    src: "@daikon.diary",
    submittedBy: "m_8201",
    tag: "reader",
    title: "Three pickles before May",
  },
  {
    date: "8d",
    id: "r06",
    imagePrompt:
      "a slow stream of water from a kitchen tap into a small ceramic bowl, soft window light, calm minimal photograph",
    imageSeed: 506,
    img: "linear-gradient(135deg, #d8dcd8, #4a6068)",
    kind: "submission",
    slug: "slow-water-from-the-tap",
    src: "@paper.fold",
    submittedBy: "m_8334",
    tag: "reader",
    title: "Slow water from the tap, on Sunday",
  },
  {
    date: "9d",
    id: "r07",
    imagePrompt:
      "a small clay pot of toasted rice porridge with scallions and sesame on a wooden table, soft kitchen light, calm food still life",
    imageSeed: 507,
    img: "linear-gradient(135deg, #efe1c0, #8a5a2a)",
    kind: "submission",
    slug: "what-grandmother-does-with-stale-rice",
    src: "@mochi.kitchen",
    submittedBy: "m_6033",
    tag: "reader",
    title: "What my grandmother does with stale rice",
  },
  {
    date: "10d",
    id: "r08",
    imagePrompt:
      "a small handwritten note pinned to a wooden apartment door with a thumbtack, soft hallway light, calm domestic still life",
    imageSeed: 508,
    img: "linear-gradient(135deg, #ece4d2, #6a5a3a)",
    kind: "submission",
    slug: "unanswered-note-pinned-to-the-door",
    src: "@still.life.tw",
    submittedBy: "m_8651",
    tag: "reader",
    title: "An unanswered note pinned to the door",
  },
  {
    date: "11d",
    id: "r09",
    imagePrompt:
      "a folded linen tea towel hanging on a wooden rack by a sunlit window, soft summer light, calm domestic still life",
    imageSeed: 509,
    img: "linear-gradient(135deg, #e0e6e2, #5a6a62)",
    kind: "repost",
    slug: "handwashed-tea-towel-in-summer",
    src: "Instagram · @hana.tea",
    submittedBy: "m_7188",
    tag: "spotted",
    title: "A handwashed tea towel, photographed in summer",
  },
  {
    date: "12d",
    id: "r10",
    imagePrompt:
      "an outdoor street scene with two older men playing chess at a small table beside a noodle stand, late afternoon light, candid urban photograph",
    imageSeed: 510,
    img: "linear-gradient(135deg, #e6d8b8, #6a4a2a)",
    kind: "repost",
    slug: "lunch-at-the-chess-corner",
    src: "Twitter · @kenji.markets",
    submittedBy: "m_8492",
    tag: "spotted",
    title: "Lunch at the chess corner",
  },
  {
    date: "13d",
    id: "r11",
    imagePrompt:
      "a healthy potted pothos plant on a small apartment balcony beside a wicker chair, soft afternoon sun, calm domestic still life",
    imageSeed: 511,
    img: "linear-gradient(135deg, #d6dcc8, #3a5a3a)",
    kind: "repost",
    slug: "readers-plant-three-years-on",
    src: "Instagram · @small.balcony",
    submittedBy: "m_8728",
    tag: "spotted",
    title: "A reader's plant, three years on",
  },
  {
    date: "14d",
    id: "r12",
    imagePrompt:
      "a steaming bowl of shoyu ramen with a soft-boiled egg and scallion on a wooden counter at a small noodle shop, warm low light, candid food photograph",
    imageSeed: 512,
    img: "linear-gradient(135deg, #efd6c0, #8a3a2a)",
    kind: "repost",
    slug: "late-night-ramen-single-egg",
    src: "Instagram · @noodle.house",
    submittedBy: "m_8910",
    tag: "spotted",
    title: "Late-night ramen with a single egg",
  },
  {
    date: "15d",
    id: "r13",
    imagePrompt:
      "rainwater pooling on city pavement during a thunderstorm at dusk, distant streetlight glow, atmospheric calm urban photograph",
    imageSeed: 513,
    img: "linear-gradient(135deg, #c8d2dc, #2a3a52)",
    kind: "remix",
    slug: "four-readers-same-thunderstorm",
    src: "Verda × @yuki.walks",
    submittedBy: "m_8849",
    tag: "remix",
    title: "Four readers on the same thunderstorm",
  },
  {
    date: "16d",
    id: "r14",
    imagePrompt:
      "a flat lay of six handwritten recipe cards beside small jars of pickles on a wooden table, soft daylight, editorial food photograph",
    imageSeed: 514,
    img: "linear-gradient(135deg, #e0d4ba, #6a4a2a)",
    kind: "remix",
    slug: "six-pickles-six-handwritings",
    src: "Verda × @aiko.studio",
    submittedBy: "m_8201",
    tag: "remix",
    title: "Six pickles, in six handwritings",
  },
  {
    date: "17d",
    id: "r15",
    imagePrompt:
      "an overhead flat lay of three different kettles on a wooden counter beside small ceramic teacups, soft daylight, calm editorial photograph",
    imageSeed: 515,
    img: "linear-gradient(135deg, #e6d8c8, #6c5a4a)",
    kind: "remix",
    slug: "what-the-kettle-taught-us",
    src: "Verda × @ren.notes",
    submittedBy: "m_8334",
    tag: "remix",
    title: "What the kettle taught us — a community piece",
  },
];

export const CATEGORIES = [
  "All",
  "Mindful Living",
  "Nutrition",
  "Movement",
  "Earth & Garden",
  "Recipes",
];

export const COLLECTED = ["s01", "s03", "s05"];

export interface GrowthLevel {
  current?: boolean;
  done: boolean;
  jp: string;
  n: number;
  name: string;
  threshold: number;
}

export const GROWTH_LEVELS: GrowthLevel[] = [
  { done: true, jp: "種", n: 1, name: "Seed", threshold: 0 },
  { current: true, done: true, jp: "芽", n: 2, name: "Sprout", threshold: 50 },
  { done: false, jp: "花", n: 3, name: "Bloom", threshold: 150 },
  { done: false, jp: "結実", n: 4, name: "Fully grown", threshold: 300 },
];

export interface LedgerEntry {
  amt: string;
  when: string;
  why: string;
}

export const LEDGER: LedgerEntry[] = [
  { amt: "+10", when: "today · 14:08", why: "Read · Letters to a slower year" },
  { amt: "+5", when: "today · 09:02", why: "Daily check-in" },
  { amt: "+2", when: "yesterday", why: "Saved · Reading the soil" },
  { amt: "+10", when: "May 16", why: "Read · A spring bowl in 5 colors" },
  { amt: "+5", when: "May 16", why: "Daily check-in" },
];

/** Current growth state, shared by the Home teaser, Grow page and Collection. */
export const GROWTH = {
  level: 2,
  nextName: "Bloom",
  nextThreshold: 150,
  nutrients: 87,
};

/** The logged-in member (Collection profile + CMS member admin sample). */
export const MEMBER = {
  email: "mira.t@example.com",
  initial: "M",
  joined: "Joined March 2024",
  jp: "田中ミラ",
  level: 2,
  memberId: "m_4421",
  name: "Mira Tanaka",
  nutrients: 87,
  read: 14,
  redeemed: 0,
  saved: 3,
};

/**
 * Badge catalog (issue #93).
 *
 * Each badge has a stable id, a display name, a JP label, an icon glyph,
 * and a `criteria` description for the locked-state UI. The runtime
 * predicate that decides whether a badge is earned lives in
 * `apps/web/app/lib/badges.ts` so the catalog stays free of Dexie
 * imports and can be exported from this data package.
 */
export type BadgeId =
  | "first_read"
  | "reader_10"
  | "reader_25"
  | "first_bloom"
  | "first_submission"
  | "commenter";

export interface Badge {
  /** Short marketing-style criteria copy for the locked card. */
  criteria: string;
  /** Editorial description shown on the earned card. */
  description: string;
  /** Single-glyph icon. Themed to match the site's plant/leaf voice. */
  icon: string;
  id: BadgeId;
  jp: string;
  name: string;
}

export const BADGE_CATALOG: Badge[] = [
  {
    criteria: "Finish one story",
    description: "Finished your first Verda story.",
    icon: "📖",
    id: "first_read",
    jp: "初読",
    name: "First read",
  },
  {
    criteria: "Finish 10 stories",
    description: "Ten stories read — you've found a rhythm.",
    icon: "🌿",
    id: "reader_10",
    jp: "読み手",
    name: "Steady reader",
  },
  {
    criteria: "Finish 25 stories",
    description: "Twenty-five stories read — quiet, consistent practice.",
    icon: "🌳",
    id: "reader_25",
    jp: "愛読者",
    name: "Devoted reader",
  },
  {
    criteria: "Reach Bloom (Lv 03) on any plant",
    description: "A seedling reached the Bloom level for the first time.",
    icon: "🌸",
    id: "first_bloom",
    jp: "初開花",
    name: "First bloom",
  },
  // Community badges (issue #105). Awarded automatically when the
  // member's first approved submission is published or their first
  // comment is posted; the runtime predicate lives in
  // `apps/web/app/lib/badges.ts`. The catalog stays free of Dexie
  // imports so it can ship from the data package.
  {
    criteria: "Have one submission approved",
    description:
      "A reader submission was approved and published — your voice on the page.",
    icon: "✍️",
    id: "first_submission",
    jp: "初投稿",
    name: "First submission",
  },
  {
    criteria: "Post one comment",
    description: "Posted a comment on a story — joined the conversation.",
    icon: "💬",
    id: "commenter",
    jp: "コメンター",
    name: "Commenter",
  },
];
