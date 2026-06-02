
export interface Trait {
  name: string;
  value: number; // 0-100
  description: string;
}

export interface UserProfile {
  id: string;
  name: string;
  age: number;
  ageRange?: { min: number; max: number };
  bio: string;
  revealBits?: {
    fact1?: string; // Revealed at Level 1
    fact2?: string; // Revealed at Level 2
    fact3?: string; // Revealed at Level 3
  };
  location: string;
  coordinates?: { lat: number; lng: number };
  maxDistance?: number;
  images: string[];
  traits: Trait[];
  interests: string[];
  socialBattery: number; // 0-100
  matchPercentage: number;
  revealLevel: number; // 0: Blurred, 1: Silhouette/Text, 2: Clear
  gender?: 'man' | 'woman' | 'diverse';
  lookingFor?: ('man' | 'woman' | 'diverse')[];
  queerMode?: boolean;
  currentXp?: number;  // Derived from chat session
  onboardingAnswers?: Record<string, any>;
  isLowEnergyMode?: boolean;
  lastSeen?: number; // Timestamp of last activity
  matchId?: string; // Server match UUID (only set for matched partners)
  // Server-provided compatibility radar (5 categories), loaded lazily when the
  // detail view opens. Replaces the old client-side getMatchRadarData call —
  // partner answers are encrypted at rest, so scoring happens on the server.
  compatRadar?: { subject: string; value: number; fullMark: number }[];
}

export interface UserRelationship {
  sourceId: string;
  targetId: string;
  level: number;
}

export type MessageType = 'text' | 'image' | 'audio' | 'deep_question' | 'challenge' | 'system';

export type ChallengeStatus = 'pending' | 'completed' | 'verified';

export interface ChallengeOption {
  text: string;
  type: 'image' | 'video' | 'audio' | 'text';
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
  type: MessageType;
  metadata?: {
    duration?: string;
    bonus?: boolean;
    challengeStatus?: ChallengeStatus;
    reward?: number;
    isAutoReply?: boolean;
    originalReceiver?: string;
    style?: string;
    answered?: boolean;
    answerText?: string;
    image?: string; // Base64 image for challenges
    [key: string]: any;
  }; 
}

export interface ChatSession {
  id: string;
  partnerId: string;
  messages: Message[];
  lastActive: number;
  unreadCount: number;
  xp: number;    // VIBE-XP (Shared)
  level: number; // Current Level (0-3)
}

export type ViewState = 'auth' | 'onboarding' | 'home' | 'matches' | 'chat' | 'profile' | 'detail';

export enum AppColors {
  Primary = '#e1adac', // Dusty Rose
  Secondary = '#d6cdbd', // Clay
  Background = '#1c1917', // Stone 900
  Card = '#292524', // Stone 800
  TextMain = '#e7e5e4', // Stone 200
  TextMuted = '#a8a29e', // Stone 400
}

export interface OnboardingOption {
  value: string;
  label: string;
}

export interface OnboardingQuestion {
  id: string;
  text: string;
  type: 'text' | 'number' | 'radio' | 'multiselect' | 'textarea' | 'location' | 'select' | 'switch' | 'range';
  options?: OnboardingOption[];
  maxSelect?: number;
  placeholder?: string;
  min?: number;
  max?: number;
}

export interface OnboardingSection {
  id: string;
  title: string;
  description?: string;
  questions: OnboardingQuestion[];
}

export interface ProfileViewProps {
  profile: UserProfile;
  onLogout: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onOpenSettings: () => void;
}