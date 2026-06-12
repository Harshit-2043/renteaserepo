import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Loader2, Compass } from 'lucide-react';

export default function ChatbotDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'bot', text: 'Greetings. I am RentEase AI. I can guide you through our premium rental catalog, escrow payment rules, and platform logistics. How may I assist your real estate inquiry today?' }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputVal.trim() || loading) return;

    const userText = inputVal.trim();
    setInputVal('');
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setLoading(true);

    try {
      // Map history format for server
      const chatHistory = messages.map(m => ({
        role: m.role,
        text: m.text
      }));

      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userText,
          chatHistory
        })
      });

      const data = await response.json();
      if (response.ok && data.reply) {
        setMessages(prev => [...prev, { role: 'bot', text: data.reply }]);
      } else {
        throw new Error(data.error || "Chatbot endpoint failure");
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', text: "Forgive me. An interface latency event occurred. Please retry your inquiry shortly." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Floating launcher trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 bg-white text-black hover:bg-white/90 shadow-2xl flex items-center justify-center rounded-full transition-all active:scale-95 duration-300"
      >
        {isOpen ? <X size={20} /> : <MessageSquare size={20} />}
      </button>

      {/* Slide drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
            className="absolute bottom-16 right-0 w-80 md:w-96 h-[500px] border border-white/5 rounded-lg flex flex-col justify-between overflow-hidden shadow-2xl glass-panel text-xs text-white"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/5 bg-background-card flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="font-outfit uppercase tracking-widest font-semibold text-white">RentEase Agent</span>
              </div>
              <Compass size={14} className="text-white/40" />
            </div>

            {/* Conversation grid */}
            <div className="flex-grow p-4 overflow-y-auto space-y-3 bg-[#0A0A0A]/80">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`p-3 rounded-md max-w-[85%] leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-white text-black font-normal rounded-tr-none shadow-sm'
                      : 'bg-background-card border border-white/5 text-white rounded-tl-none font-light shadow-sm'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex items-center space-x-2 text-white/30">
                  <Loader2 size={12} className="animate-spin" />
                  <span className="text-[10px] italic">Formulating inquiry response...</span>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Form input */}
            <form onSubmit={handleSubmit} className="p-3 border-t border-white/5 bg-background-card flex space-x-2">
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Ask about lofts, Stripe, escrow, or listings..."
                className="flex-grow glass-input text-xs px-3 py-2 rounded-md focus:border-white/30 focus:outline-none text-white bg-white/5"
              />
              <button
                type="submit"
                disabled={!inputVal.trim() || loading}
                className="px-3 bg-white text-black hover:bg-white/90 disabled:bg-white/20 rounded-md transition-colors flex items-center justify-center"
              >
                <Send size={12} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
