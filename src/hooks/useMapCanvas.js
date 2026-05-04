import { useEffect } from "react";

export function useMapCanvas({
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
}) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw background image (bottom-most layer)
    const bgImage = bgImageRef.current;
    if (bgImage && map?.background?.visible !== false) {
      ctx.save();
      ctx.globalAlpha = map.background?.opacity ?? 1;
      ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    // Draw base terrain (tiled background) — only when a tile is explicitly set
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

    // Draw grid
    if (showGrid) {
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
    }

    // Draw terrain overrides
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

    // Draw pending tiles (buffered during active paint stroke, not yet committed)
    Object.entries(pendingTiles).forEach(([coord, assetId]) => {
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

    // Draw objects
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

    // Draw tactical sketches
    if (sketchesVisible && map?.drawing) {
      map.drawing.forEach((path) => {
        if (path.type === "text") {
          ctx.font = "bold 20px Inter, sans-serif";
          ctx.fillStyle = path.color || "#6366f1";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          // Outline for readability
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

    if (
      sketchesVisible &&
      currentPath &&
      currentPath.points &&
      currentPath.points.length > 1
    ) {
      ctx.beginPath();
      ctx.strokeStyle = currentPath.color || "#6366f1";
      ctx.lineWidth = currentPath.size || 3;
      ctx.moveTo(currentPath.points[0].x, currentPath.points[0].y);
      currentPath.points.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.stroke();
    }
  }, [
    map?.drawing,
    map?.terrain,
    map?.objects,
    map?.config,
    map?.background,
    bgImageVersion,
    currentPath,
    assetCache,
    showGrid,
    pendingTiles,
    sketchesVisible,
    fogVisible,
    canvasRef,
    GRID_SIZE,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally omitting stable refs tracking like bgImageRef
  ]);
}
