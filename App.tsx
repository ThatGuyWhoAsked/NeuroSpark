import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import { LearningSession, UserProfile, ModuleType, SkillLevel, AppState } from './types';
import * as Storage from './services/storageService';
import { generateTopicTitle } from './services/cerebrasService';
import { ShieldCheck, Database, Key, ArrowRight, Lock } from 'lucide-react';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<LearningSession[]>([]);
  const [user, setUser] = useState<UserProfile>(Storage.getStoredUser());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  
  // BYOK State
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [tempKey, setTempKey] = useState('');
  const [isLoadingKey, setIsLoadingKey] = useState(true);

  // Load data on mount
  useEffect(() => {
    const loadedSessions = Storage.getStoredSessions();
    const storedKey = Storage.getApiKey();
    
    setSessions(loadedSessions);
    if (storedKey) {
        setApiKey(storedKey);
    }
    setIsLoadingKey(false);
  }, []);

  const handleSaveKey = () => {
    if (tempKey.trim().length > 5) { 
        Storage.saveApiKey(tempKey.trim());
        setApiKey(tempKey.trim());
    }
  };

  const handleClearKey = () => {
      Storage.clearApiKey();
      setApiKey(null);
      setTempKey('');
  };

  const handleCreateSession = (type: ModuleType) => {
    const newSession: LearningSession = {
      moduleId: Date.now().toString(),
      moduleType: type,
      topic: `New ${type} Lesson`,
      messages: [],
      progress: 0,
      lastUpdated: Date.now(),
    };
    
    setSessions(prev => [...prev, newSession]);
    Storage.saveSession(newSession);
    setActiveSessionId(newSession.moduleId);
    setShowMobileSidebar(false);
  };

  const handleUpdateSession = async (updatedSession: LearningSession) => {
    // If it's the first user message, generate a title
    let sessionToSave = updatedSession;
    
    if (updatedSession.messages.length === 2 && updatedSession.messages[1].role === 'user' && apiKey) {
         // This is a fire-and-forget for the title to not block UI
         generateTopicTitle(apiKey, updatedSession.messages[1].text).then(title => {
             const titledSession = { ...updatedSession, topic: title };
             setSessions(prev => prev.map(s => s.moduleId === titledSession.moduleId ? titledSession : s));
             Storage.saveSession(titledSession);
         });
    }

    setSessions(prev => prev.map(s => s.moduleId === sessionToSave.moduleId ? sessionToSave : s));
    Storage.saveSession(sessionToSave);
  };

  const handleUpdateSkill = (level: SkillLevel) => {
    const updatedUser = { ...user, skillLevel: level };
    setUser(updatedUser);
    Storage.saveUser(updatedUser);
  };

  const activeSession = sessions.find(s => s.moduleId === activeSessionId);

  // Loading State
  if (isLoadingKey) {
      return <div className="h-screen bg-slate-900 flex items-center justify-center text-slate-500">Loading...</div>;
  }

  // Onboarding / BYOK Screen
  if (!apiKey) {
    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div className="max-w-2xl w-full bg-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-700">
                <div className="p-8 md:p-12 text-center">
                    <div className="w-16 h-16 bg-brand-500 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-lg shadow-brand-500/20">
                         <span className="text-white font-bold text-3xl">N</span>
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-4">Welcome to NeuroSpark</h1>
                    <p className="text-slate-400 mb-8 leading-relaxed max-w-lg mx-auto">
                        A secure, adaptive learning environment powered by Cerebras LLMs. 
                        Your data stays local. Your learning journey is personalized.
                    </p>

                    <div className="grid md:grid-cols-3 gap-6 text-left mb-10">
                        <div className="bg-slate-700/50 p-4 rounded-xl border border-slate-600">
                            <Key className="text-brand-400 mb-3" size={24} />
                            <h3 className="text-white font-medium mb-1">BYOK Model</h3>
                            <p className="text-xs text-slate-400">
                                Bring Your Own Key. We use the Cerebras API for ultra-fast inference. Keys are never sent to our servers.
                            </p>
                        </div>
                        <div className="bg-slate-700/50 p-4 rounded-xl border border-slate-600">
                            <Database className="text-brand-400 mb-3" size={24} />
                            <h3 className="text-white font-medium mb-1">Local Data</h3>
                            <p className="text-xs text-slate-400">
                                Lesson history and your API key are stored securely in your browser's encrypted storage.
                            </p>
                        </div>
                        <div className="bg-slate-700/50 p-4 rounded-xl border border-slate-600">
                            <ShieldCheck className="text-brand-400 mb-3" size={24} />
                            <h3 className="text-white font-medium mb-1">Adaptive AI</h3>
                            <p className="text-xs text-slate-400">
                                Lessons automatically adjust to your selected skill level using Llama 3.3 70B.
                            </p>
                        </div>
                    </div>

                    <div className="bg-slate-900/50 p-6 rounded-xl border border-slate-700/50 max-w-md mx-auto">
                         <label className="block text-left text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                            Enter Cerebras API Key
                         </label>
                         <div className="relative mb-4">
                            <Lock className="absolute left-3 top-3 text-slate-500" size={16} />
                            <input 
                                type="password"
                                value={tempKey}
                                onChange={(e) => setTempKey(e.target.value)}
                                placeholder="sk-..."
                                className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg py-2.5 pl-10 pr-4 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all text-sm"
                            />
                         </div>
                         <button 
                            onClick={handleSaveKey}
                            disabled={tempKey.length < 5}
                            className="w-full bg-brand-600 hover:bg-brand-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 rounded-lg font-semibold transition-all shadow-lg shadow-brand-600/20 flex items-center justify-center gap-2"
                        >
                            Start Learning <ArrowRight size={16} />
                        </button>
                         <p className="text-[10px] text-slate-500 mt-4">
                            Don't have a key? <a href="https://cloud.cerebras.ai/" target="_blank" rel="noreferrer" className="text-brand-400 hover:underline">Get one from Cerebras Cloud</a>.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-100 font-sans">
      {/* Mobile Sidebar Overlay */}
      {showMobileSidebar && (
        <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 w-72 bg-slate-900 z-50 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
        showMobileSidebar ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <Sidebar 
            sessions={sessions}
            activeSessionId={activeSessionId}
            user={user}
            onSelectSession={(id) => {
                setActiveSessionId(id);
                setShowMobileSidebar(false);
            }}
            onNewSession={handleCreateSession}
            onUpdateSkill={handleUpdateSkill}
            onClearKey={handleClearKey}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full w-full relative">
        {!activeSession ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                 <button 
                    onClick={() => setShowMobileSidebar(true)}
                    className="md:hidden absolute top-4 left-4 p-2 text-slate-600"
                 >
                    Menu
                 </button>
                 <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mb-6">
                    <span className="text-4xl">🎓</span>
                 </div>
                 <h2 className="text-2xl font-bold text-slate-800 mb-2">Ready to learn, {user.name}?</h2>
                 <p className="text-slate-500 max-w-md mb-8">
                    Select a module from the sidebar or start a new lesson to begin your daily progress.
                 </p>
                 <div className="flex gap-4">
                    <button 
                        onClick={() => handleCreateSession(ModuleType.Math)}
                        className="px-6 py-3 bg-white border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-sm"
                    >
                        Math Practice
                    </button>
                     <button 
                        onClick={() => handleCreateSession(ModuleType.Coding)}
                        className="px-6 py-3 bg-brand-600 text-white font-medium rounded-xl hover:bg-brand-700 transition-colors shadow-lg shadow-brand-500/20"
                    >
                        Coding Challenge
                    </button>
                 </div>
            </div>
        ) : (
            <ChatArea 
                session={activeSession}
                skillLevel={user.skillLevel}
                apiKey={apiKey}
                onUpdateSession={handleUpdateSession}
                onBack={() => {
                    setShowMobileSidebar(true);
                }}
            />
        )}
      </div>
    </div>
  );
};

export default App;