import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plane,
  Heart,
  Lock,
  LogOut,
  Music,
  Pause,
  Play,
  Sparkles,
  Ticket,
  Map,
  Gift,
  Wand2,
  ChevronLeft,
  ChevronRight,
  SkipForward,
} from "lucide-react";

import { dbRef, onValue, push, remove, set, update, PASSWORDS } from "./firebase";
import {
  FLIGHT_DAYS,
  TOTAL_DAYS,
  formatCountdown,
  getMsUntilNextUnlock,
  getRealUnlockedDay,
  getTogetherDuration,
} from "./data/flightData";

import SpaceFlightScene from "./components/SpaceFlightScene";
import FrostScratchCard from "./components/FrostScratchCard";
import SyncForTwoCard from "./components/SyncForTwoCard";
import TripCapsuleTab from "./components/TripCapsuleTab";
import PassportMapTab from "./components/PassportMapTab";
import BoardingCeremonyModal from "./components/BoardingCeremonyModal";
import CaptainPanelModal from "./components/CaptainPanelModal";

const TRACKS = [
  { label: "Sting", src: "./music/sting.mp3" },
  { label: "Celentano", src: "./music/celentano.mp3" },
];

function SnowBackdrop() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 28 }).map((_, i) => ({
        id: i,
        left: `${(i * 3.7 + (i % 5) * 4) % 100}%`,
        size: 3 + (i % 4) * 1.5,
        duration: `${9 + (i % 7) * 2}s`,
        delay: `-${(i * 1.3) % 10}s`,
      })),
    []
  );

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      {flakes.map((f) => (
        <div
          key={f.id}
          className="snow-flake"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDuration: f.duration,
            animationDelay: f.delay,
          }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [userRole, setUserRole] = useState(() => localStorage.getItem("reys2027Role") || "");
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem("reys2027Role")));
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Live clock tick (1 sec)
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Firebase synced state
  const [flightState, setFlightState] = useState({
    customDays: {},
    scratched: {},
    answers: {},
    vibes: {},
    coupons: {},
    wishes: {},
    playlist: {},
    pulses: {},
    presence: {},
    settings: {},
    ceremony: {},
  });

  // UI state
  const [activeTab, setActiveTab] = useState("today"); // 'today' | 'map' | 'capsule'
  const [previewDayOverride, setPreviewDayOverride] = useState(null);
  const [selectedDay, setSelectedDay] = useState(() => getRealUnlockedDay(Date.now()));
  const [burstKey, setBurstKey] = useState(0);
  const [ceremonyOpen, setCeremonyOpen] = useState(false);
  const [captainOpen, setCaptainOpen] = useState(false);
  const [localSvScratched, setLocalSvScratched] = useState({});
  const [pulseToast, setPulseToast] = useState(null);
  const [dismissedPulseAt, setDismissedPulseAt] = useState(() =>
    Number(localStorage.getItem("reys2027DismissedPulse") || 0)
  );

  // Music player
  const audioRef = useRef(null);
  const [trackIdx, setTrackIdx] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  const realUnlockedDay = getRealUnlockedDay(nowMs);
  const effectiveUnlockedDay =
    userRole === "sv" && previewDayOverride ? previewDayOverride : realUnlockedDay;

  useEffect(() => {
    setSelectedDay((prev) => {
      if (userRole === "sv" && previewDayOverride) return previewDayOverride;
      return Math.min(Math.max(1, prev), effectiveUnlockedDay);
    });
  }, [effectiveUnlockedDay, previewDayOverride, userRole]);

  // Subscribe to Firebase root
  useEffect(() => {
    if (!isAuthenticated) return;
    const unsub = onValue(dbRef(), (snap) => {
      const val = snap.val() || {};
      setFlightState({
        customDays: val.customDays || {},
        scratched: val.scratched || {},
        answers: val.answers || {},
        vibes: val.vibes || {},
        coupons: val.coupons || {},
        wishes: val.wishes || {},
        playlist: val.playlist || {},
        pulses: val.pulses || {},
        presence: val.presence || {},
        settings: val.settings || {},
        ceremony: val.ceremony || {},
      });
    });
    return () => unsub();
  }, [isAuthenticated]);

  // Presence heartbeat while logged in
  useEffect(() => {
    if (!isAuthenticated || !userRole) return;
    const ping = () => {
      update(dbRef(`presence/${userRole}`), {
        lastSeen: Date.now(),
        online: true,
      });
    };
    ping();
    const interval = setInterval(ping, 30000);
    const onVis = () => {
      if (document.visibilityState === "visible") ping();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [isAuthenticated, userRole]);

  // Trigger Dec 5, Dec 28 Yerevan Arrival, or Dec 31 NYE Ceremony automatically for Vika
  useEffect(() => {
    if (!isAuthenticated || userRole !== "vika") return;
    const c = flightState.ceremony?.vika || {};
    if (realUnlockedDay >= 27 && !c.finaleStamped) {
      setCeremonyOpen(true);
    } else if (realUnlockedDay >= 24 && realUnlockedDay < 27 && !c.yerevanStamped) {
      setCeremonyOpen(true);
    } else if (!c.startStamped) {
      setCeremonyOpen(true);
    }
  }, [isAuthenticated, userRole, realUnlockedDay, flightState.ceremony]);

  // Detect partner heat pulse
  useEffect(() => {
    if (!isAuthenticated || !userRole) return;
    const partner = userRole === "vika" ? "sv" : "vika";
    const pTime = flightState.pulses?.[partner]?.at || 0;
    const sixHoursAgo = Date.now() - 6 * 3600 * 1000;
    if (pTime > sixHoursAgo && pTime > dismissedPulseAt) {
      setPulseToast({
        fromName: partner === "sv" ? "Сурен" : "Вика",
        at: pTime,
      });
    } else {
      setPulseToast(null);
    }
  }, [isAuthenticated, userRole, flightState.pulses, dismissedPulseAt]);

  // Audio playback
  useEffect(() => {
    if (!audioRef.current) return;
    if (isMusicPlaying) {
      audioRef.current.play().catch(() => setIsMusicPlaying(false));
    } else {
      audioRef.current.pause();
    }
  }, [isMusicPlaying, trackIdx]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!userRole) {
      setAuthError("Выбери пассажира");
      return;
    }
    if (password.trim() === PASSWORDS[userRole]) {
      localStorage.setItem("reys2027Role", userRole);
      setAuthError("");
      setIsAuthenticated(true);
      setSelectedDay(getRealUnlockedDay(Date.now()));
      setBurstKey((k) => k + 1);
    } else {
      setAuthError("Неверный секретный код");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("reys2027Role");
    setIsAuthenticated(false);
    setUserRole("");
    setPassword("");
    setIsMusicPlaying(false);
    setPreviewDayOverride(null);
  };

  // Actions
  const handleRevealDay = (day) => {
    setBurstKey((k) => k + 1);
    if (userRole === "vika") {
      set(dbRef(`scratched/vika/${day}`), { at: Date.now() });
    } else {
      setLocalSvScratched((prev) => ({ ...prev, [day]: true }));
    }
  };

  const handleRedeemCoupon = (day, couponTitle) => {
    setBurstKey((k) => k + 1);
    set(dbRef(`coupons/${day}`), {
      title: couponTitle,
      redeemedBy: userRole,
      at: Date.now(),
    });
  };

  const handleSubmitAnswer = (day, role, text) => {
    set(dbRef(`answers/${day}/${role}`), text);
    const partner = role === "vika" ? "sv" : "vika";
    if (flightState.answers?.[day]?.[partner]) {
      setBurstKey((k) => k + 1);
    }
  };

  const handleSelectVibe = (day, role, option) => {
    set(dbRef(`vibes/${day}/${role}`), option);
  };

  const handleAddWish = (role, text) => {
    setBurstKey((k) => k + 1);
    push(dbRef("wishes"), { from: role, text, createdAt: Date.now() });
  };

  const handleAddTrack = (role, title, note) => {
    push(dbRef("playlist"), { from: role, title, note, createdAt: Date.now() });
  };

  const handleDeleteTrack = (id) => {
    remove(dbRef(`playlist/${id}`));
  };

  const handleSendPulse = () => {
    setBurstKey((k) => k + 1);
    set(dbRef(`pulses/${userRole}`), { at: Date.now() });
    if (pulseToast) {
      localStorage.setItem("reys2027DismissedPulse", String(pulseToast.at));
      setDismissedPulseAt(pulseToast.at);
      setPulseToast(null);
    }
  };

  const milestoneMode =
    effectiveUnlockedDay >= 27 ? "nye" : effectiveUnlockedDay >= 24 ? "yerevan" : "start";

  const handleConfirmCeremonyStamp = () => {
    setBurstKey((k) => k + 1);
    if (userRole === "vika") {
      const payload = { at: Date.now(), startStamped: true };
      if (realUnlockedDay >= 24) payload.yerevanStamped = true;
      if (realUnlockedDay >= 27) payload.finaleStamped = true;
      update(dbRef("ceremony/vika"), payload);
    }
    setCeremonyOpen(false);
  };

  const handleSaveCustomDay = (day, payload) => {
    set(dbRef(`customDays/${day}`), payload);
  };

  const handleClearCustomDay = (day) => {
    remove(dbRef(`customDays/${day}`));
  };

  const handleSaveSettings = (nextSettings) => {
    set(dbRef("settings"), nextSettings);
  };

  const handleResetVikaTests = () => {
    remove(dbRef("scratched/vika"));
    remove(dbRef("ceremony/vika"));
    setLocalSvScratched({});
  };

  // Timers
  const yerevanArrivalMs = new Date("2026-12-28T00:00:00+04:00").getTime();
  const nyeTargetMs = new Date("2027-01-01T00:00:00+04:00").getTime();
  const stayEndMs = new Date("2027-01-03T23:59:59+04:00").getTime();

  const arrivalCountdown = formatCountdown(Math.max(0, yerevanArrivalMs - nowMs));
  const nyCountdown = formatCountdown(Math.max(0, nyeTargetMs - nowMs));
  const stayCountdown = formatCountdown(Math.max(0, stayEndMs - nowMs));

  const heroTimer =
    effectiveUnlockedDay < 24
      ? { label: "До встречи в Ереване (28 дек)", clock: arrivalCountdown }
      : effectiveUnlockedDay < 27
      ? { label: "Мы в Ереване! ✨ До 2027 года", clock: nyCountdown }
      : effectiveUnlockedDay === 27
      ? { label: "Новогодняя ночь в Ереване 🥂", clock: nyCountdown }
      : { label: "С 2027 в Ереване! ✨ Ещё вместе", clock: stayCountdown };

  const msUntilNext = getMsUntilNextUnlock(nowMs);
  const together = getTogetherDuration(nowMs);

  const dayInfo = FLIGHT_DAYS[selectedDay - 1] || FLIGHT_DAYS[0];
  const customDayContent = flightState.customDays?.[selectedDay] || {};
  const isDayScratched =
    userRole === "vika"
      ? Boolean(flightState.scratched?.vika?.[selectedDay])
      : Boolean(localSvScratched[selectedDay]);

  const vikaScratchedMap = flightState.scratched?.vika || {};
  const activeScratchedMap = userRole === "vika" ? vikaScratchedMap : localSvScratched;

  const partnerRole = userRole === "vika" ? "sv" : "vika";
  const partnerLastSeenMs = flightState.presence?.[partnerRole]?.lastSeen || 0;
  const isPartnerOnlineNow = nowMs - partnerLastSeenMs < 75000;

  // ═════════════════════════════════════════════════════════
  // LOGIN GATE SCREEN
  // ═════════════════════════════════════════════════════════
  if (!isAuthenticated) {
    return (
      <div className="min-h-[100dvh] aurora-bg relative overflow-hidden flex flex-col items-center justify-center p-4 font-body">
        <SnowBackdrop />
        <SpaceFlightScene unlockedDay={realUnlockedDay} selectedDay={1} burstKey={burstKey} />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 w-full max-w-sm"
        >
          {/* Countdown chip */}
          <div className="flex justify-center mb-4">
            <div className="flight-glass rounded-full px-4 py-1.5 flex items-center gap-2 text-[11px] font-mono text-amber-200">
              <Heart size={12} className="text-pink-300 fill-pink-300 animate-pulse" />
              <span>5 авг → 5 дек • {together.days} дн вместе</span>
            </div>
          </div>

          <form onSubmit={handleLogin} className="gold-ticket rounded-[32px] p-6 sm:p-8 flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-amber-300/10 border border-amber-200/30 flex items-center justify-center mb-4">
              <Plane className="w-6 h-6 text-amber-200 rotate-45" />
            </div>

            <div className="text-[10px] font-mono uppercase tracking-[4px] text-amber-200/80 mb-1">
              Кемерово ➔ Ереван • 28.12–03.01
            </div>
            <h1 className="font-heading italic text-3xl text-white mb-1">Рейс SV-2027</h1>
            <p className="text-xs text-purple-200/65 text-center mb-6">
              {realUnlockedDay < 24
                ? `До встречи в Ереване: ${arrivalCountdown.days}д ${String(arrivalCountdown.hours).padStart(2, "0")}ч ${String(arrivalCountdown.mins).padStart(2, "0")}м`
                : "Вы вместе в новогоднем Ереване ✨"}
            </p>

            <div className="grid grid-cols-2 gap-3 w-full mb-4">
              {[
                ["vika", "Я — Вика"],
                ["sv", "Я — Сурен"],
              ].map(([role, label]) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setUserRole(role)}
                  className={`py-3 rounded-2xl border text-sm font-medium transition-all ${
                    userRole === role
                      ? "bg-amber-300/20 border-amber-200 text-amber-100 shadow-[0_0_20px_rgba(243,208,139,0.2)]"
                      : "bg-white/5 border-white/15 text-purple-100/65 hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative w-full mb-3">
              <Lock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-200/50" />
              <input
                type="password"
                inputMode="numeric"
                placeholder="Секретный код..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-black/35 border border-white/15 focus:border-amber-200/60 text-center text-white font-mono tracking-[4px] placeholder:tracking-normal placeholder:font-body placeholder:text-purple-200/35 focus:outline-none"
              />
            </div>

            {authError && <p className="text-xs text-rose-300 mb-3">{authError}</p>}

            <button
              type="submit"
              className="btn-flight w-full py-3.5 rounded-2xl text-xs uppercase tracking-[2px] mt-1"
            >
              Вылететь в сказку ✦
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  // ═════════════════════════════════════════════════════════
  // MAIN BOARDING DASHBOARD
  // ═════════════════════════════════════════════════════════
  return (
    <div className="min-h-[100dvh] h-[100dvh] aurora-bg relative overflow-hidden flex flex-col font-body">
      <SnowBackdrop />
      <SpaceFlightScene
        unlockedDay={effectiveUnlockedDay}
        selectedDay={selectedDay}
        burstKey={burstKey}
      />

      <audio
        ref={audioRef}
        src={TRACKS[trackIdx].src}
        loop
        preload="none"
      />

      {/* Modals */}
      <BoardingCeremonyModal
        isOpen={ceremonyOpen}
        onClose={() => setCeremonyOpen(false)}
        onConfirmStamp={handleConfirmCeremonyStamp}
        togetherDays={together.days}
        milestoneMode={milestoneMode}
        userName={userRole === "vika" ? "Вика (VIP)" : "Сурен (Капитан)"}
        tripTargetLabel={flightState.settings?.tripTargetLabel || "Ереван ✨"}
      />

      {userRole === "sv" && (
        <CaptainPanelModal
          isOpen={captainOpen}
          onClose={() => setCaptainOpen(false)}
          customDays={flightState.customDays}
          vikaScratched={vikaScratchedMap}
          redeemedCoupons={flightState.coupons}
          vibes={flightState.vibes}
          presence={flightState.presence}
          settings={flightState.settings}
          previewDayOverride={previewDayOverride}
          onSetPreviewDayOverride={setPreviewDayOverride}
          onSaveCustomDay={handleSaveCustomDay}
          onClearCustomDay={handleClearCustomDay}
          onSaveSettings={handleSaveSettings}
          onResetVikaTests={handleResetVikaTests}
        />
      )}

      {/* TOP BAR */}
      <header className="relative z-20 shrink-0 px-3 sm:px-6 pt-[calc(env(safe-area-inset-top,0.4rem)+0.5rem)] pb-2">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          {/* Left: Logout + Boarding Ticket */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleLogout}
              className="flight-glass px-2.5 py-2 rounded-full text-purple-100/70 hover:text-white flex items-center gap-1 text-[10px] font-mono"
              title="Выйти"
            >
              <LogOut size={13} />
            </button>
            <button
              onClick={() => setCeremonyOpen(true)}
              className="flight-glass px-3 py-2 rounded-full text-amber-200 hover:text-amber-100 flex items-center gap-1.5 text-[11px] font-mono"
              title="Посадочный талон"
            >
              <Ticket size={13} />
              <span className="hidden sm:inline">Билет</span>
            </button>
          </div>

          {/* Center: Live Heart Pulse Button */}
          <button
            onClick={handleSendPulse}
            className="relative flight-glass px-3.5 py-1.5 rounded-full flex items-center gap-2 border-pink-300/30 hover:border-pink-300/60 transition-colors"
          >
            <span className="relative flex h-2.5 w-2.5">
              {isPartnerOnlineNow && (
                <span className="heart-ripple absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  isPartnerOnlineNow ? "bg-emerald-400" : "bg-pink-400"
                }`}
              />
            </span>
            <span className="text-[11px] font-medium text-pink-100">
              {isPartnerOnlineNow
                ? `${partnerRole === "sv" ? "Сурен" : "Вика"} рядом 💓`
                : "Послать тепло 💓"}
            </span>
          </button>

          {/* Right: Music + Wizard Panel (sv only) */}
          <div className="flex items-center gap-1.5">
            {userRole === "sv" && (
              <button
                onClick={() => setCaptainOpen(true)}
                className="px-3 py-2 rounded-full bg-amber-300/20 border border-amber-200/50 text-amber-100 text-[11px] font-medium flex items-center gap-1.5"
              >
                <Wand2 size={13} />
                <span className="hidden sm:inline">Пульт</span>
              </button>
            )}

            <div className="flight-glass rounded-full px-2.5 py-1.5 flex items-center gap-1.5">
              <button
                onClick={() => setIsMusicPlaying((p) => !p)}
                className="flex items-center gap-1 text-pink-200 hover:text-white"
                title="Музыка"
              >
                {isMusicPlaying ? <Pause size={13} /> : <Play size={13} />}
                <span className="text-[10px] font-mono hidden sm:inline">
                  {TRACKS[trackIdx].label}
                </span>
              </button>
              <button
                onClick={() => setTrackIdx((i) => (i + 1) % TRACKS.length)}
                className="text-purple-200/60 hover:text-amber-200 pl-1 border-l border-white/10"
                title="Сменить трек"
              >
                <SkipForward size={12} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN SCROLLABLE CONTENT */}
      <main className="relative z-10 flex-1 overflow-y-auto px-3 sm:px-6 pb-28">
        <div className="max-w-2xl mx-auto space-y-4 pt-1">
          {/* Incoming Heart Pulse Toast */}
          <AnimatePresence>
            {pulseToast && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="rounded-2xl bg-gradient-to-r from-pink-500/25 via-rose-400/20 to-amber-300/20 border border-pink-300/40 px-4 py-3 flex items-center justify-between gap-3 backdrop-blur-xl"
              >
                <div className="flex items-center gap-2.5">
                  <Heart size={16} className="text-pink-300 fill-pink-300 animate-pulse shrink-0" />
                  <p className="text-xs text-white">
                    <strong>{pulseToast.fromName}</strong> только что подумал(а) о тебе и передал(а) тепло ✨
                  </p>
                </div>
                <button
                  onClick={handleSendPulse}
                  className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-medium text-pink-100 shrink-0"
                >
                  Взаимно ❤️
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Preview warning for Suren */}
          {userRole === "sv" && previewDayOverride && (
            <div className="rounded-2xl bg-amber-400/15 border border-amber-300/40 px-4 py-2 text-xs text-amber-100 flex items-center justify-between">
              <span>🛠 Режим теста Сурена: смотришь День {previewDayOverride}</span>
              <button
                onClick={() => setPreviewDayOverride(null)}
                className="underline font-medium"
              >
                Вернуть реальную дату
              </button>
            </div>
          )}

          {/* FLIGHT TELEMETRY & COUNTDOWN HERO BAR */}
          <div className="flight-glass rounded-3xl px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[2px] text-amber-200/80">
                {heroTimer.label}
              </div>
              <div className="font-mono text-base sm:text-lg font-bold text-white tracking-wider mt-0.5">
                {String(heroTimer.clock.days).padStart(2, "0")}д :{" "}
                {String(heroTimer.clock.hours).padStart(2, "0")}ч :{" "}
                {String(heroTimer.clock.mins).padStart(2, "0")}м :{" "}
                <span className="text-pink-300">{String(heroTimer.clock.secs).padStart(2, "0")}с</span>
              </div>
            </div>

            {/* Day Switcher */}
            <div className="flex items-center gap-2 ml-auto">
              <button
                disabled={selectedDay <= 1}
                onClick={() => {
                  setActiveTab("today");
                  setSelectedDay((d) => Math.max(1, d - 1));
                }}
                className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 disabled:opacity-25 flex items-center justify-center text-white"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="text-center min-w-[82px]">
                <div className="text-xs font-mono font-bold text-amber-200">
                  День {selectedDay} / {TOTAL_DAYS}
                </div>
                <div className="text-[10px] text-purple-200/60">{dayInfo.dateLabel}</div>
              </div>
              <button
                disabled={selectedDay >= effectiveUnlockedDay}
                onClick={() => {
                  setActiveTab("today");
                  setSelectedDay((d) => Math.min(effectiveUnlockedDay, d + 1));
                }}
                className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 disabled:opacity-25 flex items-center justify-center text-white"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* ACTIVE TAB VIEW */}
          {activeTab === "today" && (
            <div className="space-y-4">
              <FrostScratchCard
                key={selectedDay}
                dayInfo={dayInfo}
                customContent={customDayContent}
                isScratched={isDayScratched}
                couponRedeemedAt={flightState.coupons?.[selectedDay]?.at}
                userRole={userRole}
                onRevealed={handleRevealDay}
                onRedeemCoupon={handleRedeemCoupon}
              />

              <SyncForTwoCard
                dayInfo={dayInfo}
                customQuestion={customDayContent?.question}
                answers={flightState.answers?.[selectedDay] || {}}
                vibeSelection={flightState.vibes?.[selectedDay] || {}}
                userRole={userRole}
                onSubmitAnswer={handleSubmitAnswer}
                onSelectVibe={handleSelectVibe}
              />
            </div>
          )}

          {activeTab === "map" && (
            <PassportMapTab
              unlockedDay={effectiveUnlockedDay}
              selectedDay={selectedDay}
              scratchedMap={activeScratchedMap}
              answersMap={flightState.answers}
              redeemedCoupons={flightState.coupons}
              msUntilNext={msUntilNext}
              onSelectDay={(d) => {
                setSelectedDay(d);
                setActiveTab("today");
              }}
            />
          )}

          {activeTab === "capsule" && (
            <TripCapsuleTab
              userRole={userRole}
              capsuleUnlocked={effectiveUnlockedDay >= 27}
              wishes={flightState.wishes}
              playlist={flightState.playlist}
              onAddWish={handleAddWish}
              onAddTrack={handleAddTrack}
              onDeleteTrack={handleDeleteTrack}
            />
          )}
        </div>
      </main>

      {/* BOTTOM FLOATING NAVIGATION DOCK */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 pb-[calc(env(safe-area-inset-bottom,0.5rem)+0.75rem)] px-4 pointer-events-none">
        <div className="max-w-md mx-auto flight-glass rounded-full p-1.5 flex items-center justify-between gap-1 pointer-events-auto shadow-2xl">
          {[
            { id: "today", label: "Сегодня", icon: Sparkles },
            { id: "map", label: "Маршрут", icon: Map },
            { id: "capsule", label: "Капсула", icon: Gift },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2.5 px-3 rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? "btn-flight shadow-md"
                    : "text-purple-100/70 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
