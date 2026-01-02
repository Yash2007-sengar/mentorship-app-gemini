import React, { useState, useEffect } from 'react';
import { User, UserRole, ViewState } from '../types';
import { USERS, MATCHES_STORE, createMatch } from '../constants';
import { findSmartMatches } from '../services/geminiService';
import { Sparkles, ArrowRight, UserPlus, Check, MessageCircle } from 'lucide-react';

interface DiscoveryProps {
  currentUser: User;
  onNavigate: (view: ViewState, matchId?: string) => void;
}

export const Discovery: React.FC<DiscoveryProps> = ({ currentUser, onNavigate }) => {
  const [recommendations, setRecommendations] = useState<Array<{user: User, score: number, reason: string}>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [existingMatchIds, setExistingMatchIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Determine which users are already matched
    const matchedUserIds = new Set<string>();
    MATCHES_STORE.forEach(m => {
        if (m.studentId === currentUser.id) matchedUserIds.add(m.mentorId);
        if (m.mentorId === currentUser.id) matchedUserIds.add(m.studentId);
    });
    setExistingMatchIds(matchedUserIds);

    const fetchMatches = async () => {
      setIsLoading(true);
      // Filter potential matches (opposite role)
      const candidates = USERS.filter(u => u.role !== currentUser.role && u.id !== currentUser.id);
      
      try {
        const matches = await findSmartMatches(currentUser, candidates);
        
        // Merge with user data
        const enriched = matches.map(m => {
          const user = candidates.find(c => c.id === m.mentorId);
          return user ? { user, score: m.score, reason: m.reason } : null;
        }).filter((item): item is {user: User, score: number, reason: string} => item !== null);
        
        // Sort by score
        enriched.sort((a, b) => b.score - a.score);
        
        setRecommendations(enriched);
      } catch (e) {
        console.error("Matching failed", e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMatches();
  }, [currentUser]);

  const handleConnect = (otherUserId: string) => {
    // Check if match already exists to avoid duplicates
    const existing = MATCHES_STORE.find(m => 
        (m.studentId === currentUser.id && m.mentorId === otherUserId) || 
        (m.mentorId === currentUser.id && m.studentId === otherUserId)
    );

    if (existing) {
        onNavigate(ViewState.CHAT, existing.id);
    } else {
        const newMatch = createMatch(currentUser.id, otherUserId);
        onNavigate(ViewState.CHAT, newMatch.id);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          {currentUser.role === UserRole.STUDENT ? 'Find Your Mentor' : 'Discover Students'}
        </h1>
        <p className="text-gray-500 mt-2">
          AI-powered smart matching based on your profile and goals.
        </p>
      </header>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="text-indigo-600 font-medium animate-pulse">Analyzing compatibility profiles...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {recommendations.map(({ user, score, reason }) => {
            const isConnected = existingMatchIds.has(user.id);
            return (
                <div key={user.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
                <div className="p-6">
                    <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                        <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-full object-cover" />
                        <div>
                        <h3 className="text-lg font-bold text-gray-900">{user.name}</h3>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {user.expertSkills?.slice(0, 3).map(skill => (
                            <span key={skill} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs rounded-full font-medium">
                                {skill}
                            </span>
                            ))}
                            {user.desiredSkills?.slice(0, 3).map(skill => (
                            <span key={skill} className="px-2 py-0.5 bg-green-50 text-green-700 text-xs rounded-full font-medium">
                                Target: {skill}
                            </span>
                            ))}
                        </div>
                        </div>
                    </div>
                    <div className="flex flex-col items-end">
                        <span className={`text-xl font-bold ${score > 85 ? 'text-green-600' : score > 70 ? 'text-yellow-600' : 'text-gray-500'}`}>
                        {score}%
                        </span>
                        <span className="text-xs text-gray-400">Match</span>
                    </div>
                    </div>
                    
                    <div className="mt-4 bg-indigo-50/50 p-3 rounded-lg border border-indigo-100">
                    <div className="flex items-center gap-2 mb-1">
                        <Sparkles size={14} className="text-indigo-500" />
                        <span className="text-xs font-bold text-indigo-700">AI Insight</span>
                    </div>
                    <p className="text-sm text-gray-700 italic">"{reason}"</p>
                    </div>

                    <p className="mt-4 text-sm text-gray-600 line-clamp-2">{user.bio}</p>

                    <div className="mt-6">
                    <button 
                        onClick={() => handleConnect(user.id)}
                        className={`w-full py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 transition-all ${
                        isConnected
                        ? 'bg-white border-2 border-indigo-600 text-indigo-700 hover:bg-indigo-50'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
                        }`}
                    >
                        {isConnected ? (
                        <>
                            <MessageCircle size={18} />
                            Message
                        </>
                        ) : (
                        <>
                            <UserPlus size={18} />
                            Connect & Chat
                        </>
                        )}
                    </button>
                    </div>
                </div>
                </div>
            );
          })}
        </div>
      )}
    </div>
  );
};