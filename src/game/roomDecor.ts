/**
 * Room Customization Catalog: 4 HD Room Theme categories (Wall, Floor, Rug, Sky)
 * plus 24 toggleable composite 3D Room Accessories — each with 3 selectable variant options!
 */

export type RoomWallId = 'blush' | 'sakura' | 'midnight' | 'mint' | 'tartan';
export type RoomFloorId = 'oak' | 'ash' | 'walnut' | 'marble';
export type RoomRugId = 'pastel' | 'snowflake' | 'checker' | 'royal';
export type RoomSkyId = 'sunny' | 'sunset' | 'aurora' | 'night';

export type RoomDecorCategory = 'all' | 'holiday' | 'furniture' | 'props' | 'wall';

export type RoomDecorId =
  | 'christmasTree'
  | 'fireplace'
  | 'catBed'
  | 'giftPile'
  | 'lightArch'
  | 'beanbag'
  | 'arcade'
  | 'recordPlayer'
  | 'snowman'
  | 'plushie'
  | 'cushions'
  | 'teaSet'
  | 'candles'
  | 'bookcase'
  | 'vase'
  | 'globeLamp'
  | 'wallClock'
  | 'garland'
  | 'neonSign'
  | 'dreamcatcher'
  | 'fairyLights'
  | 'windowWreath'
  | 'cloudMobile'
  | 'hangingPlant'
  | 'nutcracker'
  | 'snowglobe'
  | 'hearthRug'
  | 'pcBattlestation';

export interface RoomDecorVariant {
  label: string;
  swatch: string;
  accent: string;
}

export interface RoomDecorDef {
  id: RoomDecorId;
  label: string;
  category: Exclude<RoomDecorCategory, 'all'>;
  cost: number;
  variants: [RoomDecorVariant, RoomDecorVariant, RoomDecorVariant];
  defaultOn?: boolean;
}

export interface RoomThemeOption<T extends string> {
  id: T;
  label: string;
  swatch: string;
  cost: number;
}

export interface RoomState {
  wall: RoomWallId;
  floor: RoomFloorId;
  rug: RoomRugId;
  sky: RoomSkyId;
  unlockedThemes: string[];
  activeDecor: Partial<Record<RoomDecorId, boolean>>;
  decorVariants: Partial<Record<RoomDecorId, number>>;
  unlockedDecor: RoomDecorId[];
}

export const ROOM_WALLS: RoomThemeOption<RoomWallId>[] = [
  { id: 'blush', label: 'Blush Linen', swatch: '#f3e2ec', cost: 0 },
  { id: 'sakura', label: 'Sakura Silk', swatch: '#f8cfe2', cost: 20 },
  { id: 'mint', label: 'Mint Cream', swatch: '#d5eee5', cost: 25 },
  { id: 'tartan', label: 'Festive Plaid', swatch: '#e8ced6', cost: 35 },
  { id: 'midnight', label: 'Velvet Dusk', swatch: '#4a436e', cost: 50 },
];

export const ROOM_FLOORS: RoomThemeOption<RoomFloorId>[] = [
  { id: 'oak', label: 'Honey Oak', swatch: '#cfa67e', cost: 0 },
  { id: 'ash', label: 'Nordic Ash', swatch: '#dcd1c2', cost: 25 },
  { id: 'walnut', label: 'Dark Walnut', swatch: '#7d5b46', cost: 35 },
  { id: 'marble', label: 'Ivory Marble', swatch: '#ece7ef', cost: 55 },
];

export const ROOM_RUGS: RoomThemeOption<RoomRugId>[] = [
  { id: 'pastel', label: 'Braided Pastel', swatch: '#edb6d0', cost: 0 },
  { id: 'snowflake', label: 'Holiday Snow', swatch: '#cfe5f7', cost: 20 },
  { id: 'checker', label: 'Cozy Checker', swatch: '#f5dbe8', cost: 30 },
  { id: 'royal', label: 'Starlight Royal', swatch: '#7f6ab8', cost: 45 },
];

export const ROOM_SKIES: RoomThemeOption<RoomSkyId>[] = [
  { id: 'sunny', label: 'Sunny Meadow', swatch: '#86c2f5', cost: 0 },
  { id: 'sunset', label: 'Peach Sunset', swatch: '#f7a898', cost: 20 },
  { id: 'aurora', label: 'Winter Aurora', swatch: '#7ed9c8', cost: 40 },
  { id: 'night', label: 'Starry Night', swatch: '#323466', cost: 45 },
];

export const ROOM_DECOR_ITEMS: RoomDecorDef[] = [
  // --- Holiday (8) ---
  {
    id: 'christmasTree',
    label: 'Christmas Tree',
    category: 'holiday',
    cost: 45,
    variants: [
      { label: 'Classic Red', swatch: '#2e8a57', accent: '#e63956' },
      { label: 'Frost Ice', swatch: '#78b4db', accent: '#f2f7ff' },
      { label: 'Sakura Gold', swatch: '#f2a5cb', accent: '#ffd24c' },
    ],
  },
  {
    id: 'giftPile',
    label: 'Gift Pile',
    category: 'holiday',
    cost: 25,
    variants: [
      { label: 'Classic', swatch: '#e63956', accent: '#ffd24c' },
      { label: 'Pastel', swatch: '#f5b0d4', accent: '#9b8ee0' },
      { label: 'Gold Luxe', swatch: '#f2c14e', accent: '#3d2c4d' },
    ],
  },
  {
    id: 'fireplace',
    label: 'Cozy Fireplace',
    category: 'holiday',
    cost: 40,
    variants: [
      { label: 'Red Brick', swatch: '#b85a4b', accent: '#ff9638' },
      { label: 'Cream Marble', swatch: '#ede7e1', accent: '#e6c178' },
      { label: 'Dark Slate', swatch: '#4a4e61', accent: '#ffaa52' },
    ],
  },
  {
    id: 'snowman',
    label: 'Snowman Buddy',
    category: 'holiday',
    cost: 30,
    variants: [
      { label: 'Crimson Scarf', swatch: '#f4f8ff', accent: '#e63956' },
      { label: 'Cobalt Scarf', swatch: '#f4f8ff', accent: '#58b4eb' },
      { label: 'Sakura Scarf', swatch: '#fff5fa', accent: '#f27eb6' },
    ],
  },
  {
    id: 'garland',
    label: 'Wall Garland',
    category: 'holiday',
    cost: 28,
    variants: [
      { label: 'Holly Pine', swatch: '#2e8a57', accent: '#ff6b7d' },
      { label: 'Sakura', swatch: '#f29cc9', accent: '#fff4d1' },
      { label: 'Gold Star', swatch: '#ffd166', accent: '#ffefba' },
    ],
  },
  {
    id: 'windowWreath',
    label: 'Window Wreath',
    category: 'holiday',
    cost: 32,
    variants: [
      { label: 'Classic Red', swatch: '#2d824f', accent: '#e63956' },
      { label: 'Frosted', swatch: '#a8cbe0', accent: '#ffffff' },
      { label: 'Gilded', swatch: '#358c5d', accent: '#ffd24c' },
    ],
  },
  {
    id: 'fairyLights',
    label: 'Fairy Lights',
    category: 'wall',
    cost: 30,
    variants: [
      { label: 'Warm Gold', swatch: '#ffe699', accent: '#ffbe4f' },
      { label: 'Rainbow', swatch: '#ff8ec7', accent: '#7ce0ff' },
      { label: 'Frost Ice', swatch: '#bfe6ff', accent: '#ffffff' },
    ],
  },
  {
    id: 'candles',
    label: 'Candle Trio',
    category: 'props',
    cost: 22,
    variants: [
      { label: 'Vanilla', swatch: '#fff5e6', accent: '#ffae42' },
      { label: 'Rose', swatch: '#f7bdd6', accent: '#ffaa55' },
      { label: 'Pine', swatch: '#8fd1ab', accent: '#ffd266' },
    ],
  },
  // --- Furniture (6) ---
  {
    id: 'catBed',
    label: 'Plush Pet Bed',
    category: 'furniture',
    cost: 20,
    variants: [
      { label: 'Sakura', swatch: '#f7b3d6', accent: '#ffffff' },
      { label: 'Lavender', swatch: '#c4b3ed', accent: '#fff8fd' },
      { label: 'Mint', swatch: '#9be0ca', accent: '#ffffff' },
    ],
  },
  {
    id: 'beanbag',
    label: 'Beanbag Chair',
    category: 'furniture',
    cost: 28,
    variants: [
      { label: 'Peach', swatch: '#ffbfa0', accent: '#ffe1d1' },
      { label: 'Lilac', swatch: '#c8b6f2', accent: '#ede6ff' },
      { label: 'Matcha', swatch: '#a3d9a5', accent: '#daf5db' },
    ],
  },
  {
    id: 'arcade',
    label: 'Arcade Cabinet',
    category: 'furniture',
    cost: 60,
    variants: [
      { label: 'Doro Pink', swatch: '#f282b8', accent: '#80e5ff' },
      { label: 'Cyber Violet', swatch: '#7158b8', accent: '#ff70c8' },
      { label: 'Retro Mint', swatch: '#6bc4a8', accent: '#ffd45e' },
    ],
  },
  {
    id: 'recordPlayer',
    label: 'Record Player',
    category: 'furniture',
    cost: 42,
    variants: [
      { label: 'Walnut', swatch: '#9e6f52', accent: '#2b2433' },
      { label: 'Cream', swatch: '#f2e8df', accent: '#f28fb8' },
      { label: 'Rosewood', swatch: '#a6596d', accent: '#ffd27d' },
    ],
  },
  {
    id: 'bookcase',
    label: 'Tall Bookcase',
    category: 'furniture',
    cost: 36,
    variants: [
      { label: 'Honey Oak', swatch: '#c99f77', accent: '#9b8ee0' },
      { label: 'Cloud White', swatch: '#f7f2f8', accent: '#f29cc9' },
      { label: 'Dark Walnut', swatch: '#70503c', accent: '#82d1b8' },
    ],
  },
  {
    id: 'cushions',
    label: 'Floor Cushions',
    category: 'furniture',
    cost: 18,
    variants: [
      { label: 'Berry', swatch: '#e87ca8', accent: '#9b8ee0' },
      { label: 'Sunset', swatch: '#ffaa70', accent: '#ffd86e' },
      { label: 'Matcha', swatch: '#84cc99', accent: '#fff4d4' },
    ],
  },
  // --- Corner & Table Props (5) ---
  {
    id: 'plushie',
    label: 'Bunny Plushie',
    category: 'props',
    cost: 24,
    variants: [
      { label: 'Cream Bear', swatch: '#f7e5cf', accent: '#e089a4' },
      { label: 'Pink Bunny', swatch: '#f9bad9', accent: '#ffffff' },
      { label: 'Cocoa Bear', swatch: '#9e7054', accent: '#ffcf6b' },
    ],
  },
  {
    id: 'teaSet',
    label: 'Tea Set Tray',
    category: 'props',
    cost: 20,
    variants: [
      { label: 'Porcelain', swatch: '#f4f6fc', accent: '#79b8f2' },
      { label: 'Sakura', swatch: '#ffd9e8', accent: '#e8689d' },
      { label: 'Gold Trim', swatch: '#fff8e6', accent: '#e6b84c' },
    ],
  },
  {
    id: 'vase',
    label: 'Flower Vase',
    category: 'props',
    cost: 18,
    variants: [
      { label: 'Roses', swatch: '#fff5f7', accent: '#e84870' },
      { label: 'Tulips', swatch: '#ede6ff', accent: '#ff9642' },
      { label: 'Sakura', swatch: '#f2dae8', accent: '#f7a6cf' },
    ],
  },
  {
    id: 'globeLamp',
    label: 'Globe Lamp',
    category: 'props',
    cost: 26,
    variants: [
      { label: 'Warm Amber', swatch: '#ffe3a8', accent: '#d9b15f' },
      { label: 'Rose Quartz', swatch: '#ffc4df', accent: '#e6c178' },
      { label: 'Moon White', swatch: '#f2f6ff', accent: '#99a8c7' },
    ],
  },
  {
    id: 'lightArch',
    label: 'Light Canopy',
    category: 'holiday',
    cost: 38,
    variants: [
      { label: 'Warm Gold', swatch: '#ffe299', accent: '#f5b856' },
      { label: 'Pastel', swatch: '#ffb8e0', accent: '#b8d8ff' },
      { label: 'Aurora', swatch: '#7df5da', accent: '#b599ff' },
    ],
  },
  // --- Wall & Ceiling (5) ---
  {
    id: 'wallClock',
    label: 'Wall Clock',
    category: 'wall',
    cost: 20,
    variants: [
      { label: 'Pastel Wood', swatch: '#d6b08a', accent: '#fffafd' },
      { label: 'Gold Rim', swatch: '#e6c178', accent: '#fff8f0' },
      { label: 'Cat Lavender', swatch: '#9b8ee0', accent: '#fbd5e8' },
    ],
  },
  {
    id: 'neonSign',
    label: 'Neon Sign',
    category: 'wall',
    cost: 55,
    variants: [
      { label: 'Hot Pink', swatch: '#ff5eb8', accent: '#ffd6ee' },
      { label: 'Ice Cyan', swatch: '#59ecff', accent: '#e0fbff' },
      { label: 'Lavender', swatch: '#b988ff', accent: '#f0e5ff' },
    ],
  },
  {
    id: 'dreamcatcher',
    label: 'Dreamcatcher',
    category: 'wall',
    cost: 22,
    variants: [
      { label: 'Blush', swatch: '#f2a2c4', accent: '#9b8ee0' },
      { label: 'Indigo', swatch: '#6c5eb8', accent: '#82d4e8' },
      { label: 'Ivory', swatch: '#f5eee6', accent: '#d9b17e' },
    ],
  },
  {
    id: 'cloudMobile',
    label: 'Cloud Mobile',
    category: 'wall',
    cost: 30,
    variants: [
      { label: 'Pastel Dream', swatch: '#fff8fd', accent: '#ffd978' },
      { label: 'Gold Night', swatch: '#ffd24c', accent: '#6256a3' },
      { label: 'Winter Frost', swatch: '#d8efff', accent: '#ffffff' },
    ],
  },
  {
    id: 'hangingPlant',
    label: 'Hanging Plant',
    category: 'wall',
    cost: 24,
    variants: [
      { label: 'Ivy Green', swatch: '#5cb36b', accent: '#f2e8df' },
      { label: 'Blossom Pink', swatch: '#f29cc9', accent: '#fff4fa' },
      { label: 'Lavender', swatch: '#9d8ee0', accent: '#ede8fa' },
    ],
  },
  {
    id: 'nutcracker',
    label: 'Nutcracker Guard',
    category: 'holiday',
    cost: 32,
    variants: [
      { label: 'Royal Red', swatch: '#d92944', accent: '#ffd24c' },
      { label: 'Midnight Blue', swatch: '#243c7a', accent: '#e8ecf7' },
      { label: 'Sugar Plum', swatch: '#9b4ba8', accent: '#ffbfdf' },
    ],
  },
  {
    id: 'snowglobe',
    label: 'Doro Snowglobe',
    category: 'props',
    cost: 26,
    variants: [
      { label: 'Golden Star', swatch: '#f2c14e', accent: '#ffffff' },
      { label: 'Rose Quartz', swatch: '#f5a2c4', accent: '#fff8fd' },
      { label: 'Aurora Frost', swatch: '#6ed1c0', accent: '#e8f7ff' },
    ],
  },
  {
    id: 'hearthRug',
    label: 'Plush Hearth Rug',
    category: 'furniture',
    cost: 22,
    variants: [
      { label: 'Cream Sheepskin', swatch: '#fffbf5', accent: '#e8dcc8' },
      { label: 'Blush Velvet', swatch: '#f7b8d4', accent: '#9b8ee0' },
      { label: 'Nordic Pine', swatch: '#76b897', accent: '#ffffff' },
    ],
  },
  {
    id: 'pcBattlestation',
    label: 'RGB Battlestation',
    category: 'furniture',
    cost: 75,
    variants: [
      { label: 'Cyber Vaporwave', swatch: '#ff4db8', accent: '#38f2ff' },
      { label: 'Monochrome Luxe', swatch: '#221a2c', accent: '#ffffff' },
      { label: 'Pastel Dream', swatch: '#c8b6f2', accent: '#ffd27d' },
    ],
  },
];

export function createInitialRoomState(): RoomState {
  const activeDecor: Partial<Record<RoomDecorId, boolean>> = {};
  const decorVariants: Partial<Record<RoomDecorId, number>> = {};
  for (const item of ROOM_DECOR_ITEMS) {
    activeDecor[item.id] = false;
    decorVariants[item.id] = 0;
  }
  return {
    wall: 'blush',
    floor: 'oak',
    rug: 'pastel',
    sky: 'sunny',
    unlockedThemes: ['wall:blush', 'floor:oak', 'rug:pastel', 'sky:sunny'],
    activeDecor,
    decorVariants,
    unlockedDecor: [],
  };
}

export function sanitizeRoomState(raw: unknown): RoomState {
  const fb = createInitialRoomState();
  if (!raw || typeof raw !== 'object') return fb;
  const src = raw as Partial<RoomState>;

  const validWall = ROOM_WALLS.some((w) => w.id === src.wall) ? (src.wall as RoomWallId) : fb.wall;
  const validFloor = ROOM_FLOORS.some((f) => f.id === src.floor) ? (src.floor as RoomFloorId) : fb.floor;
  const validRug = ROOM_RUGS.some((r) => r.id === src.rug) ? (src.rug as RoomRugId) : fb.rug;
  const validSky = ROOM_SKIES.some((s) => s.id === src.sky) ? (src.sky as RoomSkyId) : fb.sky;

  const unlockedThemes = Array.from(
    new Set([
      'wall:blush',
      'floor:oak',
      'rug:pastel',
      'sky:sunny',
      ...(Array.isArray(src.unlockedThemes) ? src.unlockedThemes.filter((x) => typeof x === 'string') : []),
    ])
  );

  const unlockedDecor = Array.from(
    new Set<RoomDecorId>(
      Array.isArray(src.unlockedDecor)
        ? src.unlockedDecor.filter((id): id is RoomDecorId => ROOM_DECOR_ITEMS.some((d) => d.id === id))
        : []
    )
  );

  const activeDecor: Partial<Record<RoomDecorId, boolean>> = { ...fb.activeDecor };
  const decorVariants: Partial<Record<RoomDecorId, number>> = { ...fb.decorVariants };
  for (const item of ROOM_DECOR_ITEMS) {
    if (src.activeDecor && typeof src.activeDecor[item.id] === 'boolean') {
      activeDecor[item.id] = unlockedDecor.includes(item.id) ? Boolean(src.activeDecor[item.id]) : false;
    }
    if (src.decorVariants && typeof src.decorVariants[item.id] === 'number') {
      decorVariants[item.id] = Math.max(0, Math.min(2, Math.floor(src.decorVariants[item.id] as number)));
    }
  }

  return {
    wall: unlockedThemes.includes(`wall:${validWall}`) ? validWall : 'blush',
    floor: unlockedThemes.includes(`floor:${validFloor}`) ? validFloor : 'oak',
    rug: unlockedThemes.includes(`rug:${validRug}`) ? validRug : 'pastel',
    sky: unlockedThemes.includes(`sky:${validSky}`) ? validSky : 'sunny',
    unlockedThemes,
    activeDecor,
    decorVariants,
    unlockedDecor,
  };
}
