import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Ticket, Check, Volume2, Pause, Play, Snowflake } from "lucide-react";

const GRID_COLS = 18;
const GRID_ROWS = 10;

export default function FrostScratchCard({
  dayInfo,
  customContent,
  isScratched,
  couponRedeemedAt,
  couponRedeemedBy,
  userRole,
  onRevealed,
  onRedeemCoupon,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const scratchedGridRef = useRef(new Uint8Array(GRID_COLS * GRID_ROWS));
  const isDrawingRef = useRef(false);
  const hasStartedRef = useRef(false);
  const revealedRef = useRef(isScratched);
  const [percent, setPercent] = useState(isScratched ? 100 : 0);
  const [fadingOut, setFadingOut] = useState(false);

  const audioRef = useRef(null);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  useEffect(() => {
    revealedRef.current = isScratched;
    hasStartedRef.current = isScratched;
    if (isScratched) {
      setPercent(100);
      setFadingOut(false);
    } else {
      scratchedGridRef.current.fill(0);
      setPercent(0);
      setFadingOut(false);
    }
    setVoicePlaying(false);
    setVoiceError("");
  }, [dayInfo.day, isScratched]);

  // Paint the realistic frost cover onto the canvas
  useEffect(() => {
    if (isScratched) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const paintFrost = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);

      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const w = rect.width;
      const h = rect.height;

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#1d2842");
      grad.addColorStop(0.35, "#334163");
      grad.addColorStop(0.7, "#27234a");
      grad.addColorStop(1, "#1a2038");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const shimmer = ctx.createRadialGradient(
        w * 0.3,
        h * 0.25,
        10,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.8
      );
      shimmer.addColorStop(0, "rgba(255, 255, 255, 0.28)");
      shimmer.addColorStop(0.5, "rgba(186, 230, 253, 0.14)");
      shimmer.addColorStop(1, "rgba(243, 208, 139, 0.08)");
      ctx.fillStyle = shimmer;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 140; i++) {
        const rx = Math.random() * w;
        const ry = Math.random() * h;
        const r = Math.random() * 2.2 + 0.4;
        ctx.fillStyle = i % 5 === 0 ? "rgba(243, 208, 139, 0.45)" : "rgba(255, 255, 255, 0.35)";
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        const sx = Math.random() * w;
        const sy = Math.random() * h;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (Math.random() - 0.5) * 70, sy + (Math.random() - 0.5) * 70);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.font = "600 13px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("❄️  ПРОТРИ ИНЕЙ ПАЛЬЦЕМ  ❄️", w / 2, h / 2 - 8);
      ctx.fillStyle = "rgba(243, 208, 139, 0.85)";
      ctx.font = "500 11px 'JetBrains Mono', monospace";
      ctx.fillText(`РЕЙС SV-2027 • ${dayInfo.dateLabel.toUpperCase()}`, w / 2, h / 2 + 16);
    };

    paintFrost();
    const ro = new ResizeObserver(() => {
      if (!revealedRef.current && !hasStartedRef.current) paintFrost();
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [dayInfo.day, dayInfo.dateLabel, isScratched]);

  const scratchAt = (clientX, clientY) => {
    if (revealedRef.current || fadingOut) return;
    hasStartedRef.current = true;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const ctx = canvas.getContext("2d");
    const dpr = canvas.width / rect.width;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "destination-out";

    const brushRadius = 28;
    const g = ctx.createRadialGradient(x, y, brushRadius * 0.35, x, y, brushRadius);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, brushRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const col = Math.floor((x / rect.width) * GRID_COLS);
    const row = Math.floor((y / rect.height) * GRID_ROWS);
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        const c = col + dc;
        const r = row + dr;
        if (c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS) {
          scratchedGridRef.current[r * GRID_COLS + c] = 1;
        }
      }
    }

    let filled = 0;
    const grid = scratchedGridRef.current;
    for (let i = 0; i < grid.length; i++) filled += grid[i];
    const pct = Math.round((filled / grid.length) * 100);
    setPercent(pct);

    if (pct >= 42 && !revealedRef.current) {
      triggerReveal();
    }
  };

  const triggerReveal = () => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setFadingOut(true);
    setPercent(100);
    setTimeout(() => {
      onRevealed(dayInfo.day);
    }, 300);
  };

  const toggleVoice = () => {
    if (!audioRef.current) return;
    setVoiceError("");
    if (voicePlaying) {
      audioRef.current.pause();
      setVoicePlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setVoicePlaying(true))
        .catch(() => {
          setVoicePlaying(false);
          setVoiceError("Этот браузер не смог воспроизвести формат аудио.");
        });
    }
  };

  const activeTitle = customContent?.title || dayInfo.title;
  const activeNote = customContent?.note || dayInfo.note;
  const activeCoupon =
    customContent?.couponTitle
      ? {
          title: customContent.couponTitle,
          desc: customContent.couponDesc || "Персональный талон от Капитана ✨",
        }
      : dayInfo.coupon;
  const activePhoto = customContent?.photo || null;
  const activeVoice = customContent?.voice || null;

  const isOverlayHidden = isScratched || fadingOut;

  return (
    <div ref={containerRef} className="relative gold-ticket rounded-3xl overflow-hidden">
      {/* Underlying Revealed Boarding Card Content */}
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-300/15 border border-amber-200/30 text-[10px] font-mono font-bold text-amber-200 tracking-wider">
              {dayInfo.dateLabel.toUpperCase()}
            </span>
            <span className="px-2 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-pink-200/80">
              {dayInfo.gate}
            </span>
          </div>
          {isScratched && (
            <span className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-emerald-300/90">
              <Check size={12} /> Открыто
            </span>
          )}
        </div>

        <h3 className="font-heading italic text-xl sm:text-2xl text-amber-100 mb-3 leading-snug">
          {activeTitle}
        </h3>

        <p className="text-sm sm:text-[15px] leading-relaxed text-purple-100/90 whitespace-pre-line">
          {activeNote}
        </p>

        {/* Optional Photo from Captain Suren */}
        {activePhoto && (
          <div className="mt-4 rounded-2xl overflow-hidden border border-amber-200/25 shadow-lg bg-black/30">
            <img src={activePhoto} alt="Сюрприз" className="w-full max-h-72 object-cover" />
          </div>
        )}

        {/* Optional Voice Message from Captain Suren */}
        {activeVoice && (
          <div className="mt-4 rounded-2xl bg-white/8 border border-pink-300/25 p-3.5">
            <div className="flex items-center gap-3">
              <audio
                ref={audioRef}
                src={activeVoice}
                onEnded={() => setVoicePlaying(false)}
                className="hidden"
              />
              <button
                type="button"
                onClick={toggleVoice}
                className="w-10 h-10 rounded-full btn-flight flex items-center justify-center shrink-0"
              >
                {voicePlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-pink-200">
                  <Volume2 size={14} /> Голосовое от Сурена
                </div>
                <p className="text-[11px] text-purple-200/60 truncate">
                  {voicePlaying ? "Слушаем..." : "Нажми, чтобы послушать"}
                </p>
              </div>
            </div>
            {voiceError && <p className="text-[11px] text-rose-300 mt-2">{voiceError}</p>}
          </div>
        )}

        {/* Priceless Zero-Budget Coupon */}
        {activeCoupon && (
          <div className="mt-5 pt-4 ticket-perforation">
            <div className="rounded-2xl bg-gradient-to-br from-amber-300/12 via-pink-400/10 to-purple-500/10 border border-amber-200/30 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-amber-200 font-semibold text-sm">
                  <Ticket size={16} className="shrink-0" />
                  <span>{activeCoupon.title}</span>
                </div>
              </div>
              <p className="text-xs text-purple-100/80 mt-2 leading-relaxed">{activeCoupon.desc}</p>

              <div className="mt-3">
                {couponRedeemedAt ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-[11px] font-medium">
                    <Sparkles size={12} />
                    Активирован{couponRedeemedBy === "vika" ? " Викой" : ""} (
                    {new Date(couponRedeemedAt).toLocaleDateString("ru-RU")})
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRedeemCoupon(dayInfo.day, activeCoupon.title)}
                    className="btn-flight px-4 py-2.5 rounded-full text-xs tracking-wide inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles size={13} />
                    {userRole === "vika" ? "Активировать талон ✨" : "Отметить активацию ✨"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Frost Scratch Canvas Overlay */}
      {!isScratched && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: fadingOut ? 0 : 1 }}
          transition={{ duration: 0.3 }}
          className={`absolute inset-0 z-20 ${isOverlayHidden ? "pointer-events-none" : ""}`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              isDrawingRef.current = true;
              if (e.currentTarget.setPointerCapture) {
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}
              }
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!isDrawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              isDrawingRef.current = false;
            }}
            onPointerCancel={() => {
              isDrawingRef.current = false;
            }}
            style={{ touchAction: "none" }}
            className="w-full h-full cursor-crosshair block"
          />

          {/* Quick melt button for convenience */}
          <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none">
            <button
              type="button"
              onClick={triggerReveal}
              className="pointer-events-auto px-3.5 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-[11px] text-white/85 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Snowflake size={12} className="text-sky-200" />
              {percent > 5 ? `Растоплено ${percent}% • Открыть` : "Растопить иней"}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
