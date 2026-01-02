import React, { useState, useEffect, useRef } from 'react';
import { User, Message, Match } from '../types';
import { MESSAGES_STORE, addMessage, getMessagesForMatch, MATCHES_STORE, USERS } from '../constants';
import { generateMentorReply } from '../services/geminiService';
import { Send, ArrowLeft, Phone, Loader2, Search, Clock } from 'lucide-react';

interface ChatViewProps {
  currentUser: User;
  matchId: string | null;
  onBack: () => void;
  onSelectMatch?: (id: string) => void;
}

// Utility to format dates for headers
const getDateLabel = (date: Date) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (msgDate.getTime() === today.getTime()) return 'Today';
  if (msgDate.getTime() === yesterday.getTime()) return 'Yesterday';
  
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
};

export const ChatView: React.FC<ChatViewProps> = ({ currentUser, matchId, onBack, onSelectMatch }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // --- DERIVED STATE ---
  const activeMatch = matchId ? MATCHES_STORE.find(m => m.id === matchId) : null;
  const otherUserId = activeMatch ? (activeMatch.studentId === currentUser.id ? activeMatch.mentorId : activeMatch.studentId) : null;
  const otherUser = USERS.find(u => u.id === otherUserId);

  // --- EFFECTS ---
  useEffect(() => {
    if (activeMatch) {
        setMessages(getMessagesForMatch(activeMatch.id));
    }
  }, [activeMatch, isTyping]); 

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, matchId]);

  // --- HANDLERS ---
  const handleSend = async () => {
    if (!inputValue.trim() || !activeMatch || !otherUser) return;

    const userMsgText = inputValue;
    const newMessage: Message = {
      id: Date.now().toString(),
      matchId: activeMatch.id,
      senderId: currentUser.id,
      text: userMsgText,
      timestamp: new Date().toISOString(),
    };

    // Update global store
    const updatedMessages = addMessage(newMessage);
    setMessages(updatedMessages);
    setInputValue('');
    setIsTyping(true);

    try {
        // Generate AI Reply
        const aiReplyText = await generateMentorReply(
            updatedMessages,
            userMsgText,
            otherUser, 
            currentUser
        );

        const replyMessage: Message = {
            id: (Date.now() + 1).toString(),
            matchId: activeMatch.id,
            senderId: otherUser.id,
            text: aiReplyText,
            timestamp: new Date().toISOString(),
        };

        const withReply = addMessage(replyMessage);
        setMessages(withReply);
    } catch (e) {
        console.error("AI Reply Error", e);
    } finally {
        setIsTyping(false);
    }
  };

  // --- VIEW: HISTORY LIST (Master) ---
  if (!matchId || !activeMatch || !otherUser) {
    // Get all matches for current user
    const myMatches = MATCHES_STORE.filter(m => m.studentId === currentUser.id || m.mentorId === currentUser.id);
    
    // Sort matches by latest message timestamp
    const sortedMatches = myMatches.map(match => {
        const matchMsgs = getMessagesForMatch(match.id);
        const lastMsg = matchMsgs[matchMsgs.length - 1];
        return { match, lastMsg };
    }).sort((a, b) => {
        const timeA = a.lastMsg ? new Date(a.lastMsg.timestamp).getTime() : new Date(a.match.createdAt).getTime();
        const timeB = b.lastMsg ? new Date(b.lastMsg.timestamp).getTime() : new Date(b.match.createdAt).getTime();
        return timeB - timeA;
    });

    return (
        <div className="flex flex-col h-full bg-white">
            <header className="px-6 py-4 border-b border-gray-200 bg-white">
                <h2 className="text-2xl font-bold text-gray-900">Messages</h2>
                <div className="mt-4 relative">
                    <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                    <input 
                        type="text" 
                        placeholder="Search conversations..." 
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
            </header>
            <div className="flex-1 overflow-y-auto">
                {sortedMatches.length > 0 ? sortedMatches.map(({ match, lastMsg }) => {
                    const peerId = match.studentId === currentUser.id ? match.mentorId : match.studentId;
                    const peer = USERS.find(u => u.id === peerId);
                    if (!peer) return null;

                    return (
                        <div 
                            key={match.id}
                            onClick={() => onSelectMatch?.(match.id)}
                            className="flex items-center gap-4 p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-50 transition-colors"
                        >
                            <div className="relative">
                                <img src={peer.avatar} alt={peer.name} className="w-12 h-12 rounded-full object-cover" />
                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline">
                                    <h3 className="font-semibold text-gray-900 truncate">{peer.name}</h3>
                                    {lastMsg && (
                                        <span className="text-xs text-gray-400 whitespace-nowrap ml-2">
                                            {getDateLabel(new Date(lastMsg.timestamp))}
                                        </span>
                                    )}
                                </div>
                                <p className={`text-sm truncate mt-0.5 ${lastMsg ? 'text-gray-600' : 'text-gray-400 italic'}`}>
                                    {lastMsg ? lastMsg.text : 'Start a conversation'}
                                </p>
                            </div>
                        </div>
                    );
                }) : (
                    <div className="p-8 text-center text-gray-500 flex flex-col items-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <Clock size={24} className="text-gray-400" />
                        </div>
                        <p>No conversation history yet.</p>
                        <button onClick={onBack} className="mt-4 text-indigo-600 font-medium hover:underline">
                            Go to Dashboard
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
  }

  // --- VIEW: CHAT DETAIL (Detail) ---
  
  // Group messages by date
  const groupedMessages: { [key: string]: Message[] } = {};
  messages.forEach(msg => {
    const dateKey = getDateLabel(new Date(msg.timestamp));
    if (!groupedMessages[dateKey]) groupedMessages[dateKey] = [];
    groupedMessages[dateKey].push(msg);
  });

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Chat Header */}
      <header className="px-6 py-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10 shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div className="relative">
            <img src={otherUser.avatar} className="w-10 h-10 rounded-full border border-gray-100" alt={otherUser.name} />
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
          </div>
          <div>
            <h3 className="font-bold text-gray-900">{otherUser.name}</h3>
            <p className="text-xs text-gray-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full inline-block"></span> Active now
            </p>
          </div>
        </div>
        <div className="flex gap-2">
            <button className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors">
                <Phone size={20} />
            </button>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50">
        {Object.entries(groupedMessages).map(([dateLabel, msgs]) => (
            <div key={dateLabel}>
                <div className="flex justify-center mb-6">
                    <span className="bg-gray-200/60 text-gray-600 text-xs font-medium px-3 py-1 rounded-full">
                        {dateLabel}
                    </span>
                </div>
                <div className="space-y-4">
                    {msgs.map((msg) => {
                    const isMe = msg.senderId === currentUser.id;
                    return (
                        <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] rounded-2xl px-5 py-3 shadow-sm ${
                            isMe 
                            ? 'bg-indigo-600 text-white rounded-br-none' 
                            : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                        }`}>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                            <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                        </div>
                        </div>
                    );
                    })}
                </div>
            </div>
        ))}
        
        {isTyping && (
             <div className="flex justify-start">
              <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm">
                 <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"></span>
                 </div>
              </div>
            </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-2 max-w-4xl mx-auto">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your message..."
            className="flex-1 px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all bg-gray-50 focus:bg-white"
            disabled={isTyping}
          />
          <button 
            onClick={handleSend}
            disabled={isTyping || !inputValue.trim()}
            className={`p-3 rounded-xl transition-colors shadow-sm flex items-center justify-center ${
                isTyping || !inputValue.trim() 
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
            }`}
          >
            {isTyping ? <Loader2 size={20} className="animate-spin"/> : <Send size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
};