import React, { useState } from "react";
import { Lock, Check, Sparkles, Heart, Ticket, Calendar, Plane } from "lucide-react";
import { FLIGHT_DAYS, TOTAL_DAYS, formatCountdown } from "../data/flightData";

export default function PassportMapTab({
  unlockedDay,
  selectedDay,
  scratchedMap = {},
  answersMap = {},
  redeemedCoupons = {},
  msUntilNext,
  onSelectDay,
}) {
  const [lockedPreview, setLockedPreview] = useState(null);

  const openedCount = Object.keys(scratchedMap).length;
  const syncedCount = FLIGHT_DAYS.filter(
    (d) => answersMap?.[d.day]?.sv?.trim() && answersMap?.[d.day]?.vika?.trim()
  ).length;
  const couponsCount = Object.keys(redeemedCoupons).length;

  const nextClock = formatCountdown(msUntilNext);

  return (
    <div className="space-y-4">
      {/* Passport Progress Summary */}
      <div className="gold-ticket rounded-3xl p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-amber-200 font-mono text-xs uppercase tracking-widest">
            <Calendar size={14} />
            <span>Паспорт Рейса 05.12 → 03.01</span>
          </div>
          <span className="text-[11px] font-mono text-pink-200">
            {unlockedDay} / {TOTAL_DAYS} открыто
          </span>
        </div>

        {/* Flight progress bar */}
        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden mb-4">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-pink-300 to-amber-200 transition-all duration-700"
            style={{ width: `${Math.round((unlockedDay / TOTAL_DAYS) * 100)}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-black/30 border border-white/10 py-2.5 px-2">
            <div className="text-lg font-mono font-bold text-amber-200">{openedCount}</div>
            <div className="text-[10px] text-purple-200/60">Штампов ❄️</div>
          </div>
          <div className="rounded-2xl bg-black/30 border border-white/10 py-2.5 px-2">
            <div className="text-lg font-mono font-bold text-pink-200">{syncedCount}</div>
            <div className="text-[10px] text-purple-200/60">Синхронов ❤️</div>
          </div>
          <div className="rounded-2xl bg-black/30 border border-white/10 py-2.5 px-2">
            <div className="text-lg font-mono font-bold text-emerald-200">{couponsCount}</div>
            <div className="text-[10px] text-purple-200/60">Талонов ✨</div>
          </div>
        </div>
      </div>

      {/* Teaser Banner when clicking a future locked day */}
      {lockedPreview && (
        <div className="flight-glass rounded-2xl p-4 border-amber-200/30 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-amber-200 uppercase">
              {lockedPreview.dateLabel} • Скоро откроется
            </div>
            <p className="text-xs text-white/90 mt-0.5">{lockedPreview.teaser}</p>
            <p className="text-[10px] font-mono text-purple-200/60 mt-1">
              Следующий билет через {String(nextClock.hours).padStart(2, "0")}ч{" "}
              {String(nextClock.mins).padStart(2, "0")}м
            </p>
          </div>
          <Lock size={16} className="text-amber-200/60 shrink-0" />
        </div>
      )}

      {/* 30-Day Boarding Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
        {FLIGHT_DAYS.map((d) => {
          const isUnlocked = d.day <= unlockedDay;
          const isSelected = d.day === selectedDay;
          const isScratched = Boolean(scratchedMap?.[d.day]);
          const bothSynced = Boolean(answersMap?.[d.day]?.sv && answersMap?.[d.day]?.vika);
          const hasCoupon = Boolean(d.coupon);
          const isYerevanArrival = d.day === 24;
          const isNYE = d.day === 27;
          const isFinale = d.day === 30;
          const isSpecialMilestone = isYerevanArrival || isNYE || isFinale;

          return (
            <button
              key={d.day}
              onClick={() => {
                if (isUnlocked) {
                  setLockedPreview(null);
                  onSelectDay(d.day);
                } else {
                  setLockedPreview(d);
                }
              }}
              className={`relative rounded-2xl p-3 text-left transition-all border ${
                isSelected
                  ? "bg-gradient-to-br from-amber-300/25 to-pink-400/20 border-amber-200 shadow-[0_0_24px_rgba(243,208,139,0.22)]"
                  : isUnlocked
                  ? isSpecialMilestone
                    ? "bg-amber-300/10 border-amber-200/35 hover:bg-amber-300/15"
                    : "bg-white/7 border-white/15 hover:bg-white/12"
                  : isSpecialMilestone
                  ? "bg-amber-300/5 border-amber-200/20 opacity-75 hover:opacity-90"
                  : "bg-black/25 border-white/8 opacity-55 hover:opacity-75"
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[10px] font-mono font-bold text-amber-200/90">
                  {d.shortDate}
                </span>
                {isUnlocked ? (
                  isScratched ? (
                    <Check size={12} className="text-emerald-300" />
                  ) : (
                    <Sparkles size={12} className="text-pink-300 animate-pulse" />
                  )
                ) : isYerevanArrival ? (
                  <Plane size={11} className="text-amber-200/80 rotate-45" />
                ) : (
                  <Lock size={11} className="text-purple-200/50" />
                )}
              </div>

              <div className="text-[11px] font-medium text-white/95 line-clamp-2 leading-tight min-h-[28px]">
                {isUnlocked
                  ? d.title
                  : isYerevanArrival
                  ? "Прилёт в Ереван ✈️"
                  : isNYE
                  ? "Новый Год 2027 🥂"
                  : isFinale
                  ? "Финал каникул ♾️"
                  : "Секретный день"}
              </div>

              <div className="flex items-center gap-1.5 mt-2 h-3">
                {bothSynced && <Heart size={10} className="text-pink-300 fill-pink-300" />}
                {hasCoupon && isUnlocked && <Ticket size={10} className="text-amber-200" />}
                {isYerevanArrival && (
                  <span className="text-[9px] font-mono text-amber-200 uppercase">Ереван</span>
                )}
                {isNYE && (
                  <span className="text-[9px] font-mono text-pink-200 uppercase">2027</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
