import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useEncounterState } from "../hooks/useEncounterState";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const GRID_SIZE = 50;

const BASE = import.meta.env.BASE_URL || "/";

const ASSETS = {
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

for (let i = 0; i <= 228; i++) {
  const id = `kenney_${i.toString().padStart(3, "0")}`;
  if (!ASSETS[id]) {
    ASSETS[id] =
      `${BASE}assets/tiles/rpgTile${i.toString().padStart(3, "0")}.png`;
  }
}

const Token = ({ entity, pos, isActive }) => {
  const hpPct = entity.maxHp > 0 ? entity.hp / entity.maxHp : 0;
  const isDead = entity.hp <= 0;
  const isBloodied = hpPct <= 0.5 && !isDead;

  return (
    <motion.div
      style={{
        left: pos.x,
        top: pos.y,
        width: GRID_SIZE - 4,
        height: GRID_SIZE - 4,
        zIndex: 10,
      }}
      className={cn(
        "absolute rounded-full border-2 flex items-center justify-center transition-all select-none group token-element",
        entity.isPlayer
          ? "bg-indigo-600 border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.4)]"
          : "bg-rose-700 border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.4)]",
        "cursor-default",
        isDead && "opacity-30 grayscale blur-[1px]",
        isActive &&
          "ring-4 ring-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.8)]",
      )}
    >
      {isActive && (
        <div className="absolute -inset-2 rounded-full border-2 border-indigo-500/50 animate-[ping_2s_infinite]" />
      )}
      {isBloodied && !isDead && (
        <div className="absolute -inset-1 rounded-full border-2 border-rose-500/60 shadow-[0_0_10px_rgba(244,63,94,0.5)]" />
      )}
      {entity.concentration && (
        <div className="absolute -inset-1.5 rounded-full border-2 border-amber-500/40 border-dashed animate-[spin_10s_linear_infinite]" />
      )}

      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />

      <span className="text-white font-black text-[11px] uppercase tracking-tighter truncate px-1 drop-shadow-md">
        {entity.name.substring(0, 2)}
      </span>

      {!isDead && entity.maxHp > 0 && (
        <div className="absolute left-[8%] right-[8%] bottom-[-5px] h-[3px] bg-black/70 rounded-full overflow-hidden pointer-events-none">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              hpPct > 0.5
                ? "bg-emerald-500"
                : hpPct > 0.25
                  ? "bg-amber-500"
                  : "bg-rose-500",
            )}
            style={{ width: `${Math.max(4, hpPct * 100)}%` }}
          />
        </div>
      )}

      <div className="absolute -top-12 left-1/2 -translate-x-1/2 glass-dark px-3 py-1.5 rounded-xl text-[9px] font-black whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 scale-90 group-hover:scale-100 border border-white/10 shadow-2xl z-[60]">
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-slate-100 uppercase tracking-widest">
            {entity.name}
          </span>
          <span
            className={cn(
              "text-[8px] font-bold",
              isBloodied ? "text-rose-400" : "text-emerald-400",
            )}
          >
            {hpPct <= 0 ? "Down" : isBloodied ? "Bloodied" : "Healthy"}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

const PlayerView = () => {
  const encounter = useEncounterState();
  const { state } = encounter;
  const { entities, map } = state;
  const [assetCache, setAssetCache] = useState({});
  const [bgImageVersion, setBgImageVersion] = useState(0);
  const [view, setViewState] = useState(map?.view || { x: 0, y: 0, zoom: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  const bgImageRef = useRef(null);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Use local state for view so players can pan independently
  useEffect(() => {
    // Only update view from active state when it wasn't the player panning
    // Actually, letting DM zoom/pan override it is fine mostly, but we'll stick to a locally managed view
    const savedView = map?.view;
    if (savedView && !isPanning) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setViewState(savedView);
    }
  }, [map?.view, isPanning]);

  const mergedAssets = useMemo(
    () => ({
      ...ASSETS,
      ...Object.fromEntries(
        Object.values(map?.config?.customAssets || {}).map((asset) => [
          asset.id,
          asset.dataUrl,
        ]),
      ),
    }),
    [map?.config?.customAssets],
  );

  useEffect(() => {
    const dataUrl = map?.background?.dataUrl;
    if (!dataUrl) {
      bgImageRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => {
      bgImageRef.current = img;
      setBgImageVersion((prev) => prev + 1);
    };
    img.src = dataUrl;
  }, [map?.background?.dataUrl]);

  useEffect(() => {
    const loader = async () => {
      const cache = {};
      const promises = Object.entries(mergedAssets).map(([id, src]) => {
        return new Promise((resolve) => {
          const img = new Image();
          img.src = src;
          img.onload = () => {
            cache[id] = img;
            resolve();
          };
          img.onerror = () => resolve();
        });
      });
      await Promise.all(promises);
      setAssetCache(cache);
    };
    loader();
  }, [mergedAssets]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const bgImage = bgImageRef.current;
    if (bgImage && map?.background?.visible !== false) {
      ctx.save();
      ctx.globalAlpha = map.background?.opacity ?? 1;
      ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    const baseTileImg = map?.config?.baseTile
      ? assetCache[map.config.baseTile]
      : null;
    if (baseTileImg) {
      ctx.save();
      const pattern = ctx.createPattern(baseTileImg, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.restore();
    }

    // Always show grid for players locally? Usually yes, or based on map config.
    // DMs might want it off contextually but we will draw it.
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    if (map?.terrain) {
      Object.entries(map.terrain).forEach(([coord, assetId]) => {
        const [gx, gy] = coord.split(",").map(Number);
        const img = assetCache[assetId];
        if (img) {
          ctx.drawImage(
            img,
            gx * GRID_SIZE,
            gy * GRID_SIZE,
            GRID_SIZE,
            GRID_SIZE,
          );
        }
      });
    }

    if (map?.objects) {
      map.objects.forEach((obj) => {
        const img = assetCache[obj.assetId];
        if (img) {
          ctx.save();
          const drawX = obj.x * GRID_SIZE;
          const drawY = obj.y * GRID_SIZE;
          const size = GRID_SIZE * (obj.scale || 1);
          ctx.translate(drawX, drawY);
          ctx.rotate(((obj.rotation || 0) * Math.PI) / 180);
          ctx.drawImage(img, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
      });
    }

    if (map?.config?.sketchesVisible !== false && map?.drawing) {
      map.drawing.forEach((path) => {
        if (path.type === "text") {
          ctx.font = "bold 20px Inter, sans-serif";
          ctx.fillStyle = path.color || "#6366f1";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.strokeStyle = "rgba(0, 0, 0, 0.8)";
          ctx.lineWidth = 4;
          ctx.strokeText(path.text, path.x, path.y);
          ctx.fillText(path.text, path.x, path.y);
          return;
        }

        if (!path.points || path.points.length < 2) return;
        ctx.beginPath();
        ctx.strokeStyle = path.color || "#6366f1";
        ctx.lineWidth = path.size || 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.moveTo(path.points[0].x, path.points[0].y);
        path.points.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
        ctx.stroke();
      });
    }
  }, [
    map?.drawing,
    map?.terrain,
    map?.objects,
    map?.config,
    map?.background,
    bgImageVersion,
    assetCache,
  ]);

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomSpeed = 0.001;
    const newZoom = Math.min(
      Math.max(view.zoom - e.deltaY * zoomSpeed, 0.2),
      3,
    );
    setViewState({ ...view, zoom: newZoom });
  };

  const handleMouseDown = (e) => {
    if (e.target.closest(".token-element")) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - view.x, y: e.clientY - view.y });
  };

  const handleMouseMove = (e) => {
    if (!isPanning) return;
    setViewState({
      ...view,
      x: e.clientX - panStart.x,
      y: e.clientY - panStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const visibleEntities = entities.filter((e) => !e.hidden);

  return (
    <div className="flex flex-col h-screen w-screen bg-[var(--color-obsidian-950)] relative overflow-hidden">
      <div
        ref={containerRef}
        className="flex-1 relative cursor-grab overflow-hidden bg-[radial-gradient(circle_at_center,var(--color-obsidian-900)_0%,var(--color-obsidian-950)_100%)]"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <div
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
            transformOrigin: "0 0",
            transition: isPanning ? "none" : "transform 0.1s ease-out",
          }}
          className="absolute inset-0"
        >
          <canvas
            ref={canvasRef}
            width={2500}
            height={2500}
            className="absolute top-0 left-0"
          />

          {visibleEntities.map((entity, index) => {
            const pos = map?.tokens?.[entity.id] || {
              x: 200 + index * 60,
              y: 200,
            };
            const isActive = entity.id === entities[state.turnIndex]?.id;
            return (
              <Token
                key={entity.id}
                entity={entity}
                pos={pos}
                isActive={isActive}
              />
            );
          })}

          <AnimatePresence>
            {Object.keys(map?.fog || {}).map((coord) => {
              if (!map.fog[coord]) return null;
              const [gx, gy] = coord.split(",").map(Number);
              return (
                <motion.div
                  key={`fog-${coord}`}
                  initial={{ opacity: 0, scale: 0.8, borderRadius: "50%" }}
                  animate={{ opacity: 1, scale: 1.05, borderRadius: "0%" }}
                  exit={{ opacity: 0, scale: 0.8, borderRadius: "50%" }}
                  transition={{ duration: 0.5, ease: "easeInOut" }}
                  className="absolute bg-black/80 backdrop-blur-sm pointer-events-none"
                  style={{
                    left: gx * GRID_SIZE,
                    top: gy * GRID_SIZE,
                    width: GRID_SIZE,
                    height: GRID_SIZE,
                    zIndex: 20,
                  }}
                />
              );
            })}
          </AnimatePresence>
        </div>
      </div>
      <div className="absolute bottom-6 right-6 glass px-4 py-2 rounded-2xl border border-white/10 z-50 pointer-events-none shadow-2xl">
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">
          Player View
        </span>
      </div>
    </div>
  );
};

export default PlayerView;
