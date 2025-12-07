import React from 'react';
import { BookOpen, Code, Calculator, Atom, Globe, User, LogOut } from 'lucide-react';
import { LearningSession, ModuleType, UserProfile, SkillLevel } from '../types';

interface SidebarProps {
  sessions: LearningSession[];
  activeSessionId: string | null;
  user: UserProfile;
  onSelectSession: (id: string) => void;
  onNewSession: (type: ModuleType) => void;
  onUpdateSkill: (level: SkillLevel) => void;
  onClearKey: () => void;
  className?: string;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  sessions, 
  activeSessionId, 
  user, 
  onSelectSession, 
  onNewSession,
  onUpdateSkill,
  onClearKey,
  className 
}) => {
  
  const getIcon = (type: ModuleType) => {
    switch (type) {
      case ModuleType.Coding: return <Code size={18} />;
      case ModuleType.Math: return <Calculator size={18} />;
      case ModuleType.Science: return <Atom size={18} />;
      case ModuleType.Language: return <Globe size={18} />;
      default: return <BookOpen size={18} />;
    }
  };

  return (
    <div className={`flex flex-col h-full bg-slate-900 text-slate-300 ${className}`}>
      {/* Brand */}
      <div className="p-6">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 bg-gradient-to-tr from-brand-400 to-brand-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">N</span>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">NeuroSpark</h1>
        </div>
        <p className="text-xs text-slate-500 pl-10">AI Learning Platform</p>
      </div>

      {/* New Chat Buttons */}
      <div className="px-4 mb-6">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-2">New Lesson</p>
        <div className="grid grid-cols-2 gap-2">
            {[ModuleType.Coding, ModuleType.Math, ModuleType.Science, ModuleType.Language].map((type) => (
                 <button
                 key={type}
                 onClick={() => onNewSession(type)}
                 className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-medium transition-colors text-left border border-slate-700/50"
               >
                 <span className="text-brand-400">{getIcon(type)}</span>
                 {type}
               </button>
            ))}
        </div>
      </div>

      {/* History */}
      <div className="flex-1 overflow-y-auto px-4 mb-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-2">Recent Lessons</p>
        <div className="space-y-1">
          {sessions.length === 0 && (
             <div className="px-2 py-4 text-sm text-slate-600 italic text-center">
                No history yet. Start learning!
             </div>
          )}
          {sessions.slice().reverse().map((session) => (
            <button
              key={session.moduleId}
              onClick={() => onSelectSession(session.moduleId)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition-all group ${
                activeSessionId === session.moduleId 
                  ? 'bg-brand-900/30 text-brand-300 border border-brand-800/50' 
                  : 'hover:bg-slate-800 border border-transparent'
              }`}
            >
              <span className={`opacity-70 group-hover:opacity-100 transition-opacity ${
                  activeSessionId === session.moduleId ? 'text-brand-400' : ''
              }`}>
                  {getIcon(session.moduleType)}
              </span>
              <div className="flex-1 text-left truncate">
                <div className="truncate font-medium">{session.topic}</div>
                <div className="text-[10px] text-slate-500 flex justify-between mt-0.5">
                    <span>{new Date(session.lastUpdated).toLocaleDateString()}</span>
                    <span>{session.progress}%</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* User Profile / Settings */}
      <div className="p-4 bg-slate-950/50 border-t border-slate-800">
        <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center">
                <User size={20} className="text-slate-400" />
            </div>
            <div>
                <p className="text-sm font-medium text-white">{user.name}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <p className="text-xs text-slate-400">Online</p>
                </div>
            </div>
        </div>
        
        <div className="space-y-3">
            <div>
                <label className="text-xs text-slate-500 font-medium block mb-1">Skill Level</label>
                <select 
                    value={user.skillLevel}
                    onChange={(e) => onUpdateSkill(e.target.value as SkillLevel)}
                    className="w-full bg-slate-800 border border-slate-700 rounded text-xs text-slate-300 py-1.5 px-2 focus:outline-none focus:border-brand-500"
                >
                    <option value={SkillLevel.Beginner}>Beginner</option>
                    <option value={SkillLevel.Intermediate}>Intermediate</option>
                    <option value={SkillLevel.Advanced}>Advanced</option>
                </select>
            </div>
            
            <button 
                onClick={onClearKey}
                className="w-full flex items-center justify-center gap-2 py-1.5 px-2 bg-slate-800 hover:bg-red-900/20 text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-900/30 rounded text-xs transition-colors"
            >
                <LogOut size={12} />
                Reset API Key
            </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;