import React, { useState, useEffect, useRef } from 'react';
import { Message, SkillLevel, ModuleType, LearningSession } from '../types';
import { CerebrasTutor } from '../services/cerebrasService';
import { ArrowUp, User, Bot, RefreshCw, AlertCircle } from 'lucide-react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

interface ChatAreaProps {
  session: LearningSession;
  skillLevel: SkillLevel;
  apiKey: string;
  onUpdateSession: (updatedSession: LearningSession) => void;
  onBack: () => void;
}

const ChatArea: React.FC<ChatAreaProps> = ({ session, skillLevel, apiKey, onUpdateSession, onBack }) => {
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session.messages]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;
    setError(null);

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    const updatedMessages = [...session.messages, userMsg];
    // Optimistic update
    onUpdateSession({
      ...session,
      messages: updatedMessages,
      lastUpdated: Date.now()
    });
    setInput('');
    setIsStreaming(true);

    try {
      // Create tutor instance here to ensure it has the latest history from props (session.messages)
      // Note: session.messages here is the history *before* the current userMsg, which is what we want to pass as context.
      const tutor = new CerebrasTutor(apiKey, skillLevel, session.moduleType, session.messages);
      const stream = tutor.sendMessageStream(userMsg.text);
      
      let fullResponse = '';
      const modelMsgId = (Date.now() + 1).toString();
      
      // Add placeholder model message
      const modelMsgPlaceholder: Message = {
        id: modelMsgId,
        role: 'model',
        text: '',
        timestamp: Date.now()
      };
      
      let currentMessages = [...updatedMessages, modelMsgPlaceholder];
      
      // Helper to update the specific model message in the list
      const updateStreamingMessage = (text: string) => {
         const newMsgs = [...currentMessages];
         newMsgs[newMsgs.length - 1] = { ...newMsgs[newMsgs.length - 1], text };
         onUpdateSession({ ...session, messages: newMsgs, lastUpdated: Date.now() });
      };

      for await (const chunk of stream) {
        if (chunk) {
          fullResponse += chunk;
          updateStreamingMessage(fullResponse);
        }
      }

      // Calculate simple progress increment based on interaction length
      const newProgress = Math.min(100, session.progress + 5);
      
      onUpdateSession({
        ...session,
        messages: [...updatedMessages, { ...modelMsgPlaceholder, text: fullResponse }],
        progress: newProgress,
        lastUpdated: Date.now()
      });

    } catch (err: any) {
      console.error("Chat error", err);
      // Construct a user-friendly error message that still contains the core reason
      let errorMessage = "I'm having trouble connecting to the Cerebras Cloud.";
      
      if (err.message === "Invalid API Key") {
          errorMessage = "Authentication failed. Please check your API key in settings.";
      } else if (err.message) {
          errorMessage = `Connection error: ${err.message}`;
      }
      
      setError(errorMessage);
      
      const errorMsg: Message = {
        id: Date.now().toString(),
        role: 'model',
        text: errorMessage,
        timestamp: Date.now()
      };
       onUpdateSession({
        ...session,
        messages: [...updatedMessages, errorMsg],
        lastUpdated: Date.now()
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Helper to safely render markdown
  const renderMarkdown = (text: string) => {
    const rawHtml = marked.parse(text) as string;
    const sanitizedHtml = DOMPurify.sanitize(rawHtml);
    return { __html: sanitizedHtml };
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="md:hidden text-slate-500 hover:text-slate-700">
            &larr; Back
          </button>
          <div>
            <h2 className="font-semibold text-slate-800">{session.topic}</h2>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className={`px-2 py-0.5 rounded-full ${
                session.moduleType === ModuleType.Coding ? 'bg-blue-100 text-blue-700' :
                session.moduleType === ModuleType.Math ? 'bg-indigo-100 text-indigo-700' :
                'bg-emerald-100 text-emerald-700'
              }`}>
                {session.moduleType}
              </span>
              <span>•</span>
              <span>{skillLevel} Level</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
            <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-brand-500 transition-all duration-500"
                    style={{ width: `${session.progress}%` }}
                />
            </div>
            <span className="text-xs font-medium text-slate-600">{session.progress}%</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {session.messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 p-8">
                <Bot size={48} className="mb-4 text-slate-200" />
                <p className="text-lg font-medium text-slate-600">Start your lesson</p>
                <p className="text-sm max-w-md mt-2">
                    Ask a question about {session.topic.toLowerCase()} or ask me to explain a concept to get started.
                </p>
            </div>
        )}
        {session.messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0 mt-1">
                  <Bot size={16} className="text-brand-600" />
                </div>
              )}
              
              <div
                className={`max-w-[85%] rounded-2xl px-5 py-3 shadow-sm text-sm leading-relaxed ${
                  isUser
                    ? 'bg-brand-600 text-white rounded-tr-none user-bubble'
                    : 'bg-white border border-slate-100 text-slate-800 rounded-tl-none'
                }`}
              >
                <div 
                    className="markdown-content"
                    dangerouslySetInnerHTML={renderMarkdown(msg.text)} 
                />
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0 mt-1">
                  <User size={16} className="text-slate-500" />
                </div>
              )}
            </div>
          );
        })}
        {isStreaming && session.messages[session.messages.length - 1]?.role === 'user' && (
           <div className="flex gap-4 justify-start">
             <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0 mt-1">
                <Bot size={16} className="text-brand-600" />
              </div>
              <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none px-5 py-4 shadow-sm flex items-center gap-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full typing-dot"></div>
              </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-100">
        {error && (
            <div className="mb-2 flex items-center gap-2 text-xs text-red-500 bg-red-50 p-2 rounded-lg">
                <AlertCircle size={14} />
                <span>{error}</span>
            </div>
        )}
        <div className="relative flex items-center">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything..."
            className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 resize-none text-sm shadow-inner"
            rows={1}
            style={{ minHeight: '48px', maxHeight: '120px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            className="absolute right-2 p-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isStreaming ? <RefreshCw className="animate-spin" size={18} /> : <ArrowUp size={18} />}
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-400 mt-2">
            NeuroSpark uses Cerebras LLMs (Llama 3.3 70B). Verify important info.
        </p>
      </div>
    </div>
  );
};

export default ChatArea;