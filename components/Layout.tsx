import React from 'react';
import { User, UserRole, ViewState } from '../types';
import { USERS } from '../constants';
import { 
  Users, 
  MessageSquare, 
  LayoutDashboard, 
  Bot,
  Mic
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentUser: User;
  onSwitchUser: (user: User) => void;
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  onTriggerIncomingCall?: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  currentUser, 
  onSwitchUser, 
  currentView, 
  onNavigate
}) => {
  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-indigo-900 text-white flex flex-col shadow-xl z-20">
        <div className="p-6 border-b border-indigo-800">
          <div className="flex items-center gap-2 font-bold text-xl">
            <Users className="text-indigo-400" />
            <span>Mentorship.ai</span>
          </div>
          <div className="mt-4 flex items-center gap-3 bg-indigo-800/50 p-3 rounded-lg">
            <img src={currentUser.avatar} alt={currentUser.name} className="w-10 h-10 rounded-full border-2 border-indigo-400" />
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate">{currentUser.name}</p>
              <p className="text-xs text-indigo-300 uppercase tracking-wider">{currentUser.role}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => onNavigate(ViewState.DASHBOARD)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === ViewState.DASHBOARD ? 'bg-indigo-700 text-white' : 'text-indigo-200 hover:bg-indigo-800'}`}
          >
            <LayoutDashboard size={20} />
            Dashboard
          </button>
          
          <button 
            onClick={() => onNavigate(ViewState.DISCOVERY)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === ViewState.DISCOVERY ? 'bg-indigo-700 text-white' : 'text-indigo-200 hover:bg-indigo-800'}`}
          >
            <Users size={20} />
            Find {currentUser.role === UserRole.MENTOR ? 'Students' : 'Mentors'}
          </button>

           <button 
            onClick={() => onNavigate(ViewState.CHAT)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === ViewState.CHAT ? 'bg-indigo-700 text-white' : 'text-indigo-200 hover:bg-indigo-800'}`}
          >
            <MessageSquare size={20} />
            Messages
          </button>

          <div className="pt-4 mt-4 border-t border-indigo-800">
             <p className="px-4 text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">AI Tools</p>
            <button 
              onClick={() => onNavigate(ViewState.AI_ASSISTANT)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === ViewState.AI_ASSISTANT ? 'bg-indigo-700 text-white' : 'text-indigo-200 hover:bg-indigo-800'}`}
            >
              <Bot size={20} />
              AI Assistant
            </button>
             <button 
              onClick={() => onNavigate(ViewState.LIVE_MENTOR)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === ViewState.LIVE_MENTOR ? 'bg-indigo-700 text-white' : 'text-indigo-200 hover:bg-indigo-800'}`}
            >
              <Mic size={20} />
              Live Mentor
            </button>
          </div>
        </nav>

        {/* Debug User Switcher */}
        <div className="p-4 border-t border-indigo-800 bg-indigo-950">
          <p className="text-xs text-indigo-400 mb-2 uppercase font-bold">Switch User</p>
          <div className="flex flex-wrap gap-2">
            {USERS.map(u => (
              <button 
                key={u.id}
                onClick={() => onSwitchUser(u)}
                className={`w-8 h-8 rounded-full border-2 overflow-hidden ${currentUser.id === u.id ? 'border-white' : 'border-transparent opacity-50 hover:opacity-100'}`}
                title={`${u.name} (${u.role})`}
              >
                <img src={u.avatar} alt={u.name} />
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative">
        {children}
      </main>
    </div>
  );
};