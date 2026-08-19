import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { generateAIResponse, SUGGESTIONS } from '../utils/aiEngine';
import RichText from '../components/RichText';
import { Bot, Send, Sparkles, TrendingUp, Package, Users, ShoppingCart } from 'lucide-react';

export default function AIAssistant() {
  const store = useStore();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Bonjour ! Je suis votre **assistant IA Star Pneumatique**.\n\nJe suis connecté à votre base de données : produits, stock, ventes, achats, clients et fournisseurs. Je peux aussi simplement discuter avec vous.\n\nPosez une question ou cliquez sur une suggestion ci-dessous.`,
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async (text) => {
    const userMsg = (text ?? input).trim();
    if (!userMsg || isTyping) return;

    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setIsTyping(true);

    await new Promise(resolve => setTimeout(resolve, 600 + Math.random() * 600));

    const response = generateAIResponse(userMsg, useStore.getState());
    setIsTyping(false);
    setMessages(prev => [...prev, { role: 'assistant', content: response }]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      // Valeur lue dans le DOM : évite un état React en retard d'un cycle
      sendMessage(e.currentTarget.value);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Assistant IA</h1>
          <p className="page-subtitle">Posez vos questions en langage naturel sur vos ventes et votre stock</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: 'linear-gradient(135deg, var(--color-primary-50), #EDE9FE)', borderRadius: 'var(--radius-full)', border: '1px solid var(--color-primary-200)' }}>
          <Sparkles size={16} color="var(--color-primary)" />
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-primary)' }}>IA Analytique Active</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
        {[
          { icon: Package, label: 'Produits', value: store.products.length, color: '#1565C0' },
          { icon: ShoppingCart, label: 'Ventes', value: store.sales.length, color: '#10B981' },
          { icon: Users, label: 'Clients', value: store.customers.length, color: '#7C3AED' },
          { icon: TrendingUp, label: 'CA Année', value: `${(store.sales.filter(s => s.status === 'paid' && s.date >= new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0]).reduce((s, v) => s + v.total, 0) / 1000000).toFixed(1)}M MAD`, color: '#D97706' },
        ].map(item => (
          <div key={item.label} style={{ background: 'white', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', padding: 'var(--space-3) var(--space-4)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, background: item.color + '15', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <item.icon size={16} color={item.color} />
            </div>
            <div>
              <div style={{ fontWeight: 700, color: item.color, fontSize: 'var(--text-base)' }}>{item.value}</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>{item.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 380px)', minHeight: 400 }}>
        <div className="ai-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`ai-message ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg, var(--color-primary-light), var(--color-primary))', borderRadius: 'var(--radius-full)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Bot size={16} color="white" />
                </div>
              )}
              <div className="ai-bubble">
                {msg.role === 'assistant'
                  ? <RichText content={msg.content} />
                  : <span style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>}
              </div>
              {msg.role === 'user' && (
                <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg, #7C3AED, #5B21B6)', borderRadius: 'var(--radius-full)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'white', fontWeight: 700, fontSize: 12 }}>
                  {(store.user?.name || 'A').charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="ai-message assistant">
              <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg, var(--color-primary-light), var(--color-primary))', borderRadius: 'var(--radius-full)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Bot size={16} color="white" />
              </div>
              <div className="ai-bubble" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>L'IA analyse vos données</span>
                <div className="chatbot-typing" style={{ padding: 0 }}>
                  <span /><span /><span />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="ai-suggestions">
          {SUGGESTIONS.slice(0, 4).map(s => (
            <button key={s} className="ai-suggestion-chip" onClick={() => sendMessage(s)} disabled={isTyping}>
              {s}
            </button>
          ))}
        </div>

        <div className="ai-input-area">
          <textarea
            className="ai-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Posez votre question... (Entrée pour envoyer)"
            rows={1}
          />
          <button
            className="btn btn-primary btn-icon"
            onClick={() => sendMessage()}
            disabled={!input.trim() || isTyping}
            style={{ width: 44, height: 44, flexShrink: 0 }}
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      <div style={{ marginTop: 'var(--space-4)' }}>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-2)' }}>Plus de questions :</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {SUGGESTIONS.slice(4).map(s => (
            <button key={s} className="ai-suggestion-chip" onClick={() => sendMessage(s)} disabled={isTyping}>
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
