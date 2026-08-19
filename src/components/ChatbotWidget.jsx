// ============================================================
// CHATBOT FLOTTANT — bulle en bas à droite, disponible sur
// toutes les pages. Utilise le même moteur IA que la page
// "Assistant IA" : conversation simple + données réelles.
// ============================================================

import { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, Sparkles, MessageCircle, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { generateAIResponse, QUICK_CHIPS } from '../utils/aiEngine';
import RichText from './RichText';

const WELCOME = {
  role: 'assistant',
  content:
    "Bonjour ! Je suis l'assistant IA de **Star Pneumatique**.\n\nJe suis connecté à votre base de données : posez-moi une question sur le **stock**, les **ventes**, les **clients** ou les **fournisseurs**. Vous pouvez aussi simplement discuter avec moi.",
};

export default function ChatbotWidget() {
  const products = useStore((s) => s.products);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isTyping, open]);

  useEffect(() => {
    if (open) {
      setSeen(true);
      inputRef.current?.focus();
    }
  }, [open]);

  // Fermeture au clavier
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const send = async (text) => {
    const question = (text ?? input).trim();
    if (!question || isTyping) return;

    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    setInput('');
    setIsTyping(true);

    // Court délai pour un rendu naturel
    await new Promise((resolve) => setTimeout(resolve, 450 + Math.random() * 450));

    const answer = generateAIResponse(question, useStore.getState());
    setIsTyping(false);
    setMessages((prev) => [...prev, { role: 'assistant', content: answer }]);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      // On lit la valeur du DOM : si la frappe est plus rapide que le
      // re-rendu de React, l'état `input` peut être en retard d'un cycle.
      send(e.currentTarget.value);
    }
  };

  const lowStockCount = products.filter((p) => p.stock <= p.threshold).length;

  return (
    <>
      {/* --- Panneau de discussion --- */}
      {open && (
        <div className="chatbot-panel" role="dialog" aria-label="Assistant IA">
          <div className="chatbot-header">
            <div className="chatbot-header-avatar">
              <Bot size={18} color="white" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="chatbot-header-title">Assistant IA</div>
              <div className="chatbot-header-status">
                <span className="chatbot-online-dot" />
                Connecté à votre base de données
              </div>
            </div>
            <button
              className="chatbot-header-btn"
              title="Effacer la conversation"
              onClick={() => setMessages([WELCOME])}
            >
              <Trash2 size={15} />
            </button>
            <button className="chatbot-header-btn" title="Fermer" onClick={() => setOpen(false)}>
              <X size={17} />
            </button>
          </div>

          <div className="chatbot-body">
            {messages.map((msg, idx) => (
              <div key={idx} className={`chatbot-row ${msg.role}`}>
                {msg.role === 'assistant' && (
                  <div className="chatbot-avatar">
                    <Bot size={14} color="white" />
                  </div>
                )}
                <div className={`chatbot-bubble ${msg.role}`}>
                  {msg.role === 'assistant' ? <RichText content={msg.content} /> : msg.content}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="chatbot-row assistant">
                <div className="chatbot-avatar">
                  <Bot size={14} color="white" />
                </div>
                <div className="chatbot-bubble assistant chatbot-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="chatbot-chips">
            {QUICK_CHIPS.map((chip) => (
              <button key={chip} className="chatbot-chip" onClick={() => send(chip)} disabled={isTyping}>
                {chip}
              </button>
            ))}
          </div>

          <div className="chatbot-input-area">
            <textarea
              ref={inputRef}
              className="chatbot-input"
              rows={1}
              value={input}
              placeholder="Écrivez votre message..."
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
            />
            <button
              className="chatbot-send"
              onClick={() => send()}
              disabled={!input.trim() || isTyping}
              title="Envoyer"
            >
              <Send size={16} />
            </button>
          </div>

          <div className="chatbot-footer">
            <Sparkles size={11} />
            Réponses calculées en temps réel sur vos données
          </div>
        </div>
      )}

      {/* --- Bulle flottante --- */}
      <button
        className={`chatbot-fab ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        title={open ? "Fermer l'assistant" : 'Discuter avec l’assistant IA'}
        aria-label="Assistant IA"
      >
        {open ? <X size={24} /> : <MessageCircle size={24} />}
        {!open && !seen && lowStockCount > 0 && (
          <span className="chatbot-fab-badge">{lowStockCount}</span>
        )}
        {!open && <span className="chatbot-fab-ring" />}
      </button>
    </>
  );
}
