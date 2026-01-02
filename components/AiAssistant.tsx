import React, { useState, useRef, useEffect } from 'react';
import { askAiAssistant, askAiWithGrounding, SearchResult } from '../services/geminiService';
import { Send, Bot, Globe, Sparkles, Loader2, User as UserIcon, Link as LinkIcon } from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: Array<{ title: string; uri: string }>;
}

export const AiAssistant: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: 'welcome',
    role: 'assistant',
    text: "Hello! I'm your AI Career Coach. You can ask me general questions, or toggle 'Google Search' for up-to-date information on market trends, tech news, or salaries."
  }]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      let responseText = '';
      let sources: Array<{ title: string; uri: string }> = [];

      if (useSearch) {
        const result = await askAiWithGrounding(userMsg.text);
        responseText = result.text;
        sources = result.sources;
      } else {
        responseText = await askAiAssistant(userMsg.text);
      }

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: responseText,
        sources
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (error) {
      console.error("AI Error:", error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        text: "I encountered an error processing your request. Please try again."
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 max-w-5xl mx-auto shadow-lg rounded-none md:rounded-2xl overflow-hidden my-0 md:my-4 border border-gray-200">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
            <Bot size={24} />
          </div>
          <div>
            <h1 className="font-bold text-gray-900 text-lg">AI Assistant</h1>
            <p className="text-xs text-gray-500">Powered by Gemini 3 Pro & Flash</p>
          </div>
        </div>
        
        {/* Toggle Search */}
        <button 
          onClick={() => setUseSearch(!useSearch)}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
            useSearch 
              ? 'bg-blue-100 text-blue-700 border border-blue-200 shadow-sm' 
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-transparent'
          }`}
        >
          {useSearch ? <Globe size={16} /> : <Sparkles size={16} />}
          {useSearch ? 'Search Grounding ON' : 'General Chat'}
        </button>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            {/* Avatar */}
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
              msg.role === 'assistant' ? 'bg-indigo-600 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              {msg.role === 'assistant' ? <Bot size={20} /> : <UserIcon size={20} />}
            </div>

            {/* Bubble */}
            <div className={`max-w-[80%] rounded-2xl px-6 py-4 shadow-sm ${
              msg.role === 'assistant' 
                ? 'bg-white border border-gray-100 text-gray-800 rounded-tl-none' 
                : 'bg-indigo-600 text-white rounded-tr-none'
            }`}>
              <div className="prose prose-sm max-w-none mb-1">
                 {/* Simple formatting for line breaks */}
                 {msg.text.split('\n').map((line, i) => <p key={i} className="mb-1 last:mb-0">{line}</p>)}
              </div>

              {/* Sources Display */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-500 mb-2 flex items-center gap-1">
                    <Globe size={12} /> Sources from Google Search
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {msg.sources.map((source, idx) => (
                      <a 
                        key={idx} 
                        href={source.uri} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-2 text-xs bg-gray-50 hover:bg-blue-50 text-blue-600 p-2 rounded border border-gray-200 transition-colors truncate"
                      >
                        <LinkIcon size={12} className="flex-shrink-0" />
                        <span className="truncate">{source.title || source.uri}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        
        {isTyping && (
           <div className="flex gap-4">
             <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <Bot size={20} />
             </div>
             <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-none px-6 py-4 shadow-sm flex items-center gap-2">
                <Loader2 size={16} className="animate-spin text-indigo-500" />
                <span className="text-sm text-gray-400 font-medium">Thinking...</span>
             </div>
           </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-gray-200">
        <div className="flex gap-2 max-w-4xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={useSearch ? "Ask a question about current events, jobs, or tech..." : "Ask for advice, code help, or mentorship tips..."}
            className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            disabled={isTyping}
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className={`p-3 rounded-xl transition-colors shadow-sm ${
              !input.trim() || isTyping
                ? 'bg-gray-200 text-gray-400' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};
