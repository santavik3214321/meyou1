import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Lock, Unlock, Sparkles, Send, Heart, Compass } from "lucide-react";

export default function SyncForTwoCard({
  dayInfo,
  customQuestion,
  answers = {},
  vibeSelection = {},
  userRole,
  onSubmitAnswer,
  onSelectVibe,
}) {
  const myAnswer = answers?.[userRole] || "";
  const partnerRole = userRole === "vika" ? "sv" : "vika";
  const partnerName = partnerRole === "sv" ? "Сурен" : "Вика";
  const myName = userRole === "sv" ? "Сурен" : "Вика";
  const partnerAnswer = answers?.[partnerRole] || "";

  const bothAnswered = Boolean(myAnswer.trim()) && Boolean(partnerAnswer.trim());

  const [draft, setDraft] = useState(myAnswer);
  const [editing, setEditing] = useState(!myAnswer);

  useEffect(() => {
    setDraft(myAnswer);
    setEditing(!myAnswer);
  }, [dayInfo.day, myAnswer]);

  const handleSave = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSubmitAnswer(dayInfo.day, userRole, draft.trim());
    setEditing(false);
  };

  const questionText = customQuestion || dayInfo.question;

  return (
    <div className="space-y-4">
      <div className="flight-glass rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-pink-200 text-xs font-mono uppercase tracking-widest">
            {bothAnswered ? <Unlock size={14} className="text-emerald-300" /> : <Lock size={14} className="text-amber-300" />}
            <span>Синхрон на двоих</span>
          </div>
          <span className="text-[10px] font-mono text-purple-200/60 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">
            {bothAnswered ? "Оба ответили ✨" : "Без подглядывания"}
          </span>
        </div>

        <h4 className="font-heading italic text-lg sm:text-xl text-white leading-snug mb-4">
          «{questionText}»
        </h4>

        {/* My Answer Area */}
        {editing ? (
          <form onSubmit={handleSave} className="space-y-3">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              placeholder={`Напиши ответ от имени ${myName}...`}
              className="w-full rounded-2xl bg-black/30 border border-white/15 focus:border-amber-200/60 px-4 py-3 text-base sm:text-sm text-white placeholder:text-purple-200/40 focus:outline-none resize-none"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-purple-200/60">
                {partnerAnswer
                  ? `✨ ${partnerName} уже ответил(а) — отвечай, чтобы открыть!`
                  : `Ответ откроется, когда ответят оба`}
              </span>
              <button
                type="submit"
                disabled={!draft.trim()}
                className="btn-flight px-4 py-2 rounded-full text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Send size={12} /> Запечатать
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
            {/* My Card */}
            <motion.div
              initial={{ opacity: 0.7, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl bg-white/7 border border-pink-300/25 p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-pink-200 font-semibold">
                  {myName} (Ты)
                </span>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="text-[10px] text-purple-200/50 hover:text-white underline cursor-pointer"
                >
                  изменить
                </button>
              </div>
              <p className="text-sm text-white/95 leading-relaxed whitespace-pre-line">{myAnswer}</p>
            </motion.div>

            {/* Partner Card */}
            {bothAnswered ? (
              <motion.div
                initial={{ rotateY: 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                transition={{ duration: 0.45 }}
                className="rounded-2xl bg-gradient-to-br from-amber-300/15 to-pink-400/10 border border-amber-200/35 p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-200 font-semibold">
                    {partnerName}
                  </span>
                  <Heart size={12} className="text-pink-300 fill-pink-300" />
                </div>
                <p className="text-sm text-amber-50 leading-relaxed whitespace-pre-line">{partnerAnswer}</p>
              </motion.div>
            ) : (
              <div className="rounded-2xl bg-black/25 border border-dashed border-white/15 p-4 flex flex-col items-center justify-center text-center min-h-[96px]">
                <Lock size={16} className="text-amber-200/60 mb-1.5" />
                <p className="text-xs text-purple-100/75 font-medium">
                  {partnerAnswer ? `${partnerName} уже ответил(а)!` : `Ждём ответ: ${partnerName}`}
                </p>
                <p className="text-[10px] text-purple-200/45 mt-1">
                  Откроется автоматически, когда ответят оба
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Optional Trip Vibe Selector for this Day */}
      {dayInfo.vibePoll && (
        <div className="flight-glass rounded-3xl p-5">
          <div className="flex items-center gap-2 text-amber-200 text-xs font-mono uppercase tracking-wider mb-2">
            <Compass size={14} />
            <span>Настраиваем Новогодний Рейс</span>
          </div>
          <p className="text-sm text-white/90 font-medium mb-3">{dayInfo.vibePoll.prompt}</p>
          <div className="space-y-2">
            {dayInfo.vibePoll.options.map((opt) => {
              const myPick = vibeSelection?.[userRole] === opt;
              const partnerPick = vibeSelection?.[partnerRole] === opt;
              return (
                <button
                  key={opt}
                  onClick={() => onSelectVibe(dayInfo.day, userRole, opt)}
                  className={`w-full text-left px-4 py-3 rounded-2xl border text-xs sm:text-sm transition-all flex items-center justify-between gap-2 ${
                    myPick
                      ? "bg-amber-300/20 border-amber-200/60 text-amber-100 shadow-[0_0_20px_rgba(243,208,139,0.15)]"
                      : "bg-white/5 border-white/10 text-purple-100/80 hover:bg-white/10"
                  }`}
                >
                  <span>{opt}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {myPick && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-200 text-[#140a20] text-[9px] font-bold">
                        {myName}
                      </span>
                    )}
                    {partnerPick && (
                      <span className="px-2 py-0.5 rounded-full bg-pink-300 text-[#140a20] text-[9px] font-bold">
                        {partnerName}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
