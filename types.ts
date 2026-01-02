// Phase 1: System Architecture & Schema Definition

export enum UserRole {
  MENTOR = 'MENTOR',
  STUDENT = 'STUDENT',
}

export enum MatchStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  REJECTED = 'REJECTED',
}

export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  DISCOVERY = 'DISCOVERY',
  CHAT = 'CHAT',
  AI_ASSISTANT = 'AI_ASSISTANT',
  LIVE_MENTOR = 'LIVE_MENTOR',
  VIDEO = 'VIDEO',
}

// Table: Users
export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar: string;
  bio: string;
  expertSkills: string[]; // For Mentors
  desiredSkills: string[]; // For Students
}

// Table: Matches
export interface Match {
  id: string;
  mentorId: string;
  studentId: string;
  status: MatchStatus;
  createdAt: string;
  compatibilityScore?: number; // From AI Matching Algorithm
  compatibilityReason?: string; // From AI Matching Algorithm
}

// Table: Messages
export interface Message {
  id: string;
  matchId: string;
  senderId: string;
  text: string;
  timestamp: string;
}

// Table: Sessions (Video Logs)
export interface Session {
  id: string;
  matchId: string;
  startTime: string;
  endTime?: string;
  durationSeconds?: number;
}