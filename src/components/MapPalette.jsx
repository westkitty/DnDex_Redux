import React, { useState, forwardRef, useImperativeHandle, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RotateCcw,
  X,
  SlidersHorizontal,
  Eye,
  EyeOff,
  ImagePlus,
  Maximize,
  ChevronDown,
  ChevronRight
} from "lucide-react";
import { MAP_TEMPLATES } from "../data/MapTemplates";
import { getAssetCategories } from "../data/MapAssets";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const MapPalette = forwardRef(({
  map,
  applyTemplate,
  mergedAssets,
  activeAsset,
  setActiveAsset,
  clearMapBackground,
  setBackgroundOpacity,
  setBackgroundVisible,
  setMapBackground,
  addCustomMapAsset,
  removeCustomMapAsset,
  setAssetCache,
  fogVisible,
  setFogVisible,
  sketchesVisible,
  setSketchesVisible,
  showGrid,
  setShowGrid,
}, ref) => {
  const [open, setOpen] = useState(false);
  
  useImperativeHandle(ref, () => ({
    open: () => setOpen(true),
    close: () => setOpen(false),
  }));

  const categories = useMemo(() => getAssetCategories(mergedAssets), [mergedAssets]);
  const [openCategories, setOpenCategories] = useState({ "Hero Tiles": true, "Custom Assets": true });

  const toggleCategory = (catName) => {
    setOpenCategories(prev => ({ ...prev, [catName]: !prev[catName] }));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ x: -400 }}
          animate={{ x: 0 }}
          exit={{ x: -400 }}
          className="absolute top-0 left-24 bottom-0 w-80 z-50 glass-dark border-r border-white/10 p-6 shadow-2xl flex flex-col gap-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white tracking-tight">
              Asset Palette
            </h3>
            <button
              onClick={() => setOpen(false)}
              className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col gap-8 overflow-y-auto pr-2 custom-scrollbar flex-1">
            {/* Battle Map Background */}
            <section>
              <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-4">
                Battle Map
              </h4>
              {map?.background?.dataUrl ? (
                <div className="flex flex-col gap-3">
                  <div className="relative rounded-xl overflow-hidden border border-white/10 aspect-video bg-black/40">
                    <img
                      src={map.background.dataUrl}
                      alt="Battle map"
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => clearMapBackground()}
                      className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-rose-600/80 rounded-lg text-slate-300 hover:text-white transition-all"
                      title="Remove background"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={map.background.opacity ?? 1}
                      onChange={(e) =>
                        setBackgroundOpacity(parseFloat(e.target.value))
                      }
                      className="flex-1 accent-indigo-500 h-1"
                    />
                    <span className="text-[9px] font-bold text-slate-500 w-7 text-right">
                      {Math.round((map.background.opacity ?? 1) * 100)}%
                    </span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <button
                      onClick={() =>
                        setBackgroundVisible(!(map.background.visible ?? true))
                      }
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                    >
                      {map.background.visible !== false ? (
                        <Eye className="w-3.5 h-3.5 text-indigo-400" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                      )}
                    </button>
                    <span className="text-[10px] font-bold text-slate-400">
                      {map.background.visible !== false
                        ? "Background visible"
                        : "Background hidden"}
                    </span>
                  </label>
                </div>
              ) : (
                <label className="flex flex-col items-center gap-3 cursor-pointer group p-4 rounded-xl border border-dashed border-white/10 hover:border-indigo-500/40 hover:bg-indigo-500/5 transition-all">
                  <ImagePlus className="w-8 h-8 text-slate-600 group-hover:text-indigo-400 transition-colors" />
                  <div className="text-center">
                    <span className="text-xs font-bold text-slate-300 group-hover:text-white transition-colors block">
                      Upload Battle Map
                    </span>
                    <span className="text-[9px] text-slate-600 uppercase tracking-tighter font-black">
                      PNG · WEBP · JPEG · SVG
                    </span>
                  </div>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (ev) =>
                        setMapBackground(ev.target.result);
                      reader.readAsDataURL(file);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </section>

            {/* Layer Visibility */}
            <section>
              <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-3">
                Layer Visibility
              </h4>
              <div className="flex flex-col gap-1">
                {[
                  {
                    label: "Fog of War",
                    visible: fogVisible,
                    toggle: () => setFogVisible((v) => !v),
                    color: "text-slate-400",
                  },
                  {
                    label: "Tactical Sketches",
                    visible: sketchesVisible,
                    toggle: () => setSketchesVisible((v) => !v),
                    color: "text-indigo-300",
                  },
                  {
                    label: "Tactical Grid",
                    visible: showGrid,
                    toggle: () => setShowGrid((v) => !v),
                    color: "text-slate-400",
                  },
                  {
                    label: "Background Image",
                    visible: map?.background?.visible !== false,
                    toggle: () =>
                      setBackgroundVisible(!(map?.background?.visible ?? true)),
                    color: "text-amber-400",
                    disabled: !map?.background?.dataUrl,
                  },
                ].map(({ label, visible, toggle, color, disabled }) => (
                  <button
                    key={label}
                    onClick={toggle}
                    disabled={disabled}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    {visible ? (
                      <Eye className={cn("w-3.5 h-3.5", color)} />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-slate-700" />
                    )}
                    <span
                      className={cn(
                        "text-[10px] font-bold",
                        visible ? color : "text-slate-600",
                      )}
                    >
                      {label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Templates */}
            <section>
              <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-4">
                Scene Templates
              </h4>
              <div className="grid grid-cols-1 gap-2">
                {Object.values(MAP_TEMPLATES).map((tmpl) => (
                  <button
                    key={tmpl.id}
                    onClick={() => applyTemplate(tmpl)}
                    className="group relative p-3 rounded-xl bg-white/5 hover:bg-indigo-500/20 border border-white/10 text-left transition-all overflow-hidden"
                  >
                    <div className="relative z-10">
                      <span className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors">
                        {tmpl.name}
                      </span>
                      <p className="text-[10px] text-slate-500 group-hover:text-slate-400">
                        {tmpl.dimensions.width}x{tmpl.dimensions.height} Grid
                      </p>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/0 to-indigo-500/0 group-hover:to-indigo-500/5 transition-all" />
                  </button>
                ))}
              </div>
            </section>

            {/* Assets Categories */}
            <div className="flex flex-col gap-4">
              <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest pl-1">
                Tactical Assets
              </h4>
              {Object.entries(categories).map(([catName, assetsDict]) => (
                <section key={catName} className="flex flex-col border border-white/5 bg-black/20 rounded-xl overflow-hidden">
                  <button
                    onClick={() => toggleCategory(catName)}
                    className="flex justify-between items-center bg-white/5 hover:bg-white/10 px-4 py-2 transition-colors border-b border-white/5"
                  >
                    <span className="text-xs font-bold text-slate-300">{catName}</span>
                    {openCategories[catName] ? (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    )}
                  </button>
                  {openCategories[catName] && (
                    <div className="p-3 grid grid-cols-3 gap-2">
                      {Object.entries(assetsDict).map(([id, src]) => (
                        <div key={id} className="relative group">
                          <button
                            onClick={() => setActiveAsset(id)}
                            className={cn(
                              "w-full aspect-square rounded-lg border-2 overflow-hidden transition-all relative bg-indigo-500/10",
                              activeAsset === id
                                ? "border-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                                : "border-transparent hover:border-indigo-500/50"
                            )}
                          >
                            <img
                              src={src}
                              alt={id}
                              className="w-full h-full object-cover p-0.5 opacity-90 group-hover:opacity-100 transition-opacity"
                            />
                          </button>
                          {id.startsWith("custom_") && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                removeCustomMapAsset?.(id);
                                if (activeAsset === id) setActiveAsset("grass_lush");
                              }}
                              className="absolute top-1 right-1 w-6 h-6 bg-red-500/80 hover:bg-red-500 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-1"
                              title="Delete custom asset"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/5">
            <label className="flex items-center gap-2 cursor-pointer group">
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-indigo-500/10 group-hover:border-indigo-500/30 transition-all">
                <Maximize className="w-5 h-5 text-slate-400 group-hover:text-indigo-400" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-200">
                  Upload Custom Asset
                </span>
                <span className="text-[10px] text-slate-500 uppercase tracking-tighter font-black">
                  PNG • WEBP • JPEG
                </span>
              </div>
              <input
                type="file"
                className="hidden"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      const customId = `custom_${Date.now()}`;
                      const dataUrl = String(ev.target.result || "");
                      addCustomMapAsset({
                        id: customId,
                        name: file.name || customId,
                        dataUrl,
                        type: "custom",
                        createdAt: Date.now(),
                      });

                      // Hydrate cache immediately for custom asset
                      const img = new Image();
                      img.src = dataUrl;
                      img.onload = () => {
                        setAssetCache((prev) => ({ ...prev, [customId]: img }));
                        setActiveAsset(customId);
                      };
                    };
                    reader.readAsDataURL(file);
                  }
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

MapPalette.displayName = "MapPalette";

export default MapPalette;
