import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, 
  Send, 
  X, 
  MessageSquare, 
  RefreshCw, 
  BrainCircuit, 
  ChevronDown, 
  ArrowRight,
  TrendingUp,
  Coins,
  ShieldAlert
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: Date;
}

interface AIChatBotProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
}

const PRESET_PROMPTS = [
  {
    icon: Coins,
    label: "Tahsilat Hızlandırma",
    text: "Müşterilerimden olan alacaklarımı ve tahsilat süreçlerimi hızlandırmak için hangi yenilikçi yöntemleri ve stratejileri uygulayabilirim?"
  },
  {
    icon: TrendingUp,
    label: "Nakit Akış Fikirleri",
    text: "Önümüzdeki aylarda nakit akışında yaşayabileceğim sıkışıklıkları önlemek için ne tür finansal tedbirler ve çözümler önerirsin?"
  },
  {
    icon: ShieldAlert,
    label: "Gider Optimizasyonu",
    text: "Bir hizmet/ticaret işletmesi olarak genel yönetim ve tedarikçi giderlerimi kaliteden ödün vermeden nasıl optimize edebilirim?"
  },
  {
    icon: BrainCircuit,
    label: "Yeni İş Modelleri",
    text: "İşletmemin gelirlerini çeşitlendirmek ve ek nakit girişleri yaratmak için uygulayabileceğim yeni iş modelleri ve beyin fırtınası fikirleri nelerdir?"
  }
];

export default function AIChatBot({ isOpen, onClose, onOpen }: AIChatBotProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "model",
      text: "Merhaba! Ben Cari Defter finansal yapay zeka danışmanınız. İşletmenizin nakit akışı, cari hesap stratejileri, tahsilat çözümleri veya yeni iş fikirleri hakkında beyin fırtınası yapmak için buradayım. \n\nNasıl yardımcı olabilirim? Aşağıdaki hazır konulardan birini seçebilir veya doğrudan sorunuzu yazabilirsiniz.",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showNotification, setShowNotification] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setShowNotification(false);
    }
  }, [messages, isOpen]);

  // Handle message send
  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isTyping) return;

    const userMsg: Message = {
      id: "msg_" + Date.now() + "_u",
      role: "user",
      text: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      // Prepare history formatted for API
      const historyPayload = messages.map(m => ({
        role: m.role,
        text: m.text
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload
        })
      });

      if (!response.ok) {
        throw new Error("Sunucu yanıt vermedi");
      }

      const data = await response.json();
      
      const aiMsg: Message = {
        id: "msg_" + Date.now() + "_ai",
        role: "model",
        text: data.text,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error("AI Chat Error:", error);
      const errorMsg: Message = {
        id: "msg_" + Date.now() + "_err",
        role: "model",
        text: "Bağlantı sırasında bir hata oluştu. Lütfen Settings > Secrets panelinden geçerli bir `GEMINI_API_KEY` eklediğinizden ve internete bağlı olduğunuzdan emin olun.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleResetChat = () => {
    if (window.confirm("Sohbet geçmişini sıfırlamak istiyor musunuz?")) {
      setMessages([
        {
          id: "welcome_reset",
          role: "model",
          text: "Sohbet geçmişi sıfırlandı. İşletmeniz için yeni fikirler üretmeye ve finansal stratejiler üzerine beyin fırtınası yapmaya hazırız! Sorularınızı bekliyorum.",
          timestamp: new Date()
        }
      ]);
    }
  };

  // Simple formatter for structured AI texts (converts double asterisks to bold, and lists into pretty rows)
  const formatText = (text: string) => {
    return text.split("\n").map((line, idx) => {
      // Check for bullet points
      const isBullet = line.trim().startsWith("-") || line.trim().startsWith("*");
      let content = line;
      if (isBullet) {
        content = line.trim().substring(1).trim();
      }

      // Convert **bold** tags
      const parts = content.split(/\*\*(.*?)\*\*/g);
      const formattedSpan = parts.map((part, i) => {
        if (i % 2 === 1) {
          return <strong key={i} className="font-extrabold text-slate-900">{part}</strong>;
        }
        return part;
      });

      if (isBullet) {
        return (
          <div key={idx} className="flex items-start gap-2 my-1 pl-1">
            <span className="text-amber-500 mt-1 shrink-0 text-sm">•</span>
            <span className="text-slate-700 leading-relaxed text-xs">{formattedSpan}</span>
          </div>
        );
      }

      return (
        <p key={idx} className={`text-slate-700 leading-relaxed text-xs ${line.trim() === "" ? "h-2" : "my-1"}`}>
          {formattedSpan}
        </p>
      );
    });
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2" id="ai-chat-launcher-container">
        <AnimatePresence>
          {showNotification && !isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-slate-200 shadow-xl rounded-2xl p-3 max-w-xs text-xs font-semibold text-slate-800 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-slate-950 text-white rounded-lg shrink-0">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300 fill-amber-300" />
                </div>
                <span>Yapay zeka finans danışmanıyla beyin fırtınası yapın!</span>
              </div>
              <button 
                onClick={() => setShowNotification(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            if (isOpen) onClose();
            else onOpen();
          }}
          className={`h-14 w-14 rounded-full shadow-2xl flex items-center justify-center cursor-pointer transition-all ${
            isOpen 
              ? "bg-slate-900 text-white border border-slate-800" 
              : "bg-slate-950 hover:bg-slate-900 text-white border border-slate-900"
          }`}
          id="floating-ai-button"
        >
          {isOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <div className="relative">
              <MessageSquare className="h-6 w-6 text-slate-100" />
              <span className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 bg-amber-400 rounded-full flex items-center justify-center border-2 border-slate-950">
                <Sparkles className="h-1.5 w-1.5 text-slate-900 fill-slate-900" />
              </span>
            </div>
          )}
        </motion.button>
      </div>

      {/* Slide-over Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="fixed bottom-24 right-6 w-full max-w-md h-[550px] bg-white border border-slate-200/80 rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden"
            id="ai-chat-panel"
          >
            {/* Header */}
            <div className="bg-slate-950 text-white p-4 flex items-center justify-between border-b border-slate-900">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-slate-900 border border-slate-800 rounded-xl">
                  <Sparkles className="h-4 w-4 text-amber-300 fill-amber-300" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 leading-none">CARI DEFTER AI</h4>
                  <h3 className="text-sm font-bold text-white tracking-tight">Finansal Danışman & Beyin Fırtınası</h3>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleResetChat}
                  title="Sohbeti Sıfırla"
                  className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Chat Feed */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50" id="chat-messages-container">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 text-xs shadow-xs ${
                      msg.role === "user"
                        ? "bg-slate-950 text-slate-100 rounded-tr-none"
                        : "bg-white border border-slate-100 text-slate-800 rounded-tl-none"
                    }`}
                  >
                    <div className="space-y-1">
                      {msg.role === "model" ? formatText(msg.text) : <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                    </div>
                    <div className="mt-1.5 text-[9px] text-right text-slate-400 font-medium">
                      {msg.timestamp.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                </div>
              ))}

              {/* Preset Prompts (Shown if no user messages sent yet) */}
              {messages.length <= 2 && (
                <div className="space-y-2 pt-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Önerilen Konular</span>
                  <div className="grid grid-cols-1 gap-2">
                    {PRESET_PROMPTS.map((prompt, i) => {
                      const Icon = prompt.icon;
                      return (
                        <button
                          key={i}
                          onClick={() => handleSend(prompt.text)}
                          className="flex items-center justify-between text-left p-2.5 bg-white border border-slate-100 hover:border-slate-300 hover:shadow-xs rounded-xl transition-all cursor-pointer group active:scale-98"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 bg-slate-50 text-slate-600 rounded-lg group-hover:bg-slate-100 transition-colors">
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-700">{prompt.label}</span>
                          </div>
                          <ArrowRight className="h-3 w-3 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Typing Indicator */}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none p-3.5 shadow-xs flex items-center gap-1.5">
                    <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                    <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                    <span className="h-2 w-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(input);
              }}
              className="p-3 bg-white border-t border-slate-100 flex items-center gap-2"
              id="ai-chat-input-form"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Yazışıp beyin fırtınası yapın..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-900 transition-colors"
                disabled={isTyping}
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="p-2.5 bg-slate-950 hover:bg-slate-900 disabled:bg-slate-100 text-white disabled:text-slate-400 rounded-xl transition-all cursor-pointer shrink-0 active:scale-95"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
