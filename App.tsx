import React, { useState } from 'react';
import { UserRole, ViewState, User } from './types';
import { Layout } from './components/Layout';
import { Discovery } from './components/Discovery';
import { Dashboard } from './components/Dashboard';
import { ChatView } from './components/ChatView';
import { AiAssistant } from './components/AiAssistant';
import { LiveConversation } from './components/LiveConversation';
import { VideoSession } from './components/VideoSession';
import { USERS } from './constants';

const App: React.FC = () => {
  // Mock Authentication State
  const [currentUser, setCurrentUser] = useState(USERS[0]); // Default to a Student
  const [currentView, setCurrentView] = useState<ViewState>(ViewState.DISCOVERY);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  
  const handleNavigate = (view: ViewState, matchId?: string) => {
    setCurrentView(view);
    // If specific match provided, open it. 
    // If navigating to generic CHAT view via sidebar, clear active match to show history list.
    setActiveMatchId(matchId || null);
  };

  const renderContent = () => {
    switch (currentView) {
      case ViewState.DISCOVERY:
        return <Discovery currentUser={currentUser} onNavigate={handleNavigate} />;
      case ViewState.DASHBOARD:
        return <Dashboard currentUser={currentUser} onNavigate={handleNavigate} />;
      case ViewState.CHAT:
        return (
          <ChatView 
            currentUser={currentUser} 
            matchId={activeMatchId} 
            onBack={() => {
              if (activeMatchId) {
                // If in a chat, back goes to the list
                setActiveMatchId(null);
              } else {
                // If in list, back goes to dashboard
                handleNavigate(ViewState.DASHBOARD);
              }
            }}
            onSelectMatch={(id) => setActiveMatchId(id)}
          />
        );
      case ViewState.AI_ASSISTANT:
        return <AiAssistant />;
      case ViewState.LIVE_MENTOR:
        return <LiveConversation />;
      case ViewState.VIDEO:
        return <VideoSession onEndSession={() => handleNavigate(ViewState.DASHBOARD)} />;
      default:
        return <Discovery currentUser={currentUser} onNavigate={handleNavigate} />;
    }
  };

  return (
    <Layout 
      currentUser={currentUser} 
      onSwitchUser={setCurrentUser}
      currentView={currentView}
      onNavigate={handleNavigate}
    >
      {renderContent()}
    </Layout>
  );
};

export default App;