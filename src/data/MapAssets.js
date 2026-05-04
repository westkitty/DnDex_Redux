export const BASE = import.meta.env.BASE_URL || "/";

export const ASSETS = {
  // Hero mappings to Kenney tiles (High quality replacements)
  grass_lush: `${BASE}assets/tiles/rpgTile018.png`,
  dirt_path: `${BASE}assets/tiles/rpgTile001.png`,
  dungeon_stone: `${BASE}assets/tiles/rpgTile163.png`,
  water_deep: `${BASE}assets/tiles/rpgTile029.png`,
  stone_wall: `${BASE}assets/tiles/rpgTile162.png`,
  wood_floor: `${BASE}assets/tiles/rpgTile039.png`,
  tree_oak: `${BASE}assets/tiles/rpgTile208.png`,
  rock_mossy: `${BASE}assets/tiles/rpgTile151.png`,
  bush_green: `${BASE}assets/tiles/rpgTile201.png`,
  stone_pillar: `${BASE}assets/tiles/rpgTile153.png`,
  ornate_rug: `${BASE}assets/tiles/rpgTile114.png`,
  wood_table: `${BASE}assets/tiles/rpgTile048.png`,
  wood_bar: `${BASE}assets/tiles/rpgTile050.png`,
  wood_chair: `${BASE}assets/tiles/rpgTile049.png`,
};

// Dynamically inject all 228 Kenney tiles into the registry
for (let i = 0; i <= 228; i++) {
  const id = `kenney_${i.toString().padStart(3, "0")}`;
  if (!ASSETS[id]) {
    ASSETS[id] = `${BASE}assets/tiles/rpgTile${i.toString().padStart(3, "0")}.png`;
  }
}

// Map of categories by ranges
// We'll figure out some categories for dynamic loading
export const getAssetCategories = (mergedAssets) => {
  const defaultCategories = {
    "Hero Tiles": {},
    "Nature & Terrain": {},
    "Structures & Walls": {},
    "Interiors & Furniture": {},
    "Custom Assets": {},
    "All Kenney Tiles": {},
  };

  Object.entries(mergedAssets).forEach(([id, src]) => {
    if (id.startsWith("custom_")) {
      defaultCategories["Custom Assets"][id] = src;
    } else if (!id.startsWith("kenney_")) {
      defaultCategories["Hero Tiles"][id] = src;
    } else {
      defaultCategories["All Kenney Tiles"][id] = src;
      // Heuristic splitting
      const num = parseInt(id.replace("kenney_", ""), 10);
      if (num >= 0 && num <= 40) {
        defaultCategories["Nature & Terrain"][id] = src;
      } else if (num >= 40 && num <= 100) {
        defaultCategories["Interiors & Furniture"][id] = src;
      } else if (num > 150 && num < 200) {
        defaultCategories["Structures & Walls"][id] = src;
      } else if (num >= 200) {
        defaultCategories["Nature & Terrain"][id] = src;
      }
    }
  });
  
  // Clean empty categories
  return Object.fromEntries(
    Object.entries(defaultCategories).filter(([, items]) => Object.keys(items).length > 0)
  );
};
