import { UserProfile, LearningSession, SkillLevel } from '../types';

const USER_KEY = 'neurospark_user';
const SESSIONS_KEY = 'neurospark_sessions';
const API_KEY_KEY = 'neurospark_api_key';

// Default User State
const defaultUser: UserProfile = {
  name: 'Learner',
  skillLevel: SkillLevel.Beginner,
  completedLessons: 0,
  streakDays: 1,
};

export const getStoredUser = (): UserProfile => {
  try {
    const data = localStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : defaultUser;
  } catch (e) {
    console.error("Failed to load user", e);
    return defaultUser;
  }
};

export const saveUser = (user: UserProfile): void => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getStoredSessions = (): LearningSession[] => {
  try {
    const data = localStorage.getItem(SESSIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to load sessions", e);
    return [];
  }
};

export const saveSession = (session: LearningSession): void => {
  const sessions = getStoredSessions();
  const existingIndex = sessions.findIndex(s => s.moduleId === session.moduleId);
  
  if (existingIndex >= 0) {
    sessions[existingIndex] = session;
  } else {
    sessions.push(session);
  }
  
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
};

export const deleteSession = (sessionId: string): void => {
  const sessions = getStoredSessions().filter(s => s.moduleId !== sessionId);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
};

export const getApiKey = (): string | null => {
  return localStorage.getItem(API_KEY_KEY);
};

export const saveApiKey = (key: string): void => {
  localStorage.setItem(API_KEY_KEY, key);
};

export const clearApiKey = (): void => {
  localStorage.removeItem(API_KEY_KEY);
};