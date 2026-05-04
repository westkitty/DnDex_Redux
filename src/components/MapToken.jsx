import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const GRID_SIZE = 50;

const MapToken = ({
  entity,
  pos,
  onMove,
  isDraggable,
  isActive,
  zoom = 1,
  viewOffset = { x: 0, y: 0 },
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const hpPct = entity.maxHp > 0 ? entity.hp / entity.maxHp : 0;
  const isBloodied = hpPct <= 0.5;
  const isDead = entity.hp <= 0;

  const handleMouseDown = (e) => {
    if (!isDraggable) return;
    e.stopPropagation();
    setIsDragging(true);
    setOffset({
      x: e.clientX - (pos.x * zoom + viewOffset.x),
      y: e.clientY - (pos.y * zoom + viewOffset.y),
    });
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e) => {
      const newX = (e.clientX - offset.x - viewOffset.x) / zoom;
      const newY = (e.clientY - offset.y - viewOffset.y) / zoom;

      // Snap to grid
      const snappedX = Math.round(newX / GRID_SIZE) * GRID_SIZE;
      const snappedY = Math.round(newY / GRID_SIZE) * GRID_SIZE;

      onMove({ x: snappedX, y: snappedY }, false);
    };

    const handleMouseUp = (e) => {
      setIsDragging(false);
      const newX = (e.clientX - offset.x - viewOffset.x) / zoom;
      const newY = (e.clientY - offset.y - viewOffset.y) / zoom;
      const snappedX = Math.round(newX / GRID_SIZE) * GRID_SIZE;
      const snappedY = Math.round(newY / GRID_SIZE) * GRID_SIZE;
      onMove({ x: snappedX, y: snappedY }, true);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, offset, onMove, viewOffset.x, viewOffset.y, zoom]);

  return (
    <motion.div
      onMouseDown={handleMouseDown}
      style={{
        left: pos.x,
        top: pos.y,
        width: GRID_SIZE - 4,
        height: GRID_SIZE - 4,
        zIndex: isDragging ? 50 : 10,
      }}
      className={cn(
        "absolute rounded-full border-2 flex items-center justify-center transition-all select-none group token-element",
        entity.isPlayer
          ? "bg-indigo-600 border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.4)]"
          : "bg-rose-700 border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.4)]",
        isDraggable ? "cursor-grab active:cursor-grabbing" : "cursor-default",
        isDragging && "scale-125 ring-4 ring-white/10 z-50",
        isDead && "opacity-30 grayscale blur-[1px]",
        isActive &&
          "ring-4 ring-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.8)]",
      )}
    >
      {/* State Rings */}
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

      {/* Persistent HP bar — always visible, 3px strip below token */}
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

      {/* Interactive HUD on hover */}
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
            {entity.hp} / {entity.maxHp} VITALITY
          </span>
        </div>
      </div>
    </motion.div>
  );
};

export default MapToken;
