import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Wand2,
  Mic,
  Square,
  ImagePlus,
  Trash2,
  Save,
  Eye,
  Ticket,
  Sparkles,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import { FLIGHT_DAYS, TOTAL_DAYS } from "../data/flightData";

export default function CaptainPanelModal({
  isOpen,
  onClose,
  dbStatus = "connecting",
  customDays = {},
  vikaScratched = {},
  redeemedCoupons = {},
  vibes = {},
  presence = {},
  settings = {},
  previewDayOverride,
  onSetPreviewDayOverride,
  onSaveCustomDay,
  onClearCustomDay,
  onSaveSettings,
  onResetVikaTests,
}) {
  const [panelTab, setPanelTab] = useState("edit"); // 'edit' | 'all'
  const [editDay, setEditDay] = useState(1);
  const baseDay = FLIGHT_DAYS[editDay - 1];
  const existing = customDays?.[editDay] || {};

  const [title, setTitle] = useState(existing.title || "");
  const [note, setNote] = useState(existing.note || "");
  const [question, setQuestion] = useState(existing.question || "");
  const [couponTitle, setCouponTitle] = useState(existing.couponTitle || "");
  const [couponDesc, setCouponDesc] = useState(existing.couponDesc || "");
  const [photo, setPhoto] = useState(existing.photo || null);
  const [voice, setVoice] = useState(existing.voice || null);
  const [saveState, setSaveState] = useState(""); // '' | 'ok' | 'local'

  const [destLabel, setDestLabel] = useState(settings?.tripTargetLabel || "Ереван ✨");

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);
  const [micError, setMicError] = useState("");
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const ex = customDays?.[editDay] || {};
    setTitle(ex.title || "");
    setNote(ex.note || "");
    setQuestion(ex.question || "");
    setCouponTitle(ex.couponTitle || "");
    setCouponDesc(ex.couponDesc || "");
    setPhoto(ex.photo || null);
    setVoice(ex.voice || null);
    setMicError("");
    setSaveState("");
  }, [editDay, customDays, isOpen]);

  useEffect(() => {
    setDestLabel(settings?.tripTargetLabel || "Ереван ✨");
  }, [settings?.tripTargetLabel]);

  const stopRecordingCleanup = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
  };

  const startRecording = async () => {
    setMicError("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError("Запись с микрофона недоступна в этом браузере.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 24000,
      });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = () => {
          setVoice(reader.result);
        };
        reader.readAsDataURL(blob);
        stopRecordingCleanup();
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSecs(0);

      timerRef.current = setInterval(() => {
        setRecordSecs((s) => {
          if (s + 1 >= 25) {
            recorder.stop();
            return 25;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setMicError("Разреши доступ к микрофону, чтобы записать голос.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const MAX = 480;
        let w = img.width;
        let h = img.height;
        if (w > h && w > MAX) {
          h = Math.round((h * MAX) / w);
          w = MAX;
        } else if (h >= w && h > MAX) {
          w = Math.round((w * MAX) / h);
          h = MAX;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        setPhoto(canvas.toDataURL("image/jpeg", 0.65));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDay = async (e) => {
    e.preventDefault();
    const ok = await onSaveCustomDay(editDay, {
      title: title.trim() || null,
      note: note.trim() || null,
      question: question.trim() || null,
      couponTitle: couponTitle.trim() || null,
      couponDesc: couponDesc.trim() || null,
      photo: photo || null,
      voice: voice || null,
      updatedAt: Date.now(),
    });
    setSaveState(ok ? "ok" : "local");
    setTimeout(() => setSaveState(""), 2600);
  };

  const activeCouponsList = Object.entries(redeemedCoupons || {});
  const vikaLastSeen = presence?.vika?.lastSeen
    ? new Date(presence.vika.lastSeen).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "пока не заходила";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md"
        >
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto gold-ticket rounded-[28px] p-5 sm:p-6 relative"
          >
            <button
              type="button"
              onClick={onClose}
              className="sticky top-0 float-right w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white z-10 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-amber-200 font-mono text-xs uppercase tracking-widest mb-1">
              <Wand2 size={15} />
              <span>Пульт Волшебника (только для Сурена)</span>
            </div>
            <h2 className="font-heading italic text-2xl text-white mb-3">
              Управление Рейсом SV-2027
            </h2>

            {/* Firebase Connection Status */}
            <div
              className={`rounded-2xl px-3.5 py-2.5 mb-4 text-xs border flex items-center justify-between gap-2 ${
                dbStatus === "connected"
                  ? "bg-emerald-400/10 border-emerald-300/30 text-emerald-200"
                  : dbStatus === "permission_denied"
                  ? "bg-rose-500/15 border-rose-400/40 text-rose-100"
                  : "bg-white/5 border-white/15 text-purple-200"
              }`}
            >
              <span>
                {dbStatus === "connected"
                  ? "🟢 Firebase подключён — всё синхронизируется с Викой"
                  : dbStatus === "permission_denied"
                  ? "🔴 Firebase: Permission denied (истекли правила базы)"
                  : "🟡 Подключение к Firebase..."}
              </span>
            </div>

            {/* Live Radar on Vika */}
            <div className="rounded-2xl bg-black/35 border border-white/10 p-4 mb-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-purple-100/80">
                  Последний визит Вики:{" "}
                  <strong className="text-pink-200">{vikaLastSeen}</strong>
                </span>
                <span className="text-purple-100/80">
                  Открыто дней:{" "}
                  <strong className="text-amber-200">{Object.keys(vikaScratched).length} / {TOTAL_DAYS}</strong>
                </span>
              </div>

              {activeCouponsList.length > 0 && (
                <div className="pt-2 border-t border-white/10">
                  <div className="text-[11px] font-mono uppercase text-emerald-300 mb-1.5 flex items-center gap-1.5">
                    <Ticket size={12} /> Вика активировала талоны:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCouponsList.map(([d, c]) => (
                      <span
                        key={d}
                        className="px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-[11px] text-emerald-100"
                      >
                        День {d}: {c.title || "Талон"}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {Object.keys(vibes).length > 0 && (
                <div className="pt-2 border-t border-white/10">
                  <div className="text-[11px] font-mono uppercase text-amber-200 mb-1">
                    Её выборы для поездки:
                  </div>
                  <div className="space-y-1">
                    {Object.entries(vibes).map(([d, v]) =>
                      v?.vika ? (
                        <p key={d} className="text-xs text-purple-100/80">
                          • День {d}: <span className="text-white">{v.vika}</span>
                        </p>
                      ) : null
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Captain Panel Mode Tabs */}
            <div className="grid grid-cols-2 gap-2 mb-4 bg-black/30 p-1 rounded-2xl border border-white/10">
              <button
                type="button"
                onClick={() => setPanelTab("edit")}
                className={`py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  panelTab === "edit"
                    ? "btn-flight shadow"
                    : "text-purple-100/70 hover:text-white"
                }`}
              >
                <Wand2 size={13} /> Редактор и тест
              </button>
              <button
                type="button"
                onClick={() => setPanelTab("all")}
                className={`py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  panelTab === "all"
                    ? "btn-flight shadow"
                    : "text-purple-100/70 hover:text-white"
                }`}
              >
                <BookOpen size={13} /> Все {TOTAL_DAYS} дней (тексты)
              </button>
            </div>

            {panelTab === "all" ? (
              <div className="space-y-3">
                <p className="text-xs text-purple-100/75">
                  Здесь видны все тексты, талоны и вопросы, которые откроются Вике с 5 декабря по 3 января. Нажми «Изменить» на любом дне, чтобы дописать своё.
                </p>
                <div className="space-y-2.5 max-h-[58dvh] overflow-y-auto pr-1">
                  {FLIGHT_DAYS.map((d) => {
                    const custom = customDays?.[d.day];
                    const shownTitle = custom?.title || d.title;
                    const shownNote = custom?.note || d.note;
                    const shownQuestion = custom?.question || d.question;
                    const shownCoupon = custom?.couponTitle
                      ? { title: custom.couponTitle, desc: custom.couponDesc }
                      : d.coupon;
                    const openedByVika = Boolean(vikaScratched?.[d.day]);

                    return (
                      <div
                        key={d.day}
                        className="rounded-2xl bg-black/35 border border-white/12 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-amber-300/15 text-amber-200 text-[10px] font-mono font-bold">
                              День {d.day} • {d.dateLabel}
                            </span>
                            {custom && (
                              <span className="text-[10px] font-mono text-pink-200">
                                ✦ Изменено тобой
                              </span>
                            )}
                            {openedByVika && (
                              <span className="text-[10px] font-mono text-emerald-300">
                                ✓ Вика открыла
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEditDay(d.day);
                              setPanelTab("edit");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white shrink-0 cursor-pointer"
                          >
                            Изменить
                          </button>
                        </div>

                        <div className="text-sm font-semibold text-amber-100">{shownTitle}</div>
                        <p className="text-xs text-purple-100/85 leading-relaxed whitespace-pre-line">
                          {shownNote}
                        </p>

                        {shownCoupon && (
                          <div className="text-[11px] text-emerald-200/90 bg-emerald-400/10 border border-emerald-300/20 rounded-xl px-2.5 py-1.5">
                            🎟 <strong>{shownCoupon.title}</strong>
                            {shownCoupon.desc ? ` — ${shownCoupon.desc}` : ""}
                          </div>
                        )}

                        <div className="text-[11px] text-pink-200/85">
                          🔮 Вопрос: «{shownQuestion}»
                        </div>
                        {d.vibePoll && (
                          <div className="text-[11px] text-amber-200/75">
                            🧭 Опрос: {d.vibePoll.prompt}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {/* Preview & Boarding Pass Settings */}
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4 mb-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase text-pink-200">
                    <Eye size={14} /> Тест любого дня (видишь только ты)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={previewDayOverride ?? ""}
                      onChange={(e) =>
                        onSetPreviewDayOverride(e.target.value ? Number(e.target.value) : null)
                      }
                      className="rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="">Реальная дата (Кемерово → Ереван)</option>
                      {FLIGHT_DAYS.map((d) => (
                        <option key={d.day} value={d.day}>
                          Тест: День {d.day} ({d.dateLabel})
                        </option>
                      ))}
                    </select>
                    {previewDayOverride && (
                      <button
                        type="button"
                        onClick={() => onSetPreviewDayOverride(null)}
                        className="px-3 py-2 rounded-xl bg-amber-300/20 text-amber-100 text-xs cursor-pointer"
                      >
                        Сбросить тест
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={destLabel}
                      onChange={(e) => setDestLabel(e.target.value)}
                      placeholder="Куда на билете (например: Ереван ✨)"
                      className="flex-1 rounded-xl bg-black/40 border border-white/15 px-3 py-2 text-base sm:text-xs text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onSaveSettings({
                          ...settings,
                          tripTargetLabel: destLabel.trim() || "Ереван ✨",
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs text-white font-medium cursor-pointer"
                    >
                      Сохранить маршрут
                    </button>
                  </div>
                </div>

                {/* Day Customizer */}
                <form onSubmit={handleSaveDay} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-mono uppercase text-amber-200">
                      Редактор дня (1–{TOTAL_DAYS})
                    </label>
                    <select
                      value={editDay}
                      onChange={(e) => setEditDay(Number(e.target.value))}
                      className="rounded-xl bg-black/40 border border-amber-200/30 px-3 py-1.5 text-xs text-amber-100 focus:outline-none"
                    >
                      {FLIGHT_DAYS.map((d) => (
                        <option key={d.day} value={d.day}>
                          День {d.day} — {d.dateLabel} {customDays?.[d.day] ? "✦" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Full Default Text Preview for the Selected Day */}
                  <div className="rounded-2xl bg-black/40 border border-amber-200/20 p-3.5 space-y-1.5 text-xs">
                    <div className="text-[10px] font-mono uppercase text-amber-200/80">
                      Сейчас по умолчанию на {baseDay.dateLabel}:
                    </div>
                    <div className="font-semibold text-white">{baseDay.title}</div>
                    <p className="text-purple-100/80 leading-relaxed whitespace-pre-line">
                      {baseDay.note}
                    </p>
                    {baseDay.coupon && (
                      <div className="text-[11px] text-emerald-200/90 pt-1">
                        🎟 Талон: <strong>{baseDay.coupon.title}</strong> — {baseDay.coupon.desc}
                      </div>
                    )}
                    <div className="text-[11px] text-pink-200/85 pt-0.5">
                      🔮 Вопрос: «{baseDay.question}»
                    </div>
                  </div>

                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Свой заголовок (оставь пустым, если подходит по умолчанию)"
                    className="w-full rounded-xl bg-black/35 border border-white/15 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-purple-200/35 focus:outline-none"
                  />

                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={3}
                    placeholder="Своя личная записка (оставь пустым, чтобы остался текст по умолчанию)"
                    className="w-full rounded-xl bg-black/35 border border-white/15 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-purple-200/35 focus:outline-none resize-none"
                  />

                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Свой вопрос «на двоих» (необязательно)"
                    className="w-full rounded-xl bg-black/35 border border-white/15 px-3.5 py-2.5 text-base sm:text-xs text-white placeholder:text-purple-200/35 focus:outline-none"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={couponTitle}
                      onChange={(e) => setCouponTitle(e.target.value)}
                      placeholder="Свой талон (название, необязательно)"
                      className="rounded-xl bg-black/35 border border-white/15 px-3.5 py-2 text-base sm:text-xs text-white placeholder:text-purple-200/35 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={couponDesc}
                      onChange={(e) => setCouponDesc(e.target.value)}
                      placeholder="Описание талона (необязательно)"
                      className="rounded-xl bg-black/35 border border-white/15 px-3.5 py-2 text-base sm:text-xs text-white placeholder:text-purple-200/35 focus:outline-none"
                    />
                  </div>

                  {/* Photo + Voice Attachment */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="rounded-2xl bg-black/30 border border-white/10 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-mono text-purple-100/80">
                          Фото для этого дня
                        </span>
                        {photo && (
                          <button
                            type="button"
                            onClick={() => setPhoto(null)}
                            className="text-rose-300 text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={12} /> Убрать
                          </button>
                        )}
                      </div>
                      {photo ? (
                        <img src={photo} alt="preview" className="w-full h-24 object-cover rounded-xl" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full h-20 rounded-xl border border-dashed border-white/20 flex flex-col items-center justify-center text-xs text-purple-200/70 hover:bg-white/5 cursor-pointer"
                        >
                          <ImagePlus size={18} className="mb-1" /> Выбрать фото
                        </button>
                      )}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </div>

                    <div className="rounded-2xl bg-black/30 border border-white/10 p-3 flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-mono text-purple-100/80">
                          Голосовое (до 25 сек)
                        </span>
                        {voice && (
                          <button
                            type="button"
                            onClick={() => setVoice(null)}
                            className="text-rose-300 text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={12} /> Удалить
                          </button>
                        )}
                      </div>

                      {voice ? (
                        <audio controls src={voice} className="w-full h-9" />
                      ) : recording ? (
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="w-full h-14 rounded-xl bg-rose-500/25 border border-rose-400/50 text-rose-100 text-xs flex items-center justify-center gap-2 animate-pulse cursor-pointer"
                        >
                          <Square size={14} className="fill-rose-200" /> Остановить ({recordSecs}с /
                          25с)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={startRecording}
                          className="w-full h-14 rounded-xl border border-dashed border-pink-300/30 bg-pink-500/10 hover:bg-pink-500/20 text-pink-100 text-xs flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Mic size={16} /> Записать голос с микрофона
                        </button>
                      )}
                      {micError && <p className="text-[10px] text-rose-300 mt-1">{micError}</p>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
                    <div className="flex items-center gap-2">
                      {customDays?.[editDay] && (
                        <button
                          type="button"
                          onClick={() => onClearCustomDay(editDay)}
                          className="px-3 py-2 rounded-xl bg-white/8 hover:bg-rose-500/20 text-xs text-purple-200 hover:text-rose-200 cursor-pointer"
                        >
                          Вернуть по умолчанию
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onResetVikaTests}
                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-[11px] text-purple-200/70 flex items-center gap-1 cursor-pointer"
                        title="Если заходил как Вика для проверки — сбросить её штамп и скретч"
                      >
                        <RotateCcw size={12} /> Сбросить тест Вики
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="btn-flight px-5 py-2.5 rounded-full text-xs flex items-center gap-1.5 ml-auto cursor-pointer"
                    >
                      {saveState === "ok" ? (
                        <>
                          <Sparkles size={14} /> Сохранено в облако!
                        </>
                      ) : saveState === "local" ? (
                        <>
                          <Sparkles size={14} /> Только локально (Firebase блок)
                        </>
                      ) : (
                        <>
                          <Save size={14} /> Сохранить день {editDay}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
