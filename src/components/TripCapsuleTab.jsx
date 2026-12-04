import React, { useState } from "react";
import { Lock, Unlock, Music, Plus, Sparkles, Trash2, Gift, Check } from "lucide-react";

export default function TripCapsuleTab({
  userRole,
  capsuleUnlocked,
  wishes = {},
  playlist = {},
  onAddWish,
  onAddTrack,
  onDeleteTrack,
}) {
  const [wishText, setWishText] = useState("");
  const [trackTitle, setTrackTitle] = useState("");
  const [trackNote, setTrackNote] = useState("");
  const [wishStatus, setWishStatus] = useState("");
  const [trackStatus, setTrackStatus] = useState("");

  const wishList = Object.entries(wishes).sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));
  const trackList = Object.entries(playlist).sort((a, b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));

  const handleWishSubmit = async (e) => {
    e.preventDefault();
    const clean = wishText.trim();
    if (!clean) return;
    setWishText("");
    const ok = await onAddWish(userRole, clean);
    setWishStatus(ok ? "Запечатано в капсулу ✨" : "Сохранено локально (проверь связь с базой)");
    setTimeout(() => setWishStatus(""), 2500);
  };

  const handleTrackSubmit = async (e) => {
    e.preventDefault();
    const cleanTitle = trackTitle.trim();
    const cleanNote = trackNote.trim();
    if (!cleanTitle) return;
    setTrackTitle("");
    setTrackNote("");
    const ok = await onAddTrack(userRole, cleanTitle, cleanNote);
    setTrackStatus(ok ? "Трек добавлен ✨" : "Сохранено локально (проверь связь с базой)");
    setTimeout(() => setTrackStatus(""), 2500);
  };

  return (
    <div className="space-y-5">
      {/* Time Capsule to Dec 31 */}
      <div className="gold-ticket rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-amber-200 font-mono text-xs uppercase tracking-widest">
            {capsuleUnlocked ? <Unlock size={14} className="text-emerald-300" /> : <Lock size={14} />}
            <span>Капсула на 31.12</span>
          </div>
          <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-300/15 text-amber-200 border border-amber-200/25">
            {capsuleUnlocked ? "Открыта ✦" : `${wishList.length} в сейфе`}
          </span>
        </div>

        <h3 className="font-heading italic text-xl text-white mb-1.5">
          {capsuleUnlocked ? "Тайны нашего декабря раскрыты ✨" : "Письма и желания в Новогоднюю ночь"}
        </h3>
        <p className="text-xs text-purple-100/70 leading-relaxed mb-4">
          {capsuleUnlocked
            ? "Все записки, которые вы прятали весь месяц, наконец открыты. Читайте вместе!"
            : "Напиши сюда желание, обещание или секрет на 2027-й год. Текст спрячется в сейф и откроется только 31 декабря!"}
        </p>

        <form onSubmit={handleWishSubmit} className="space-y-2.5 mb-5">
          <textarea
            value={wishText}
            onChange={(e) => setWishText(e.target.value)}
            rows={2}
            placeholder="Моё желание или послание на 31 декабря..."
            className="w-full rounded-2xl bg-black/35 border border-amber-200/25 focus:border-amber-200/60 px-4 py-3 text-base sm:text-sm text-white placeholder:text-purple-200/40 focus:outline-none resize-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={!wishText.trim()}
              className="btn-flight w-full sm:w-auto px-5 py-2.5 rounded-full text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles size={13} /> Запечатать в капсулу
            </button>
            {wishStatus && (
              <span className="text-xs text-emerald-300 flex items-center gap-1">
                <Check size={13} /> {wishStatus}
              </span>
            )}
          </div>
        </form>

        {wishList.length > 0 && (
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {wishList.map(([id, item]) => {
              const authorLabel = item.from === "sv" ? "От Сурена" : "От Вики";
              const isMine = item.from === userRole;
              return (
                <div
                  key={id}
                  className="rounded-2xl bg-white/6 border border-white/10 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full ${
                          item.from === "sv"
                            ? "bg-amber-300/15 text-amber-200"
                            : "bg-pink-400/15 text-pink-200"
                        }`}
                      >
                        {authorLabel}
                      </span>
                      <span className="text-[10px] text-purple-200/45 font-mono">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString("ru-RU") : ""}
                      </span>
                    </div>
                    {capsuleUnlocked ? (
                      <p className="text-sm text-white/95 leading-relaxed whitespace-pre-line">{item.text}</p>
                    ) : (
                      <p className="text-xs text-purple-200/60 italic flex items-center gap-1.5">
                        <Lock size={11} className="text-amber-300/70" />
                        {isMine ? "Твоё послание запечатано до 31 декабря ✨" : "Секрет откроется 31 декабря..."}
                      </p>
                    )}
                  </div>
                  <Gift size={15} className="text-amber-200/40 shrink-0 mt-1" />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Shared Soundtrack Playlist */}
      <div className="flight-glass rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-pink-200 font-mono text-xs uppercase tracking-widest">
            <Music size={14} />
            <span>Плейлист Рейса 2027</span>
          </div>
          <span className="text-[10px] font-mono text-purple-200/60">
            {trackList.length} треков
          </span>
        </div>

        <p className="text-xs text-purple-100/70 mb-4">
          Добавляйте любимые песни в дорогу и в Ереван — соберём идеальный саундтрек вдвоём.
        </p>

        <form onSubmit={handleTrackSubmit} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 mb-4">
          <input
            type="text"
            value={trackTitle}
            onChange={(e) => setTrackTitle(e.target.value)}
            placeholder="Исполнитель — Трек..."
            className="sm:col-span-3 rounded-2xl bg-black/30 border border-white/15 focus:border-pink-300/50 px-4 py-2.5 text-base sm:text-sm text-white placeholder:text-purple-200/40 focus:outline-none"
          />
          <input
            type="text"
            value={trackNote}
            onChange={(e) => setTrackNote(e.target.value)}
            placeholder="Когда включим? (по желанию)"
            className="sm:col-span-2 rounded-2xl bg-black/30 border border-white/15 focus:border-pink-300/50 px-4 py-2.5 text-base sm:text-xs text-white placeholder:text-purple-200/40 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!trackTitle.trim()}
            className="sm:col-span-5 btn-flight py-2.5 rounded-2xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} /> Добавить в плейлист поездки
          </button>
          {trackStatus && (
            <div className="sm:col-span-5 text-xs text-emerald-300 flex items-center justify-center gap-1 pt-0.5">
              <Check size={13} /> {trackStatus}
            </div>
          )}
        </form>

        {trackList.length === 0 ? (
          <div className="text-center py-6 text-xs text-purple-200/45 border border-dashed border-white/10 rounded-2xl">
            Плейлист пока ждёт первый трек ✨
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {trackList.map(([id, item]) => (
              <div
                key={id}
                className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white truncate">{item.title}</span>
                    <span
                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0 ${
                        item.from === "sv" ? "bg-amber-300/15 text-amber-200" : "bg-pink-400/15 text-pink-200"
                      }`}
                    >
                      {item.from === "sv" ? "Сурен" : "Вика"}
                    </span>
                  </div>
                  {item.note && <p className="text-[11px] text-purple-200/60 mt-0.5 truncate">{item.note}</p>}
                </div>
                {item.from === userRole && (
                  <button
                    type="button"
                    onClick={() => onDeleteTrack(id)}
                    className="text-purple-200/40 hover:text-rose-400 transition-colors p-1 cursor-pointer"
                    title="Удалить"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
