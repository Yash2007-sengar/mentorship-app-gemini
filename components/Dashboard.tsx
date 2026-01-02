import React from 'react';
import { User, UserRole, ViewState, MatchStatus } from '../types';
import { MATCHES_STORE, USERS } from '../constants';
import { Calendar, MessageSquare, Video, Clock } from 'lucide-react';

interface DashboardProps {
  currentUser: User;
  onNavigate: (view: ViewState, matchId?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ currentUser, onNavigate }) => {
  // Filter matches for current user using the mutable store
  const myMatches = MATCHES_STORE.filter(m => 
    m.studentId === currentUser.id || m.mentorId === currentUser.id
  );

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Welcome back, {currentUser.name.split(' ')[0]}</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Stats & Active Mentorships */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Quick Actions / Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <p className="text-gray-500 text-sm font-medium">Active Matches</p>
              <p className="text-3xl font-bold text-indigo-600 mt-2">{myMatches.length}</p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <p className="text-gray-500 text-sm font-medium">Sessions this Month</p>
              <p className="text-3xl font-bold text-green-600 mt-2">4</p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <p className="text-gray-500 text-sm font-medium">Next Session</p>
              <p className="text-lg font-bold text-gray-800 mt-2">Tomorrow, 10am</p>
            </div>
          </div>

          {/* Active Mentorships List */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">Your Connections</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {myMatches.length > 0 ? myMatches.map(match => {
                const otherUserId = match.studentId === currentUser.id ? match.mentorId : match.studentId;
                const otherUser = USERS.find(u => u.id === otherUserId);
                
                if (!otherUser) return null;

                return (
                  <div key={match.id} className="p-6 flex items-center justify-between hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <img src={otherUser.avatar} className="w-12 h-12 rounded-full" alt={otherUser.name} />
                      <div>
                        <h3 className="font-semibold text-gray-900">{otherUser.name}</h3>
                        <p className="text-sm text-gray-500 capitalize">{otherUser.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => onNavigate(ViewState.CHAT, match.id)}
                        className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" 
                        title="Chat"
                      >
                        <MessageSquare size={20} />
                      </button>
                      <button 
                        onClick={() => onNavigate(ViewState.VIDEO, match.id)}
                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" 
                        title="Start Video Session"
                      >
                        <Video size={20} />
                      </button>
                    </div>
                  </div>
                );
              }) : (
                <div className="p-8 text-center text-gray-500">
                  No active matches yet. Go to Discovery to find one!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Upcoming & Requests */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Upcoming Sessions</h2>
            <div className="space-y-4">
              <div className="flex gap-4 items-start p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                <div className="bg-indigo-200 text-indigo-700 rounded-md p-2 flex flex-col items-center min-w-[3rem]">
                  <span className="text-xs font-bold uppercase">Oct</span>
                  <span className="text-lg font-bold">28</span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Code Review: React Hooks</p>
                  <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                    <Clock size={12} /> 10:00 AM - 11:00 AM
                  </p>
                </div>
              </div>
            </div>
            <button className="w-full mt-4 text-sm text-indigo-600 font-medium hover:text-indigo-800">
              Schedule New Session
            </button>
          </div>

          <div className="bg-gradient-to-br from-indigo-900 to-indigo-800 rounded-xl shadow-lg p-6 text-white">
             <h3 className="font-bold text-lg mb-2">Pro Tip</h3>
             <p className="text-indigo-100 text-sm mb-4">
               Mentorship is a two-way street. Prepare questions before every session to maximize value.
             </p>
             <button onClick={() => onNavigate(ViewState.DISCOVERY)} className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors">
               Find New Matches
             </button>
          </div>
        </div>

      </div>
    </div>
  );
};