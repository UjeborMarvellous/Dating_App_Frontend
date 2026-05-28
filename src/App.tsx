import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, ViewState, ChatSession, Message, Trait, MessageType, ChallengeStatus } from './types';
import { DEFAULT_ONBOARDING_ANSWERS } from './constants';
import { ProfileCard } from './components/ProfileCard';
import { DiscoveryView } from './components/DiscoveryView';
import { ChatInterface } from './components/ChatInterface';
import { CompatibilityChart } from './components/CompatibilityChart';
import { Onboarding } from './components/Onboarding';
import { AuthScreen } from './components/AuthScreen';
import { ProfileView } from './components/ProfileView';
import { SettingsMenu } from './components/SettingsMenu';
import { generateIceBreaker, analyzeCompatibility, generateChatResponse, batchCalculateCompatibility, generateProfileTags, calculateTraitSimilarity, mapAnswersToTraits, calculateTraitSimilarityOnly, calculateAnswerSimilarityOnly, getMatchRadarData } from './services/matchService';
import { Home, MessageCircle, User as LucideUser, Star, ArrowLeft, Battery, Loader, CheckCircle, Coffee, BatteryCharging, Settings, MapPin, Mic, Gamepad2, BrainCircuit, Map as MapIcon, Lock } from 'lucide-react';
import { auth } from './services/firebaseConfig';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { localUserService } from './services/localUserService';
import { generateAvatarGradient } from './utils/imageUtils';

import { socketService } from './services/socketService';

const XP_REWARDS = {
  text: 10,
  image: 25,
  audio: 20,
  deep_question: 0, 
  challenge: 0,
  system: 0
};

const INITIAL_USER_PROFILE: UserProfile = {
  id: '',
  name: '',
  age: 0,
  bio: '',
  location: "Unbekannt", 
  images: [],
  traits: [],
  interests: [],
  socialBattery: 50,
  matchPercentage: 100,
  revealLevel: 0,
  onboardingAnswers: DEFAULT_ONBOARDING_ANSWERS
};

export default function App() {
  const [view, setView] = useState<ViewState>('auth');
  const [showSettings, setShowSettings] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [appLoading, setAppLoading] = useState(true);
  const [filterMatches, setFilterMatches] = useState(true);
  const [profileReturnView, setProfileReturnView] = useState<ViewState>('home');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userProfile = await localUserService.getUser(user.uid);
          if (userProfile) {
            setCurrentUser(userProfile);
            setView('home');
            socketService.connect(user.uid);
          } else {
            setCurrentUser(prev => ({ ...prev, id: user.uid }));
            setView('onboarding');
            socketService.connect(user.uid);
          }
        } catch (error) {
          setCurrentUser(prev => ({ ...prev, id: user.uid }));
          setView('onboarding');
          socketService.connect(user.uid);
        }
      } else {
        setView('auth');
        setCurrentUser(INITIAL_USER_PROFILE);
        socketService.disconnect();
      }
      setAppLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Socket Listeners
  useEffect(() => {
    if (!auth.currentUser) return;

    const handleNewMessage = (data: { chatKey: string, message: Message, xpGain?: number, unreadCount?: number, level?: number }) => {
        setChats(prev => {
            const otherChats = prev.filter(c => c.id !== data.chatKey);
            const chat = prev.find(c => c.id === data.chatKey);
            
            const isMe = data.message.senderId === auth.currentUser?.uid;
            const isActiveChat = data.chatKey.includes(selectedUserId || '') && view === 'chat';

            // DEDUPLICATION: Check if message already exists (optimistic local update)
            if (chat && chat.messages.some(m => m.id === data.message.id)) {
                return prev;
            }

            const updatedChat: ChatSession = chat ? {
                ...chat,
                messages: [...chat.messages, data.message],
                unreadCount: isActiveChat || isMe ? 0 : (data.unreadCount ?? (chat.unreadCount + 1)),
                lastActive: data.message.timestamp,
                level: data.level ?? chat.level
            } : {
                id: data.chatKey,
                partnerId: data.chatKey.split('_').find(id => id !== auth.currentUser?.uid) || '',
                messages: [data.message],
                unreadCount: isMe ? 0 : (data.unreadCount ?? 1),
                lastActive: data.message.timestamp,
                xp: 0,
                level: 0
            };

            return [updatedChat, ...otherChats];
        });
    };

    const handleMessageUpdated = (data: { chatKey: string, messageId: string, updates: any }) => {
        setChats(prev => prev.map(c => {
            if (c.id !== data.chatKey) return c;
            return {
                ...c,
                messages: c.messages.map(m => m.id == data.messageId ? { ...m, metadata: { ...(m.metadata || {}), ...data.updates } } : m)
            };
        }));
    };

    const handleUserStatus = (data: { userId: string, status: string, lastSeen?: number }) => {
        setUsers(prev => prev.map(u => {
            if (u.id !== data.userId) return u;
            return { ...u, lastSeen: data.lastSeen || Date.now() };
        }));
    };

    const handleUnreadUpdate = (data: { chatKey: string, unreadCount: number }) => {
        setChats(prev => prev.map(c => {
            if (c.id !== data.chatKey) return c;
            const isActiveChat = c.partnerId === selectedUserId && view === 'chat';
            return { ...c, unreadCount: isActiveChat ? 0 : data.unreadCount };
        }));
    };

    socketService.on('new_message', handleNewMessage);
    socketService.on('message_updated', handleMessageUpdated);
    socketService.on('user_status', handleUserStatus);
    socketService.on('unread_update', handleUnreadUpdate);

    return () => {
        socketService.off('new_message', handleNewMessage);
        socketService.off('message_updated', handleMessageUpdated);
        socketService.off('user_status', handleUserStatus);
        socketService.off('unread_update', handleUnreadUpdate);
    };
  }, [auth.currentUser, selectedUserId, view]);

  // Periodically update lastSeen for online status (Backup to socket connection)
  useEffect(() => {
    if (!auth.currentUser || !currentUser.id) return;

    const updateStatus = () => {
        localUserService.heartbeat(auth.currentUser!.uid).catch(() => {});
    };

    updateStatus(); 
    const interval = setInterval(updateStatus, 30000); 
    return () => clearInterval(interval);
  }, [currentUser.id]);

  // Initial Data Fetch & Polling for partner profile only
  useEffect(() => {
    if (auth.currentUser && (view === 'home' || view === 'matches' || view === 'chat' || view === 'detail')) {
        fetchData();
    }
  }, [view, auth.currentUser]);

  // Polling for chat partner profile only (presence/bio/etc)
  useEffect(() => {
    if (!auth.currentUser || view !== 'chat' || !selectedUserId) return;

    const pollPartner = async () => {
        try {
            const partnerProfile = await localUserService.getUser(selectedUserId!);
            if (partnerProfile) {
                setUsers(prev => prev.map(u => u.id === partnerProfile.id ? { ...u, ...partnerProfile } : u));
            }
        } catch (e) {}
    };

    const interval = setInterval(pollPartner, 30000); // Only for profile changes, status is now Socket-based
    return () => clearInterval(interval);
  }, [view, selectedUserId]);

  const fetchData = async () => {
    if (!auth.currentUser) return;
    try {
      const [allUsers, myChats] = await Promise.all([
          localUserService.getAllUsers(),
          localUserService.getChats(auth.currentUser.uid)
      ]);
      
      if (myChats && Array.isArray(myChats)) {
          setChats(prev => {
              return myChats.map(serverChat => {
                  const localChat = prev.find(c => c.id === serverChat.id);
                  if (!localChat) return serverChat;
                  
                  // Optimization: If we are in the chat view, we rely on Socket.IO and the full fetch on enter.
                  // For the overview, we take the server chat but merge messages carefully.
                  const isActiveChat = serverChat.partnerId === selectedUserId && view === 'chat';
                  if (isActiveChat) return localChat;

                  // Merging logic: Always take the server version for the overview summary, 
                  // but if the server has different metadata for the last message, ensure we use it.
                  return {
                      ...serverChat,
                      // We only have the LAST message in serverChat from /chats/:userId
                      messages: serverChat.messages, 
                      unreadCount: serverChat.unreadCount
                  };
              });
          });
      }
      
      if (allUsers && Array.isArray(allUsers)) {
          const chatPartnerIds = (myChats || []).map(c => c.partnerId);

          const filteredUsers = allUsers.filter(u => {
              const isNotMe = u.id !== auth.currentUser?.uid;
              const isChatPartner = chatPartnerIds.includes(u.id);
              
              // If it's a chat partner, we ALWAYS keep them in the state so the chat can be displayed
              if (isChatPartner) return true;

              // Otherwise, apply discovery filters
              let isWithinAgeRange = false;
              if (currentUser.ageRange) {
                  isWithinAgeRange = u.age >= currentUser.ageRange.min && u.age <= currentUser.ageRange.max;
              } else {
                  const ageDiff = Math.abs(u.age - currentUser.age);
                  isWithinAgeRange = ageDiff <= 15;
              }
              
              const matchesGenderPref = () => {
                  if (!u.gender || !currentUser.gender) return true;
                  if (u.gender === 'diverse' && !currentUser.queerMode) return false;
                  if (currentUser.gender === 'diverse' && !u.queerMode) return false;
                  const iLookForThem = currentUser.queerMode || (currentUser.lookingFor && currentUser.lookingFor.includes(u.gender));
                  const theyLookForMe = u.queerMode || (u.lookingFor && u.lookingFor.includes(currentUser.gender));
                  return iLookForThem && theyLookForMe;
              };

              return isNotMe && isWithinAgeRange && matchesGenderPref();
          });
          
          const usersWithLevels = filteredUsers.map(u => {
              const chat = (myChats || []).find(c => c.partnerId === u.id);
              if (chat) {
                  return { ...u, revealLevel: chat.level, currentXp: chat.xp };
              }
              return u;
          });

          const processedUsers = await batchCalculateCompatibility(currentUser, usersWithLevels);
          setUsers(processedUsers);
      }
    } catch (error) {
      console.error("Fetch data failed, preserving state:", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setView('auth');
  };

  const handleOnboardingComplete = async (answers: Record<string, any>) => {
    if (!auth.currentUser) return;
    const traits = mapAnswersToTraits(answers);
    const newProfile: UserProfile = {
      ...currentUser,
      id: auth.currentUser.uid,
      name: answers.name || 'Anonym',
      age: parseInt(answers.age) || 0,
      ageRange: answers.age_range || { min: 18, max: 99 },
      maxDistance: answers.loc_distance !== undefined ? answers.loc_distance : 50,
      revealBits: {
          fact1: answers.fact_1,
          fact2: answers.fact_2,
          fact3: answers.fact_3
      },
      location: answers.loc_city || 'Unbekannt',
      coordinates: answers.loc_coordinates,
      gender: answers.gender,
      lookingFor: answers.looking_for,
      queerMode: answers.queer_mode === 'true' || answers.queer_mode === true,
      onboardingAnswers: { ...DEFAULT_ONBOARDING_ANSWERS, ...answers },
      bio: answers.bio || '',
      traits,
      revealLevel: 0
    };
    try {
        await localUserService.createUser(auth.currentUser.uid, newProfile);
        setCurrentUser(newProfile);
        setView('home');
    } catch (e) {
        setCurrentUser(newProfile);
        setView('home');
    }
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!auth.currentUser) return;
    setCurrentUser(prev => {
        const newProfile = { ...prev, ...updates };
        if (updates.onboardingAnswers) {
            newProfile.traits = mapAnswersToTraits(newProfile.onboardingAnswers);
            if (newProfile.onboardingAnswers.age_range) newProfile.ageRange = newProfile.onboardingAnswers.age_range;
            if (newProfile.onboardingAnswers.loc_distance !== undefined) newProfile.maxDistance = newProfile.onboardingAnswers.loc_distance;
        }
        localUserService.updateUser(auth.currentUser.uid, newProfile).catch(() => {});
        return newProfile;
    });
  };

  const handleOpenChat = async (partnerId: string) => {
    setSelectedUserId(partnerId);
    setView('chat');
    // Sofort lokaler Update des Ungelesen-Status für eine reaktive UI
    setChats(prev => prev.map(c => c.partnerId === partnerId ? { ...c, unreadCount: 0 } : c));
    
    // Server informieren & Volle History laden
    if (auth.currentUser) {
        try {
            localUserService.markAsRead(auth.currentUser.uid, partnerId).catch(() => {});
            
            // OPTIMIZATION: Start fetching immediately
            const fetchFullChat = async () => {
                const fullChat = await localUserService.getChatMessages(auth.currentUser.uid, partnerId);
                if (fullChat) {
                    setChats(prev => {
                        const exists = prev.some(c => c.partnerId === partnerId);
                        if (exists) {
                            return prev.map(c => {
                                if (c.partnerId !== partnerId) return c;
                                
                                // Safer deduplication without new Map() to avoid "Illegal constructor"
                                const localMessages = c.messages || [];
                                const serverMessages = fullChat.messages || [];
                                
                                const msgMap: Record<string, Message> = {};
                                
                                // 1. Put local messages first
                                localMessages.forEach(m => { if (m && m.id) msgMap[m.id] = m; });
                                
                                // 2. Overwrite with server messages (they are more authoritative for metadata)
                                serverMessages.forEach(m => { if (m && m.id) msgMap[m.id] = m; });
                                
                                // 3. Back to sorted array
                                const mergedMessages = Object.keys(msgMap)
                                    .map(id => msgMap[id])
                                    .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
                                
                                return {
                                    ...fullChat,
                                    messages: mergedMessages
                                };
                            });
                        } else {
                            return [...prev, fullChat];
                        }
                    });
                }
            };
            
            fetchFullChat();
        } catch (e) {
            console.warn("No existing chat history found or server error:", e);
        }
    }
  };

  const handleSendMessage = async (text: string, type: MessageType = 'text', metadata?: any) => {
    if (!selectedUserId || !auth.currentUser) return;
    const newMessage: Message = { 
      id: Date.now().toString(), 
      senderId: currentUser.id, 
      text, 
      timestamp: Date.now(), 
      type,
      metadata: metadata || {}
    };
    
    // Lokalen State sofort aktualisieren & an den Anfang schieben (chronologisch)
    setChats(prev => {
      const otherChats = prev.filter(c => c.partnerId !== selectedUserId);
      const existingChat = prev.find(c => c.partnerId === selectedUserId);
      
      if (existingChat) {
        const updatedChat = { 
            ...existingChat, 
            messages: [...existingChat.messages, newMessage], 
            lastActive: newMessage.timestamp 
        };
        return [updatedChat, ...otherChats];
      } else {
        const chatKey = [auth.currentUser.uid, selectedUserId].sort().join('_');
        const newChat: ChatSession = { 
            id: chatKey, 
            partnerId: selectedUserId, 
            messages: [newMessage], 
            lastActive: newMessage.timestamp, 
            unreadCount: 0, 
            xp: 0, 
            level: 0 
        };
        return [newChat, ...otherChats];
      }
    });

    try {
        // An Server senden
        const result = await localUserService.sendMessage(currentUser.id, selectedUserId, newMessage);
        
        // XP/Level vom Server-Resultat übernehmen
        if (result && result.xp !== undefined) {
            setChats(prev => prev.map(c => c.partnerId === selectedUserId ? { 
                ...c, 
                xp: result.xp, 
                level: result.level 
            } : c));
        }
        return result?.xpGain; // Rückgabe für Animation
    } catch (e) {
        console.error("Error sending message:", e);
    }
  };

  const handleUpdateMessage = async (messageId: string, updates: Partial<Message['metadata']>) => {
      if (!selectedUserId || !auth.currentUser) return;
      
      // OPTIMISTIC UPDATE
      setChats(prev => prev.map(chat => {
          if (chat.partnerId !== selectedUserId) return chat;
          return { 
              ...chat, 
              messages: chat.messages.map(msg => msg.id === messageId ? { ...msg, metadata: { ...msg.metadata, ...updates } } : msg) 
          };
      }));

      try {
          const result = await localUserService.updateMessageMetadata(currentUser.id, selectedUserId, messageId, updates);
          // Update XP/Level from server response
          setChats(prev => prev.map(chat => {
              if (chat.partnerId !== selectedUserId) return chat;
              return { 
                  ...chat, 
                  xp: result.xp ?? chat.xp, 
                  level: result.level ?? chat.level
              };
          }));
      } catch (e) {
          console.error("Failed to update message metadata:", e);
          // Rollback on failure? (Optional, but usually better for UX if we don't, unless critical)
      }
  };

  const getNameBlurClass = (level: number, isSmall: boolean = false) => {
      if (level === 0) return isSmall ? 'blur-[8px] opacity-20 select-none' : 'blur-[12px] opacity-20 select-none';
      if (level === 1) return isSmall ? 'blur-[5px] opacity-40 select-none' : 'blur-[8px] opacity-40 select-none';
      if (level === 2) return isSmall ? 'blur-[3px] opacity-60 select-none' : 'blur-[5px] opacity-60 select-none';
      if (level === 3) return isSmall ? 'blur-[1px] opacity-90' : 'blur-[2px] opacity-90';
      return ''; // Level 5 (Index 4): Crystal Clear
  };

  const getScrambledName = (name: string, userId: string, level: number) => {
      if (level >= 3) return name || 'Anonym'; // Sichtbar ab Level 4 (Index 3)
      if (!name) return '••••••••';

      // Use userId as a seed for consistent shuffling
      const id = userId || 'unknown';
      const seed = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      let chars = name.split('');
      
      // Add mystery chars for very short names to maintain privacy
      if (chars.length < 5) {
          const mysteryIcons = ['✧', '✦', '✶', '﹡'];
          chars.push(mysteryIcons[seed % mysteryIcons.length]);
      }

      // Simple seeded shuffle
      for (let i = chars.length - 1; i > 0; i--) {
          const j = (seed + i) % (i + 1);
          [chars[i], chars[j]] = [chars[j], chars[i]];
      }

      return chars.join('');
  };

  const renderDetail = () => {
    const user = users.find(u => u.id === selectedUserId);
    if (!user) return null;
    const hasImage = user.images && user.images.length > 0;

    const getBlurClass = (level: number) => {
        switch(level) {
            case 0: return 'blur-[80px] opacity-50';
            case 1: return 'blur-[50px] opacity-60';
            case 2: return 'blur-[25px] opacity-70';
            case 3: return 'blur-[8px] opacity-90';
            default: return 'blur-0 opacity-100';
        }
    };

    return (
      <div className="pb-32 bg-stone-950 min-h-full animate-fade-in relative">
        <div className="relative h-64 w-full overflow-hidden">
            <button onClick={() => setView(profileReturnView)} className="absolute top-6 left-6 z-20 p-3 bg-black/20 backdrop-blur-xl border border-white/5 rounded-2xl text-white hover:bg-black/40 transition-all active:scale-90 shadow-2xl">
                <ArrowLeft size={24} strokeWidth={2.5}/>
            </button>
            
            {hasImage ? (
                <img src={user.images[0]} className={`w-full h-full object-cover transition-all duration-1000 ${getBlurClass(user.revealLevel)} scale-110`} />
            ) : (
                <div className="w-full h-full opacity-30" style={{ background: generateAvatarGradient(user.name || 'User') }} />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />
            <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/10 blur-[80px] rounded-full pointer-events-none" />
            
            <div className="absolute bottom-0 left-0 w-full p-8 pt-20 bg-gradient-to-t from-stone-950 to-transparent">
                <h1 className={`text-4xl font-black text-white uppercase tracking-tighter mb-1 transition-all duration-700 ${getNameBlurClass(user.revealLevel)}`}>
                    {getScrambledName(user.name, user.id, user.revealLevel)}{user.revealLevel >= 2 ? `, ${user.age}` : ''}
                </h1>
                <div className="flex items-center gap-4 mb-3">
                    <div className="flex items-center gap-2 text-rose-400 font-black uppercase tracking-widest text-[10px]">
                        <Star size={12} fill="currentColor" className="animate-pulse" /> 
                        {user.matchPercentage}% Seelenverwandtschaft
                    </div>
                    <div className="flex items-center gap-1.5 text-stone-400 font-black uppercase tracking-widest text-[10px]">
                        <MapPin size={12} className="text-rose-500/60" />
                        {(user.location || '').split(',').map(s => s.trim())[2] || (user.location || '').split(',')[0]}
                    </div>
                </div>
            </div>
        </div>

        <div className="px-6 space-y-8 -mt-6 relative z-10">
            {/* Über mich - Progressive Reveal */}
            <div className="bg-gradient-to-br from-stone-900 via-stone-900 to-stone-950 border border-stone-800/80 rounded-[2rem] p-6 shadow-2xl relative overflow-hidden group transition-all duration-500 flex flex-col items-center">
                <div className="absolute top-0 right-0 p-12 bg-rose-500/5 blur-[80px] rounded-full -mr-16 -mt-16 pointer-events-none transition-all group-hover:bg-rose-500/10" />
                
                <div className="flex items-center gap-2 w-full mb-3 relative z-10">
                    <div className="w-1 h-4 bg-rose-500 rounded-full shadow-[0_0_10px_rgba(244,63,94,0.4)]" />
                    <h3 className="text-stone-400 text-[9px] font-black uppercase tracking-[0.2em]">Über mich</h3>
                </div>

                <div className="relative py-1 px-4 flex flex-col items-center text-center">
                    <span className="text-rose-500/10 text-3xl font-serif absolute -left-1 -top-2 pointer-events-none select-none">“</span>
                    <p className="text-stone-200 text-base md:text-lg leading-relaxed italic font-medium relative z-10 px-2 whitespace-pre-wrap">
                        {(() => {
                            const bio = user.bio || "Ein geheimnisvoller Charakter wartet darauf, entdeckt zu werden.";
                            if (user.revealLevel === 0) return `${bio.substring(0, 30)}...`;
                            if (user.revealLevel < 4) return `${bio.substring(0, Math.max(30, Math.floor(bio.length * (user.revealLevel / 4))))}...`;
                            return bio;
                        })()}
                    </p>
                    <span className="text-rose-500/10 text-3xl font-serif leading-none mt-1 pointer-events-none select-none self-end">”</span>
                </div>
                {user.revealLevel < 4 && (
                    <div className="mt-4 px-3 py-1 bg-stone-950/50 border border-white/5 rounded-full">
                        <p className="text-[8px] font-black text-rose-500/60 uppercase tracking-[0.2em] animate-pulse">
                            Level {user.revealLevel + 1} füllt die Lücken
                        </p>
                    </div>
                )}
            </div>

            {/* Fun Facts - Reveal System */}
            <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                    <h3 className="text-[10px] font-black text-stone-500 uppercase tracking-[0.3em]">Reveal Facts</h3>
                    <div className="flex gap-1">
                        {[1, 2, 3].map(i => (
                            <div key={i} className={`w-1.5 h-1.5 rounded-full ${user.revealLevel >= i ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-stone-800'}`} />
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                    {/* Fact 1 - Comfort Food (Unlocked at Level 1) */}
                    <div className={`p-5 rounded-[1.5rem] border transition-all duration-700 ${user.revealLevel >= 1 ? 'bg-stone-900 border-emerald-500/20 shadow-xl' : 'bg-stone-950 border-white/5 opacity-40 grayscale blur-[1px]'}`}>
                        <div className="flex items-center gap-4">
                            <div className={`p-2.5 rounded-xl ${user.revealLevel >= 1 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-stone-800 text-stone-600'}`}>
                                {user.revealLevel >= 1 ? <Coffee size={18} /> : <Lock size={18} />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[8px] font-black text-stone-500 uppercase tracking-widest mb-0.5">Comfort-Food</p>
                                <p className="text-sm font-bold text-stone-200 truncate">
                                    {user.revealLevel >= 1 ? (user.revealBits?.fact1 || 'Nicht angegeben') : 'Freigeschaltet ab Level 2'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Fact 2 - Sonntag (Unlocked at Level 2) */}
                    <div className={`p-5 rounded-[1.5rem] border transition-all duration-700 ${user.revealLevel >= 2 ? 'bg-stone-900 border-rose-500/20 shadow-xl' : 'bg-stone-950 border-white/5 opacity-40 grayscale blur-[1px]'}`}>
                        <div className="flex items-center gap-4">
                            <div className={`p-2.5 rounded-xl ${user.revealLevel >= 2 ? 'bg-rose-500/10 text-rose-400' : 'bg-stone-800 text-stone-600'}`}>
                                {user.revealLevel >= 2 ? <Gamepad2 size={18} /> : <Lock size={18} />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[8px] font-black text-stone-500 uppercase tracking-widest mb-0.5">Mein Sonntag</p>
                                <p className="text-sm font-bold text-stone-200 truncate">
                                    {user.revealLevel >= 2 ? (user.revealBits?.fact2 || 'Nicht angegeben') : 'Freigeschaltet ab Level 3'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Fact 3 - Traumziel (Unlocked at Level 3) */}
                    <div className={`p-5 rounded-[1.5rem] border transition-all duration-700 ${user.revealLevel >= 3 ? 'bg-stone-900 border-amber-500/20 shadow-xl' : 'bg-stone-950 border-white/5 opacity-40 grayscale blur-[1px]'}`}>
                        <div className="flex items-center gap-4">
                            <div className={`p-2.5 rounded-xl ${user.revealLevel >= 3 ? 'bg-amber-500/10 text-amber-400' : 'bg-stone-800 text-stone-600'}`}>
                                {user.revealLevel >= 3 ? <MapPin size={18} /> : <Lock size={18} />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[8px] font-black text-stone-500 uppercase tracking-widest mb-0.5">Traumreise</p>
                                <p className="text-sm font-bold text-stone-200 truncate">
                                    {user.revealLevel >= 3 ? (user.revealBits?.fact3 || 'Nicht angegeben') : 'Freigeschaltet ab Level 4'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-stone-900/40 rounded-[2.5rem] p-6 border border-stone-800 shadow-xl overflow-hidden relative">
                <div className="absolute top-[-10%] left-[-10%] w-32 h-32 bg-emerald-500/5 blur-[40px] rounded-full" />
                <CompatibilityChart data={getMatchRadarData(currentUser, user)} />
            </div>

            <div className="pt-2 pb-10">
                <button onClick={() => handleOpenChat(selectedUserId!)} className="w-full py-5 rounded-[2rem] bg-gradient-to-r from-rose-500 to-rose-600 text-white font-black uppercase tracking-[0.3em] text-xs transition-all shadow-xl shadow-rose-500/20 hover:from-rose-400 hover:to-rose-500 active:scale-95 flex items-center justify-center gap-3">
                    {user.currentXp ? 'Weiterschreiben' : 'Deep Conversation starten'}
                    <MessageCircle size={18} strokeWidth={3} />
                </button>
            </div>
        </div>
      </div>
    );
  };

  const renderMatches = () => (
    <div className="p-6 pb-32 bg-stone-950 min-h-full">
        <h1 className="text-3xl font-black text-white uppercase tracking-tighter mb-8">Deine Verbindungen</h1>
        <div className="space-y-4">
            {chats.length === 0 ? (
                <div className="py-20 text-center space-y-4 opacity-40">
                    <MessageCircle size={48} className="mx-auto text-stone-700" />
                    <p className="text-stone-500 font-bold uppercase tracking-widest text-xs">Noch keine Gespräche</p>
                </div>
            ) : [...chats].sort((a, b) => b.lastActive - a.lastActive).map(chat => {
                const partner = users.find(u => u.id === chat.partnerId);
                if(!partner) return null;
                
                const getBlurClass = (level: number) => {
                    switch(level) {
                        case 0: return 'blur-[25px] opacity-50';
                        case 1: return 'blur-[18px] opacity-65';
                        case 2: return 'blur-[10px] opacity-80';
                        case 3: return 'blur-[4px] opacity-90';
                        default: return 'blur-0 opacity-100';
                    }
                };

                return (
                    <div key={chat.id} onClick={() => handleOpenChat(partner.id)} className="flex items-center gap-5 p-5 bg-stone-900/40 border border-white/5 rounded-[2.5rem] cursor-pointer hover:bg-stone-900/60 transition-all shadow-xl group relative">
                        <div 
                            onClick={(e) => { e.stopPropagation(); setSelectedUserId(partner.id); setProfileReturnView('matches'); setView('detail'); }}
                            className="w-16 h-16 rounded-[1.5rem] overflow-hidden border-2 border-white/10 shadow-lg group-hover:scale-105 transition-transform relative z-10"
                        >
                            {(partner.images || []).length > 0 ? (
                                <img src={partner.images[0]} className={`w-full h-full object-cover transition-all duration-500 ${getBlurClass(partner.revealLevel)}`} />
                            ) : (
                                <div className="w-full h-full opacity-30" style={{ background: generateAvatarGradient(partner.name || 'User') }} />
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center mb-1.5">
                                <div className="flex items-center gap-2">
                                    <h3 className={`text-white font-black text-base tracking-tight transition-all duration-700 ${getNameBlurClass(partner.revealLevel, true)}`}>
                                        {getScrambledName(partner.name, partner.id, partner.revealLevel)}
                                    </h3>
                                    {partner.isLowEnergyMode ? (
                                        <Coffee size={14} className="text-rose-400 animate-pulse" />
                                    ) : (
                                        partner.lastSeen && (Date.now() - partner.lastSeen < 35000) && (
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.4)] animate-pulse" />
                                        )
                                    )}
                                </div>
                                <span className="text-[10px] text-stone-600 font-black uppercase tracking-tighter">{new Date(chat.lastActive).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                            <div className="flex items-center gap-1.5 transition-all duration-300">
                                {(() => {
                                    const lastMsg = chat.messages[chat.messages.length - 1];
                                    if (!lastMsg) return <p className="text-xs font-bold text-stone-600 uppercase tracking-widest">Schreib etwas...</p>;
                                    
                                    if (lastMsg.type === 'audio') return (
                                        <div className="flex items-center gap-1.5 text-rose-400">
                                            <Mic size={12} strokeWidth={3} />
                                            <span className="text-xs font-black italic tracking-wide">"Sprachnachricht"</span>
                                        </div>
                                    );
                                    if (lastMsg.type === 'challenge') return (
                                        <div className="flex items-center gap-1.5 text-purple-400">
                                            <Gamepad2 size={12} strokeWidth={3} />
                                            <span className="text-xs font-black italic tracking-wide">"Challenge"</span>
                                        </div>
                                    );
                                    if (lastMsg.type === 'deep_question') return (
                                        <div className="flex items-center gap-1.5 text-amber-400">
                                            <BrainCircuit size={12} strokeWidth={3} />
                                            <span className="text-xs font-black italic tracking-wide">"Deep Question"</span>
                                        </div>
                                    );
                                    
                                    const content = lastMsg.text;
                                    const maxLength = 35;
                                    const displayText = content.length > maxLength ? `"${content.substring(0, maxLength)}.."` : `"${content}"`;
                                    
                                    return (
                                        <p className={`text-xs font-medium italic leading-relaxed ${chat.unreadCount > 0 ? 'text-rose-400' : 'text-stone-500'}`}>
                                            {displayText}
                                        </p>
                                    );
                                })()}
                            </div>
                        </div>
                        <div className="flex flex-col items-center gap-2">
                            {chat.unreadCount > 0 && (
                                <div className="bg-rose-500 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-lg shadow-rose-500/40 animate-pulse">
                                    {chat.unreadCount}
                                </div>
                            )}
                            <div className="w-8 h-8 rounded-xl bg-stone-800 flex items-center justify-center text-stone-600 group-hover:bg-rose-500/20 group-hover:text-rose-400 transition-all">›</div>
                        </div>
                    </div>
                );
            })}
        </div>
    </div>
  );

  if (appLoading) {
    return (
        <div className="h-full w-full bg-stone-950 flex flex-col items-center justify-center">
            <div className="relative">
                <div className="absolute inset-0 bg-rose-500/20 blur-2xl rounded-full animate-pulse" />
                <Loader size={40} className="text-rose-500 animate-spin relative z-10" strokeWidth={3} />
            </div>
            <p className="mt-6 text-[10px] text-stone-600 font-black uppercase tracking-[0.5em] animate-pulse">Reveal is loading</p>
        </div>
    );
  }

  return (
    <div className="h-screen w-full bg-stone-950 relative overflow-hidden flex flex-col">
      <div className={`flex-1 relative ${['home', 'matches', 'profile', 'detail'].includes(view) ? 'overflow-y-auto custom-scrollbar' : 'overflow-hidden'}`}>
        {view === 'auth' && <AuthScreen onLogin={() => setAppLoading(true)} />}
        {view === 'onboarding' && <Onboarding onComplete={handleOnboardingComplete} />}
        {view === 'home' && <DiscoveryView users={users} points={0} onViewDetails={(id) => { setSelectedUserId(id); setProfileReturnView('home'); setView('detail'); }} onStartChat={handleOpenChat} filterMatches={filterMatches} onToggleFilter={() => setFilterMatches(!filterMatches)} />}
        {view === 'detail' && renderDetail()}
        {view === 'matches' && renderMatches()}
        {view === 'profile' && <ProfileView profile={currentUser} onLogout={handleLogout} onUpdateProfile={handleUpdateProfile} onOpenSettings={() => setShowSettings(true)} />}
        {view === 'chat' && selectedUserId && (
          <ChatInterface 
            session={chats.find(c => c.partnerId === selectedUserId) || { id: 'temp', partnerId: selectedUserId, messages: [], lastActive: Date.now(), unreadCount: 0, xp: 0, level: 0 }} 
            partner={users.find(u => u.id === selectedUserId) || currentUser} 
            currentUser={currentUser} 
            onSendMessage={handleSendMessage}
            onUpdateMessage={handleUpdateMessage}
            chatXp={chats.find(c => c.partnerId === selectedUserId)?.xp || 0}
            chatLevel={chats.find(c => c.partnerId === selectedUserId)?.level || 0}
            onViewProfile={(id) => { setSelectedUserId(id); setProfileReturnView('chat'); setView('detail'); }}
            onBack={() => { setView('matches'); setSelectedUserId(null); }}
          />        )}
      </div>

      {view !== 'auth' && view !== 'onboarding' && view !== 'chat' && view !== 'detail' && (
        <div className="absolute bottom-0 w-full px-6 pb-8 pt-2 bg-gradient-to-t from-stone-950 via-stone-950/80 to-transparent pointer-events-none z-20">
          <div className="bg-stone-900/90 backdrop-blur-xl rounded-[2rem] p-2 flex justify-between items-center shadow-2xl border border-white/5 pointer-events-auto">
            <button onClick={() => setView('home')} className={`flex-1 flex flex-col items-center py-4 rounded-[1.5rem] transition-all ${view === 'home' ? 'text-rose-400 bg-rose-500/10' : 'text-stone-600 hover:text-stone-300'}`}><Home size={24} strokeWidth={2.5}/></button>
            <button onClick={() => setView('matches')} className={`flex-1 flex flex-col items-center py-4 rounded-[1.5rem] transition-all relative ${view === 'matches' ? 'text-rose-400 bg-rose-500/10' : 'text-stone-600 hover:text-stone-300'}`}>
                <MessageCircle size={24} strokeWidth={2.5}/>
                {chats.some(c => c.unreadCount > 0) && (
                    <span className="absolute top-3 right-1/4 w-4 h-4 bg-rose-500 rounded-full border-2 border-stone-900 text-[8px] font-black flex items-center justify-center text-white shadow-lg shadow-rose-500/40">
                        {chats.filter(c => c.unreadCount > 0).length}
                    </span>
                )}
            </button>
            <button onClick={() => setView('profile')} className={`flex-1 flex flex-col items-center py-4 rounded-[1.5rem] transition-all ${view === 'profile' ? 'text-rose-400 bg-rose-500/10' : 'text-stone-600 hover:text-stone-300'}`}><LucideUser size={24} strokeWidth={2.5}/></button>
          </div>
        </div>
      )}

      <SettingsMenu 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
        onLogout={handleLogout} 
        profile={currentUser}
        onUpdateProfile={handleUpdateProfile}
      />
    </div>
  );
}
