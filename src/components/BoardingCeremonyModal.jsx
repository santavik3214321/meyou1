import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plane, Sparkles, Heart, X } from "lucide-react";

export default function BoardingCeremonyModal({
  isOpen,
  onClose,
  onConfirmStamp,
  togetherDays,
  isFinale,
  userName,
  tripTargetLabel,
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
        >
          <motion.div
            initial={{ scale: 0.9, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 12, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 220 }}
            className="w-full max-w-md gold-ticket rounded-[32px] p-6 sm:p-7 relative my-auto overflow-hidden"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-purple-100/60 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-2 text-amber-200 font-mono text-[10px] uppercase tracking-[3px] mb-3">
              <Sparkles size={13} />
              <span>{isFinale ? "ФИНАЛЬНЫЙ БИЛЕТ • 31 ДЕКАБРЯ" : "ПОСАДОЧНЫЙ ТАЛОН • 5 ДЕКАБРЯ"}</span>
            </div>

            <h2 className="font-heading italic text-2xl sm:text-3xl text-white leading-tight mb-2">
              {isFinale ? "Посадка завершена! Поехали в 2027 ✨" : "С нашими 4 месяцами, Вика ✦"}
            </h2>
            <p className="text-xs sm:text-sm text-purple-100/80 leading-relaxed mb-5">
              {isFinale
                ? "Мы прошли все 27 дней от 5 декабря до самой главной ночи. Пусть эта поездка станет нашей новой любимой главой!"
                : "Сегодня 5 декабря — ровно 4 месяца с 5 августа. До нашей новогодней поездки начинается волшебный отсчёт. Заглядывай сюда каждый день: тебя ждут тайны под инеем, вопросы на двоих и наш общий маршрут!"}
            </p>

            {/* Route Strip */}
            <div className="rounded-2xl bg-black/35 border border-amber-200/20 p-4 mb-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono text-purple-200/50 uppercase">Откуда</div>
                  <div className="text-lg font-mono font-bold text-amber-200">05.12</div>
                  <div className="text-[11px] text-purple-100/70">4 месяца ❤️</div>
                </div>

                <div className="flex-1 flex flex-col items-center px-2">
                  <div className="w-full flex items-center gap-1.5">
                    <div className="h-[1px] flex-1 border-b border-dashed border-amber-200/40" />
                    <Plane size={16} className="text-pink-300 rotate-45" />
                    <div className="h-[1px] flex-1 border-b border-dashed border-amber-200/40" />
                  </div>
                  <span className="text-[9px] font-mono text-amber-200/70 mt-1">РЕЙС SV-2027</span>
                </div>

                <div className="text-right">
                  <div className="text-[10px] font-mono text-purple-200/50 uppercase">Куда</div>
                  <div className="text-lg font-mono font-bold text-pink-200">2027</div>
                  <div className="text-[11px] text-purple-100/70 truncate max-w-[110px]">
                    {tripTargetLabel || "Новый Год ✨"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/10 text-[11px]">
                <div>
                  <div className="text-[9px] font-mono text-purple-200/50 uppercase">Пассажир</div>
                  <div className="font-semibold text-white">{userName}</div>
                </div>
                <div>
                  <div className="text-[9px] font-mono text-purple-200/50 uppercase">Место</div>
                  <div className="font-mono text-amber-200">1A • Рядом</div>
                </div>
                <div className="text-right">
                  <div className="text-[9px] font-mono text-purple-200/50 uppercase">Вместе</div>
                  <div className="font-mono text-pink-200 flex items-center justify-end gap-1">
                    {togetherDays} дн <Heart size={10} className="fill-pink-300 text-pink-300" />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 ticket-perforation">
              <button
                onClick={onConfirmStamp}
                className="btn-flight w-full py-3.5 rounded-2xl text-xs sm:text-sm uppercase tracking-[2px] flex items-center justify-center gap-2"
              >
                <Sparkles size={15} />
                {isFinale ? "Открыть финал 2027 🥂" : "Поставить штамп и начать ✨"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
