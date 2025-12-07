export enum SkillLevel {
  Beginner = 'Beginner',
  Intermediate = 'Intermediate',
  Advanced = 'Advanced'
}

export enum ModuleType {
  Math = 'Math',
  Coding = 'Coding',
  Science = 'Science',
  Language = 'Language',
  History = 'History'
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface LearningSession {
  moduleId: string;
  moduleType: ModuleType;
  topic: string;
  messages: Message[];
  progress: number; // 0 to 100
  lastUpdated: number;
}

export interface UserProfile {
  name: string;
  skillLevel: SkillLevel;
  completedLessons: number;
  streakDays: number;
}

export interface AppState {
  currentView: 'onboarding' | 'dashboard' | 'chat';
  activeSessionId: string | null;
  user: UserProfile;
}