import { User, UserRole, Match, MatchStatus, Message } from './types';

// Mock Users Database
export const USERS: User[] = [
  {
    id: 'u1',
    name: 'Alex Rivera',
    role: UserRole.STUDENT,
    avatar: 'https://picsum.photos/id/1011/200/200',
    bio: 'Junior Developer looking to master React and scalable architecture.',
    expertSkills: ['HTML', 'CSS'],
    desiredSkills: ['React', 'System Design', 'TypeScript'],
  },
  {
    id: 'u2',
    name: 'Sarah Chen',
    role: UserRole.MENTOR,
    avatar: 'https://picsum.photos/id/1027/200/200',
    bio: 'Senior Staff Engineer at TechCorp. 10+ years in distributed systems.',
    expertSkills: ['System Design', 'Go', 'Kubernetes', 'Leadership'],
    desiredSkills: [],
  },
  {
    id: 'u3',
    name: 'Jordan Smith',
    role: UserRole.MENTOR,
    avatar: 'https://picsum.photos/id/1005/200/200',
    bio: 'Frontend Architect specialized in UI/UX and Performance.',
    expertSkills: ['React', 'TypeScript', 'Tailwind', 'Accessibility'],
    desiredSkills: [],
  },
  {
    id: 'u4',
    name: 'Emily Davis',
    role: UserRole.STUDENT,
    avatar: 'https://picsum.photos/id/1012/200/200',
    bio: 'Bootcamp grad wanting to break into backend development.',
    expertSkills: ['JavaScript'],
    desiredSkills: ['Node.js', 'PostgreSQL', 'API Design'],
  },
  {
    id: 'u5',
    name: 'Michael Chang',
    role: UserRole.MENTOR,
    avatar: 'https://picsum.photos/id/1006/200/200',
    bio: 'Full Stack pioneer. Loves mentorship and clean code.',
    expertSkills: ['Node.js', 'React', 'PostgreSQL', 'Startup Growth'],
    desiredSkills: [],
  }
];

// Mutable Matches Store
export let MATCHES_STORE: Match[] = [
  {
    id: 'm1',
    studentId: 'u1',
    mentorId: 'u3',
    status: MatchStatus.ACTIVE,
    createdAt: '2023-10-25T10:00:00Z',
    compatibilityScore: 95,
    compatibilityReason: 'Strong match on React and TypeScript goals.',
  },
  {
    id: 'm2',
    studentId: 'u1',
    mentorId: 'u2',
    status: MatchStatus.ACTIVE,
    createdAt: '2023-10-26T14:00:00Z',
    compatibilityScore: 88,
    compatibilityReason: 'Good alignment on System Design interests.',
  }
];

export const createMatch = (currentUserId: string, otherUserId: string): Match => {
  // Determine who is mentor/student
  const u1 = USERS.find(u => u.id === currentUserId);
  const u2 = USERS.find(u => u.id === otherUserId);
  
  let mentorId = currentUserId;
  let studentId = otherUserId;

  if (u1?.role === UserRole.STUDENT) {
    studentId = u1.id;
    mentorId = u2?.id || otherUserId;
  } else {
    mentorId = u1?.id || currentUserId;
    studentId = u2?.id || otherUserId;
  }

  const newMatch: Match = {
    id: `m${Date.now()}`,
    studentId,
    mentorId,
    status: MatchStatus.ACTIVE, // Auto-accept for prototype
    createdAt: new Date().toISOString(),
    compatibilityScore: 85, // Default for manual match
    compatibilityReason: 'Manual connection request.'
  };

  MATCHES_STORE = [newMatch, ...MATCHES_STORE];
  return newMatch;
};

// Persistence Logic
const STORAGE_KEY = 'mentorship_messages_v1';

const DEFAULT_MESSAGES: Message[] = [
  {
    id: 'msg1',
    matchId: 'm1',
    senderId: 'u3',
    text: 'Hey Alex! Excited to help you with React patterns.',
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), // 2 days ago
  },
  {
    id: 'msg2',
    matchId: 'm1',
    senderId: 'u1',
    text: 'Hi Jordan! Thanks, I really struggle with useEffect loops.',
    timestamp: new Date(Date.now() - 86400000 * 2 + 60000).toISOString(),
  },
  {
    id: 'msg3',
    matchId: 'm2',
    senderId: 'u2',
    text: 'Welcome Alex. Lets start with the basics of distributed systems next week.',
    timestamp: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
  }
];

const loadMessages = (): Message[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : DEFAULT_MESSAGES;
  } catch (e) {
    console.warn("Failed to load messages from storage", e);
    return DEFAULT_MESSAGES;
  }
};

// Mutable Message Store with Persistence
export let MESSAGES_STORE: Message[] = loadMessages();

export const addMessage = (msg: Message) => {
  MESSAGES_STORE = [...MESSAGES_STORE, msg];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(MESSAGES_STORE));
  } catch (e) {
    console.error("Failed to save messages", e);
  }
  return MESSAGES_STORE;
};

export const getMessagesForMatch = (matchId: string) => {
  return MESSAGES_STORE.filter(m => m.matchId === matchId);
};