import React, { useState, useEffect, useRef } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  Volume2, 
  ShieldCheck, 
  Wheat, 
  Clock, 
  HelpCircle,
  CheckCircle2
} from 'lucide-react';

export const AiAssistantPage = () => {
  const { user } = useAuth();
  const { lang, changeLanguage } = useLanguage();
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: lang === 'pa' 
        ? 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ! ਮੈਂ ਤੁਹਾਡਾ ਕਿਸਾਨ ਏ.ਆਈ. ਸਹਾਇਕ ਹਾਂ। ਤੁਸੀਂ ਆਪਣੀ ਬੁਕਿੰਗ, ਟੋਕਨ ਨੰਬਰ, ਕਤਾਰ ਦੇ ਸਮੇਂ, ਸਰਕਾਰੀ ਐਮ.ਐਸ.ਪੀ. ਭਾਅ ਜਾਂ ਨਮੀ ਦੇ ਨਿਯਮਾਂ ਬਾਰੇ ਪੁੱਛ ਸਕਦੇ ਹੋ।'
        : (lang === 'hi' 
          ? 'नमस्ते! मैं आपका किसान एआई सहायक हूँ। आप अपनी बुकिंग, टोकन संख्या, कतार की स्थिति, न्यूनतम समर्थन मूल्य (MSP) अथवा नमी मानकों के विषय में पूछ सकते हैं।'
          : 'Welcome! I am your Kisan AI Assistant. You can ask me about your booking token, estimated queue wait time, official MSP rates, moisture regulations, or DBT payment progress.'),
      source: 'KisanSetu Agricultural Intelligence Engine'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (queryText) => {
    const textToSend = queryText || input;
    if (!textToSend.trim()) return;

    const userMessage = { sender: 'user', text: textToSend };
    setMessages(prev => [...prev, userMessage]);
    if (!queryText) setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/assistant', {
        query: textToSend,
        language: lang
      });

      const botMessage = {
        sender: 'bot',
        text: res.data.data.answer,
        source: res.data.data.source
      };
      setMessages(prev => [...prev, botMessage]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          sender: 'bot',
          text: 'Server connection interrupted. Please ensure the backend is running.',
          source: 'System Error'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Text-to-speech Web Speech API
  const handleSpeak = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      if (lang === 'hi') utterance.lang = 'hi-IN';
      else if (lang === 'pa') utterance.lang = 'pa-IN';
      else utterance.lang = 'en-IN';
      window.speechSynthesis.speak(utterance);
    }
  };

  const sampleQuestions = lang === 'pa' ? [
    'ਮੇਰੇ ਟੋਕਨ ਦੀ ਸਥਿਤੀ ਅਤੇ ਕਤਾਰ ਵਿੱਚ ਸਮਾਂ ਕਿੰਨਾ ਹੈ?',
    'ਕਣਕ ਅਤੇ ਝੋਨੇ ਦਾ ਸਰਕਾਰੀ ਐਮ.ਐਸ.ਪੀ. ਰੇਟ ਕੀ ਹੈ?',
    'ਮੰਡੀ ਵਿੱਚ ਫ਼ਸਲ ਲਈ ਵੱਧ ਤੋਂ ਵੱਧ ਨਮੀ ਦੀ ਹੱਦ ਕੀ ਹੈ?',
    'ਮੇਰਾ ਡੀ.ਬੀ.ਟੀ. ਭੁਗਤਾਨ ਕਦੋਂ ਤੱਕ ਖਾਤੇ ਵਿੱਚ ਆਵੇਗਾ?',
    'ਮੰਡੀ ਜਾਣ ਵੇਲੇ ਨਾਲ ਕਿਹੜੇ ਕਾਗਜ਼ਾਤ ਲੈ ਕੇ ਜਾਣੇ ਜ਼ਰੂਰੀ ਹਨ?'
  ] : (lang === 'hi' ? [
    'मेरे टोकन की स्थिति और कतार में प्रतीक्षा समय क्या है?',
    'गेहूं और धान का आधिकारिक एमएसपी क्या है?',
    'उपज में अधिकतम स्वीकार्य नमी की सीमा क्या है?',
    'खरीद के बाद डीबीटी भुगतान खाते में कब आएगा?',
    'मंडी में ले जाने हेतु आवश्यक दस्तावेज कौन से हैं?'
  ] : [
    'What is my active token and queue wait time?',
    'What are the official 2026-27 MSP rates for Wheat & Paddy?',
    'What is the maximum permissible grain moisture percentage?',
    'When will my procurement DBT payment be credited?',
    'What documents are required to bring to the procurement centre?'
  ]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Header with Language Selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-extrabold text-slate-900 flex items-center">
              <Sparkles className="w-6 h-6 mr-2 text-amber-500" />
              Kisan AI Sahayak (ਕਿਸਾਨ ਏ.ਆਈ. ਸਹਾਇਕ)
            </h1>
            <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 text-xs font-bold rounded-full border border-amber-300">
              Multilingual Assistant
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Grounded in your live tokens, PFMS DBT ledger, and official Food Corporation quality manuals
          </p>
        </div>

        {/* Language Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
          <button
            onClick={() => changeLanguage('pa')}
            className={`px-3 py-1.5 rounded-lg transition ${lang === 'pa' ? 'bg-white text-emerald-800 shadow-sm font-bold' : 'text-slate-600'}`}
          >
            ਪੰਜਾਬੀ
          </button>
          <button
            onClick={() => changeLanguage('hi')}
            className={`px-3 py-1.5 rounded-lg transition ${lang === 'hi' ? 'bg-white text-emerald-800 shadow-sm font-bold' : 'text-slate-600'}`}
          >
            हिन्दी
          </button>
          <button
            onClick={() => changeLanguage('en')}
            className={`px-3 py-1.5 rounded-lg transition ${lang === 'en' ? 'bg-white text-emerald-800 shadow-sm font-bold' : 'text-slate-600'}`}
          >
            English
          </button>
        </div>
      </div>

      {/* Suggested Questions Pills */}
      <div className="flex flex-wrap gap-2">
        {sampleQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(q)}
            className="text-xs bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300 px-3 py-1.5 rounded-full shadow-sm transition"
          >
            💡 {q}
          </button>
        ))}
      </div>

      {/* Chat Messages Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
        <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50/50">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start space-x-3 ${m.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white ${
                  m.sender === 'user'
                    ? 'bg-emerald-700'
                    : 'bg-gradient-to-br from-amber-500 to-amber-600 shadow-md'
                }`}
              >
                {m.sender === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>

              <div
                className={`max-w-[80%] rounded-2xl p-4 shadow-sm text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-emerald-700 text-white font-medium rounded-tr-none'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                }`}
              >
                <p className="whitespace-pre-line text-sm">{m.text}</p>
                
                {m.source && (
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span className="flex items-center text-emerald-700">
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      {m.source}
                    </span>
                    <button
                      onClick={() => handleSpeak(m.text)}
                      className="text-slate-400 hover:text-slate-700 ml-2"
                      title="Audio Speech Output"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center text-white">
                <Bot className="w-5 h-5" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-4 text-xs text-slate-500 flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping"></span>
                <span>Retrieving verified Mandi data...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white border-t border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center space-x-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === 'pa' ? 'ਇੱਥੇ ਆਪਣਾ ਸਵਾਲ ਪੁੱਛੋ...' : (lang === 'hi' ? 'यहाँ अपना प्रश्न पूछें...' : 'Ask your procurement query here...')}
              className="flex-1 px-4 py-3 border border-slate-300 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-5 py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-md transition disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

    </div>
  );
};

export default AiAssistantPage;
