import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MousePointer2,
  Pencil,
  Eraser,
  Type,
  Move,
  Maximize,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Trash2,
  Map as MapIcon,
  Grid3X3,
  Layers,
  Eye,
  EyeOff,
  ImagePlus,
  SlidersHorizontal,
  X,
  CloudFog,
  MonitorPlay,
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

import MapToken from "./MapToken";
import MapPalette from "./MapPalette";
import { useMapCanvas } from "../hooks/useMapCanvas";
import { ASSETS } from "../data/MapAssets";

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const GRID_SIZE = 50;

const MapDisplay = ({ encounter }) => {
  const {
    state,
    updateMap,
    updateToken,
    commitTerrain,
    placeObject,
    applyTemplate,
    clearMap,
    commitDrawing,
    clearMapDrawing,
    setFogCell,
    clearFog,
    setMapBackground,
    clearMapBackground,
    setBackgroundOpacity,
    setBackgroundVisible,
    addCustomMapAsset,
  } = encounter;
  const { entities, map } = state;
  const [tool, setTool] = useState("move"); // 'move', 'pencil', 'eraser', 'paint', 'stamp', 'fog'
  const [activeAsset, setActiveAsset] = useState("grass_lush");
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState(null);
  const [pendingTiles, setPendingTiles] = useState({});
  const [fogMode, setFogMode] = useState("hide"); // 'hide' | 'reveal'
  const [assetCache, setAssetCache] = useState({});
  const [showGrid, setShowGrid] = useState(true);
  const [isLoadingAssets, setIsLoadingAssets] = useState(true);
  const [bgImageVersion, setBgImageVersion] = useState(0);
  const [fogVisible, setFogVisible] = useState(true);
  const sketchesVisible = map?.config?.sketchesVisible ?? true;
  const paletteRef = useRef(null);

  const setSketchesVisible = (visible) => {
    encounter.updateState(
      (prev) => ({
        ...prev,
        map: {
          ...prev.map,
          config: {
            ...prev.map.config,
            sketchesVisible: visible,
          },
        },
      }),
      null,
      { skipHistory: true },
    );
  };
  const bgImageRef = useRef(null);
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
  const selectedAsset = mergedAssets[activeAsset] ? activeAsset : "grass_lush";

  // Load background image object when dataUrl changes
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intended to rerun only when the dataUrl changes
  }, [map?.background?.dataUrl]);

  // Hydrate asset cache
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
      setIsLoadingAssets(false);
    };
    loader();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydration only needs to run when mergedAssets map updates
  }, [mergedAssets]);

  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Use the custom hook for canvas rendering
  useMapCanvas({
    canvasRef,
    map,
    assetCache,
    bgImageRef,
    bgImageVersion,
    showGrid,
    pendingTiles,
    sketchesVisible,
    fogVisible,
    currentPath,
    GRID_SIZE,
  });

  const view = map?.view || { x: 0, y: 0, zoom: 1 };

  const getMousePos = (e) => {
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left - view.x) / view.zoom,
      y: (e.clientY - rect.top - view.y) / view.zoom,
    };
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomSpeed = 0.001;
    const newZoom = Math.min(
      Math.max(view.zoom - e.deltaY * zoomSpeed, 0.2),
      3,
    );

    updateMap({
      view: { ...view, zoom: newZoom },
    });
  };

  const handleZoomUI = (delta) => {
    const newZoom = Math.min(Math.max(view.zoom + delta, 0.2), 3);
    updateMap({
      view: { ...view, zoom: newZoom },
    });
  };

  const handleMouseDown = (e) => {
    const pos = getMousePos(e);
    const gx = Math.floor(pos.x / GRID_SIZE);
    const gy = Math.floor(pos.y / GRID_SIZE);

    if (tool === "paint") {
      setIsDrawing("paint");
      setPendingTiles({ [`${gx},${gy}`]: selectedAsset });
      return;
    }

    if (tool === "stamp") {
      placeObject(selectedAsset, pos.x / GRID_SIZE, pos.y / GRID_SIZE);
      return;
    }

    if (tool === "fog") {
      setIsDrawing("fog");
      setFogCell(gx, gy, fogMode === "hide");
      return;
    }

    if (tool === "move" && e.button === 0) {
      if (e.target.closest(".token-element")) return;

      setIsDrawing("pan");
      setCurrentPath({
        startX: e.clientX - view.x,
        startY: e.clientY - view.y,
      });
      return;
    }

    if (tool === "text") {
      const text = prompt("Enter text annotation:");
      if (text && text.trim()) {
        commitDrawing({
          type: "text",
          x: pos.x,
          y: pos.y,
          text: text.trim(),
          color: "rgba(255, 255, 255, 0.9)",
        });
      }
      setTool("move");
      return;
    }

    if (tool === "move") return;

    setIsDrawing(true);
    setCurrentPath({
      type: "pencil",
      points: [pos],
      color:
        tool === "eraser"
          ? "var(--color-obsidian-950)"
          : "var(--color-ether-500)",
      size: tool === "eraser" ? 30 : 4,
    });
  };

  const handleMouseMove = (e) => {
    if (!isDrawing) return;

    const pos = getMousePos(e);

    if (isDrawing === "paint") {
      const gx = Math.floor(pos.x / GRID_SIZE);
      const gy = Math.floor(pos.y / GRID_SIZE);
      setPendingTiles((prev) => ({ ...prev, [`${gx},${gy}`]: selectedAsset }));
      return;
    }

    if (isDrawing === "fog") {
      const gx = Math.floor(pos.x / GRID_SIZE);
      const gy = Math.floor(pos.y / GRID_SIZE);
      setFogCell(gx, gy, fogMode === "hide");
      return;
    }

    if (isDrawing === "pan") {
      updateMap({
        view: {
          ...view,
          x: e.clientX - currentPath.startX,
          y: e.clientY - currentPath.startY,
        },
      });
      return;
    }

    setCurrentPath((prev) => ({
      ...prev,
      points: [...prev.points, pos],
    }));
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;

    if (isDrawing === "pan") {
      setIsDrawing(false);
      setCurrentPath(null);
      return;
    }

    if (isDrawing === "paint") {
      setIsDrawing(false);
      if (Object.keys(pendingTiles).length > 0) {
        commitTerrain(pendingTiles);
      }
      setPendingTiles({});
      return;
    }

    if (isDrawing === "fog") {
      setIsDrawing(false);
      return;
    }

    // Pencil / eraser stroke complete — commit as single history entry
    setIsDrawing(false);
    if (currentPath && currentPath.points && currentPath.points.length > 1) {
      commitDrawing(currentPath);
    }
    setCurrentPath(null);
  };

  const clearDrawing = () => {
    if (
      confirm("Sanitize battlefield? This will remove all tactical sketches.")
    ) {
      clearMapDrawing();
    }
  };

  // HUD: Map Status
  const activeEntity = entities[state.turnIndex];

  return (
    <div className="flex flex-col h-full bg-[var(--color-obsidian-950)] relative overflow-hidden rounded-[2.5rem] border border-white/5 shadow-inner">
      {/* Loading Overlay */}
      <AnimatePresence>
        {isLoadingAssets && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--color-obsidian-950)]"
          >
            <div className="relative w-24 h-24 mb-6">
              <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20" />
              <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 animate-spin" />
              <MapIcon className="absolute inset-0 m-auto w-8 h-8 text-indigo-400 opacity-50" />
            </div>
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.4em] animate-pulse">
              Hydrating Tactical Assets
            </span>
            <span className="text-[8px] font-bold text-slate-600 uppercase tracking-widest mt-2">
              Kenney Textures Engine v1.0
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Now Acting HUD Overlay */}
      <AnimatePresence>
        {activeEntity && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="absolute top-6 right-6 z-40 flex items-center gap-4 glass-dark p-3 pr-6 rounded-2xl border border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.2)] pointer-events-auto"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg">
              {activeEntity.initiative}
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                Active Turn
              </span>
              <span className="text-sm font-bold text-slate-100">
                {activeEntity.name}
              </span>
            </div>
            <button
              onClick={() => encounter.advanceTurn(1)}
              className="ml-4 p-2 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl transition-all active:scale-90"
            >
              Next Turn
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HUD: Toolbar */}
      <div className="absolute top-6 left-6 z-[60] flex flex-col gap-3">
        <div className="glass-dark p-2 rounded-[1.5rem] flex flex-col gap-2 border border-white/10 shadow-2xl">
          <ToolButton
            active={tool === "move"}
            onClick={() => setTool("move")}
            icon={<Move className="w-5 h-5" />}
            label="Tactical Maneuvers"
          />
          <ToolButton
            active={tool === "paint"}
            onClick={() => {
              setTool("paint");
              paletteRef.current?.open();
            }}
            icon={<MapIcon className="w-5 h-5" />}
            label="Terrain Painter"
          />
          <ToolButton
            active={tool === "stamp"}
            onClick={() => {
              setTool("stamp");
              paletteRef.current?.open();
            }}
            icon={<Maximize className="w-5 h-5" />}
            label="Object Stamp"
          />
          <ToolButton
            active={tool === "pencil"}
            onClick={() => setTool("pencil")}
            icon={<Pencil className="w-5 h-5" />}
            label="Tactical Sketch"
          />
          <ToolButton
            active={tool === "text"}
            onClick={() => setTool("text")}
            icon={<Type className="w-5 h-5" />}
            label="Text Annotation"
          />
          <ToolButton
            active={tool === "fog"}
            onClick={() => setTool("fog")}
            icon={<Eye className="w-5 h-5" />}
            label="Fog of War"
          />
          {tool === "fog" && (
            <button
              onClick={() =>
                setFogMode((prev) => (prev === "hide" ? "reveal" : "hide"))
              }
              title={fogMode === "hide" ? "Switch to Reveal" : "Switch to Hide"}
              className="p-3 rounded-2xl transition-all duration-200 flex items-center justify-center text-slate-500 hover:bg-white/5"
            >
              {fogMode === "hide" ? (
                <EyeOff className="w-4 h-4 text-rose-400" />
              ) : (
                <Eye className="w-4 h-4 text-emerald-400" />
              )}
            </button>
          )}
          <ToolButton
            active={showGrid}
            onClick={() => setShowGrid(!showGrid)}
            icon={
              <Grid3X3
                className={cn(
                  "w-5 h-5",
                  showGrid ? "text-indigo-400" : "text-slate-600",
                )}
              />
            }
            label="Toggle Tactical Grid"
          />
          <ToolButton
            active={sketchesVisible}
            onClick={() => setSketchesVisible(!sketchesVisible)}
            icon={
              <Layers
                className={cn(
                  "w-5 h-5",
                  sketchesVisible ? "text-indigo-400" : "text-slate-600",
                )}
              />
            }
            label="Toggle Sketch Layer"
          />
          <ToolButton
            active={fogVisible}
            onClick={() => setFogVisible(!fogVisible)}
            icon={
              <CloudFog
                className={cn(
                  "w-5 h-5",
                  fogVisible ? "text-indigo-400" : "text-slate-600",
                )}
              />
            }
            label="Toggle Fog Layer"
          />
          <ToolButton
            active={false}
            onClick={clearDrawing}
            icon={<Layers className="w-5 h-5 text-amber-500" />}
            label="Purge Sketches"
          />
        </div>

        <div className="glass-dark p-2 rounded-[1.5rem] flex flex-col gap-2 border border-white/10 shadow-2xl">
          <ToolButton
            active={false}
            onClick={() => {
              if (
                confirm(
                  "Sanitize battlefield? This will remove all tiles and objects.",
                )
              ) {
                clearMap();
              }
            }}
            icon={<Trash2 className="w-5 h-5 text-red-400" />}
            label="Clear Battlefield"
          />
          <ToolButton
            active={false}
            onClick={clearFog}
            icon={<Eye className="w-5 h-5 text-slate-500" />}
            label="Lift All Fog"
          />
          <ToolButton
            active={false}
            onClick={() => window.open('?view=player', 'PlayerView', 'width=1280,height=720')}
            icon={<MonitorPlay className="w-5 h-5 text-emerald-400" />}
            label="Launch Player View"
          />
        </div>
      </div>

      <MapPalette
        ref={paletteRef}
        map={map}
        applyTemplate={applyTemplate}
        mergedAssets={mergedAssets}
        activeAsset={activeAsset}
        setActiveAsset={setActiveAsset}
        clearMapBackground={clearMapBackground}
        setBackgroundOpacity={setBackgroundOpacity}
        setBackgroundVisible={setBackgroundVisible}
        setMapBackground={setMapBackground}
        addCustomMapAsset={addCustomMapAsset}
        removeCustomMapAsset={encounter.removeCustomMapAsset}
        setAssetCache={setAssetCache}
        fogVisible={fogVisible}
        setFogVisible={setFogVisible}
        sketchesVisible={sketchesVisible}
        setSketchesVisible={setSketchesVisible}
        showGrid={showGrid}
        setShowGrid={setShowGrid}
      />

      {/* HUD: Map Status & Zoom */}
      <div className="absolute bottom-20 right-6 z-[60] flex flex-col gap-3 items-end pointer-events-none">
        <div className="glass-dark p-1 rounded-2xl border border-white/10 flex flex-col items-center gap-1 pointer-events-auto">
          <button
            onClick={() => handleZoomUI(0.25)}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-transparent hover:bg-white/5 active:bg-white/10 text-slate-400 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <div className="w-6 h-px bg-white/10" />
          <button
            onClick={() => handleZoomUI(-0.25)}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-transparent hover:bg-white/5 active:bg-white/10 text-slate-400 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
        </div>
        <div className="glass-dark px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-3 pointer-events-auto">
          <MapIcon className="w-4 h-4 text-slate-500" />
          <div className="flex flex-col">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
              Active Theatre
            </span>
            <span className="text-[10px] font-bold text-slate-300">
              Scale • {Math.round(view.zoom * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Map Canvas Layer */}
      <div
        ref={containerRef}
        className="flex-1 relative cursor-crosshair overflow-hidden bg-[radial-gradient(circle_at_center,var(--color-obsidian-900)_0%,var(--color-obsidian-950)_100%)]"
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
            transition:
              isDrawing === "pan" ? "none" : "transform 0.1s ease-out",
          }}
          className="absolute inset-0"
        >
          <canvas
            ref={canvasRef}
            width={2500}
            height={2500}
            className="absolute top-0 left-0"
          />

          {/* Tokens Layer */}
          {entities.map((entity, index) => {
            const pos = map?.tokens?.[entity.id] || {
              x: 200 + index * 60,
              y: 200,
            };
            const isActive = index === state.turnIndex;
            return (
              <React.Fragment key={`wrapper-${entity.id}`}>
                {isActive && (
                  <motion.div
                    className="absolute pointer-events-none z-[5] flex items-center justify-center"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{
                      left: pos.x - GRID_SIZE * 0.75,
                      top: pos.y - GRID_SIZE * 0.75,
                      width: GRID_SIZE * 2.5,
                      height: GRID_SIZE * 2.5,
                    }}
                  >
                    {/* Pulsing aura */}
                    <div className="absolute inset-0 bg-indigo-500/20 rounded-full animate-[ping_2.5s_infinite] opacity-70" />
                    <div className="absolute inset-4 bg-indigo-500/30 rounded-full animate-pulse" />
                    
                    {/* Downward pointing animated chevron */}
                    <motion.div
                      className="absolute -top-8 text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.8)]"
                      animate={{ y: [0, -8, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </motion.div>
                  </motion.div>
                )}
                <MapToken
                  key={entity.id}
                  entity={entity}
                  pos={pos}
                  onMove={(newPos, isFinal) =>
                    updateToken(entity.id, newPos, isFinal)
                  }
                  isDraggable={tool === "move"}
                  isActive={isActive}
                  zoom={view.zoom}
                  viewOffset={{ x: view.x, y: view.y }}
                />
              </React.Fragment>
            );
          })}

          {/* Animated Fog overlay */}
          <AnimatePresence>
            {fogVisible &&
              Object.keys(map?.fog || {}).map((coord) => {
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

      {/* Legend / Status */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 glass-dark px-6 py-2.5 rounded-full border border-white/10 text-[9px] font-black uppercase tracking-[0.3em] text-slate-500 pointer-events-none flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-indigo-500" />
          <span>{entities.filter((e) => e.isPlayer).length} Heroes</span>
        </div>
        <div className="w-px h-3 bg-white/10" />
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-rose-500" />
          <span>{entities.filter((e) => !e.isPlayer).length} Foes</span>
        </div>
      </div>
    </div>
  );
};

const ToolButton = ({ active, onClick, icon, label, danger }) => (
  <button
    onClick={onClick}
    title={label}
    className={cn(
      "p-3 rounded-2xl transition-all duration-300 flex items-center justify-center",
      active
        ? "bg-indigo-600 text-white shadow-[var(--shadow-glow-ether)] scale-110"
        : danger
          ? "text-rose-500 hover:bg-rose-500/10 hover:text-rose-400"
          : "text-slate-500 hover:bg-white/5 hover:text-slate-300",
    )}
  >
    {icon}
  </button>
);

export default MapDisplay;
