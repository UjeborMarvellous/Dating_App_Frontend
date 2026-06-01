import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { UserProfile, ViewState, ChatSession, Message, MessageType } from '../types';
import { DEFAULT_ONBOARDING_ANSWERS, XP_REWARDS } from '../constants';
import { mapAnswersToTraits } from '../services/matchService';
import { useAuth } from './AuthContext';
import {
  apiProfileToUserProfile,
  getMyProfile,
  getPublicProfile,
  updateMyProfile,
  uploadPhoto,
  deletePhoto,
  userProfileToApiInput,
  type ApiProfile,
  type ApiGender,
} from '../services/api/profile';
import { ApiError } from '../services/api/client';
import { fetchPhotoBlobUrl, revokePhotoBlobUrl } from '../services/api/photos';
import {
  apiCandidateToUserProfile,
  getDiscoveryPage,
  type ApiDiscoveryCandidate,
} from '../services/api/discovery';
import {
  likeUser,
  listMatches,
  passUser,
  type ApiMatchListItem,
} from '../services/api/matches';
import { sendHeartbeat } from '../services/api/presence';
import { listMessages, type ApiMessage } from '../services/api/messages';
import {
  openChatSocket,
  type AckAction,
  type ChatSocket,
  type IncomingEnvelope,
  type SendableKind,
} from '../services/realtime/chat';

const TYPING_AUTO_CLEAR_MS = 5000;

const apiMessageToFeMessage = (m: ApiMessage): Message => {
  const md = (m.metadata && typeof m.metadata === 'object' ? m.metadata : {}) as Record<string, unknown>;
  return {
    id: m.id,
    senderId: m.sender_id,
    text: m.body,
    timestamp: m.created_at * 1000,
    type: m.kind as MessageType,
    metadata: md,
  };
};

const INITIAL_USER_PROFILE: UserProfile = {
  id: '',
  name: '',
  age: 0,
  bio: '',
  location: 'Unbekannt',
  images: [],
  traits: [],
  interests: [],
  socialBattery: 50,
  matchPercentage: 100,
  revealLevel: 0,
  onboardingAnswers: DEFAULT_ONBOARDING_ANSWERS,
};

// data:image/...;base64,... payloads come from ImageCropper. Anything not matching this is either
// already a blob:/http(s): URL or an empty array — leave it untouched.
const isDataUrl = (s: unknown): s is string => typeof s === 'string' && s.startsWith('data:');

const dataUrlToBlob = (dataUrl: string): Blob => {
  const [meta, b64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(meta)?.[1] ?? 'application/octet-stream';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
};

interface AppDataContextValue {
  // State
  currentUser: UserProfile;
  users: UserProfile[];
  discoveryCandidates: UserProfile[];
  discoveryLoading: boolean;
  chats: ChatSession[];
  selectedUserId: string | null;
  view: ViewState;
  appLoading: boolean;
  filterMatches: boolean;
  profileReturnView: ViewState;
  showSettings: boolean;
  // Navigation
  setView: (view: ViewState) => void;
  setShowSettings: (open: boolean) => void;
  setFilterMatches: (value: boolean) => void;
  openDetail: (userId: string, returnView: ViewState) => void;
  /** Leave the active chat and return to the matches list, clearing the selection. */
  closeChat: () => void;
  /** Show the full-screen loader during the auth handoff (e.g. right after a login tap). */
  beginLoading: () => void;
  // Handlers
  handleLogout: () => Promise<void>;
  handleOnboardingComplete: (answers: Record<string, any>) => Promise<void>;
  handleUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  handleOpenChat: (partnerId: string) => Promise<void>;
  handleSendMessage: (text: string, type?: MessageType, metadata?: any) => Promise<number | undefined>;
  handleUpdateMessage: (messageId: string, updates: Partial<Message['metadata']>) => Promise<void>;
  loadDiscovery: () => Promise<void>;
  handleLike: (targetUserId: string) => Promise<{ matched: boolean }>;
  handlePass: (targetUserId: string) => Promise<void>;
  isPartnerTyping: boolean;
  setPartnerTyping: (isTyping: boolean) => void;
  unmatchedToast: string | null;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user: authUser, authResolved, logout } = useAuth();

  const [view, setView] = useState<ViewState>('auth');
  const [showSettings, setShowSettings] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile>(INITIAL_USER_PROFILE);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [discoveryCandidates, setDiscoveryCandidates] = useState<UserProfile[]>([]);
  const [, setDiscoveryCursor] = useState<string | null>(null);
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [appLoading, setAppLoading] = useState(true);
  const [filterMatches, setFilterMatches] = useState(true);
  const [profileReturnView, setProfileReturnView] = useState<ViewState>('home');

  // Track the most-recently-rendered blob URLs so we can revoke them when photos change /
  // the user logs out. Without this every profile refresh leaks an object URL.
  const photoBlobUrlsRef = useRef<string[]>([]);
  // Parallel to photoBlobUrlsRef — same index, same photo. Lets us resolve blob URL → photo ID
  // for delete-on-replace without a server round-trip.
  const photoIdsRef = useRef<string[]>([]);
  // Discovery candidate photo blob URLs — revoked on refresh / logout / unmount.
  const discoveryPhotoBlobUrlsRef = useRef<string[]>([]);

  // Chat WebSocket state — single active socket at a time, keyed by matchId.
  const chatSocketRef = useRef<ChatSocket | null>(null);
  const activeMatchIdRef = useRef<string | null>(null);
  // Outbound optimistic messages keep their client_id in metadata so the server
  // echo can replace them in-place. clientId → optimistic message id.
  const pendingClientIdsRef = useRef<Map<string, string>>(new Map());
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [typingByMatch, setTypingByMatch] = useState<Record<string, boolean>>({});
  const [unmatchedToast, setUnmatchedToast] = useState<string | null>(null);

  // Refs that mirror state for use inside long-lived envelope handlers, since
  // the handlers close over a stale snapshot of selectedUserId/view otherwise.
  const selectedUserIdRef = useRef<string | null>(null);
  const viewRef = useRef<ViewState>('auth');
  const currentUserIdRef = useRef<string>('');

  const revokeDiscoveryPhotos = (): void => {
    discoveryPhotoBlobUrlsRef.current.forEach(revokePhotoBlobUrl);
    discoveryPhotoBlobUrlsRef.current = [];
  };

  const installPhotos = (urls: string[], ids: string[]): string[] => {
    photoBlobUrlsRef.current.forEach(revokePhotoBlobUrl);
    photoBlobUrlsRef.current = urls;
    photoIdsRef.current = ids;
    return urls;
  };

  const hydratePhotos = async (api: ApiProfile): Promise<{ urls: string[]; ids: string[] }> => {
    const ordered = [...api.photos].sort((a, b) => a.position - b.position);
    const urls: string[] = [];
    const ids: string[] = [];
    for (const p of ordered) {
      try {
        urls.push(await fetchPhotoBlobUrl(p.id));
        ids.push(p.id);
      } catch {
        // Skip individual failures so one broken photo doesn't blank the whole gallery.
      }
    }
    return { urls, ids };
  };

  // React to auth resolution: load the profile, pick the initial view, manage the socket session.
  useEffect(() => {
    if (!authResolved) return;
    let cancelled = false;

    (async () => {
      if (authUser) {
        let profileLoaded = false;
        try {
          const apiProfile = await getMyProfile();
          if (cancelled) return;
          if (apiProfile && apiProfile.onboarding_done) {
            const { urls: blobUrls, ids: photoIds } = await hydratePhotos(apiProfile);
            if (cancelled) {
              blobUrls.forEach(revokePhotoBlobUrl);
              return;
            }
            installPhotos(blobUrls, photoIds);
            setCurrentUser(apiProfileToUserProfile(apiProfile, blobUrls));
            setView('home');
            profileLoaded = true;
          } else {
            installPhotos([], []);
            setCurrentUser({ ...INITIAL_USER_PROFILE, id: authUser.id });
            setView('onboarding');
          }
        } catch (error) {
          if (cancelled) return;
          installPhotos([], []);
          setCurrentUser({ ...INITIAL_USER_PROFILE, id: authUser.id });
          setView('onboarding');
        }
        if (profileLoaded && !cancelled) {
          loadDiscovery();
          loadMatches();
        }
      } else {
        installPhotos([], []);
        revokeDiscoveryPhotos();
        setDiscoveryCandidates([]);
        setUsers([]);
        setChats([]);
        setView('auth');
        setCurrentUser(INITIAL_USER_PROFILE);
        closeActiveChatSocket();
      }
      if (!cancelled) setAppLoading(false);
    })();

    return () => { cancelled = true; };
  }, [authResolved, authUser]);

  useEffect(() => () => {
    photoBlobUrlsRef.current.forEach(revokePhotoBlobUrl);
    photoBlobUrlsRef.current = [];
    discoveryPhotoBlobUrlsRef.current.forEach(revokePhotoBlobUrl);
    discoveryPhotoBlobUrlsRef.current = [];
  }, []);

  // Sync state refs so envelope handlers see current selection/view/user.
  useEffect(() => { selectedUserIdRef.current = selectedUserId; }, [selectedUserId]);
  useEffect(() => { viewRef.current = view; }, [view]);
  useEffect(() => { currentUserIdRef.current = currentUser.id; }, [currentUser.id]);

  const closeActiveChatSocket = (): void => {
    chatSocketRef.current?.close();
    chatSocketRef.current = null;
    activeMatchIdRef.current = null;
    pendingClientIdsRef.current.clear();
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  };

  // Presence heartbeat — server marks profiles.last_seen_at on each call.
  useEffect(() => {
    if (!authUser || !currentUser.id) return;
    const tick = () => { sendHeartbeat().catch(() => {}); };
    tick();
    const interval = setInterval(tick, 30000);
    return () => clearInterval(interval);
  }, [currentUser.id, authUser]);

  // Per-view refresh: discovery on Home, match list on Matches/Chat.
  useEffect(() => {
    if (!authUser) return;
    if (view === 'home') {
      loadDiscovery();
    } else if (view === 'matches' || view === 'chat') {
      loadMatches();
    }
  }, [view, authUser]);

  // Polling for chat partner profile only (presence/bio/etc)
  useEffect(() => {
    if (!authUser || view !== 'chat' || !selectedUserId) return;

    const pollPartner = async () => {
        try {
            const partnerProfile = await getPublicProfile(selectedUserId);
            if (partnerProfile) {
                setUsers(prev => prev.map(u =>
                    u.id === partnerProfile.user_id
                        ? { ...u, lastSeen: partnerProfile.last_seen_at ?? u.lastSeen }
                        : u
                ));
            }
        } catch (e) {}
    };

    const interval = setInterval(pollPartner, 30000);
    return () => clearInterval(interval);
  }, [view, selectedUserId, authUser]);

  const loadDiscovery = async (): Promise<void> => {
    setDiscoveryLoading(true);
    try {
      const page = await getDiscoveryPage();
      const candidates = page.candidates;
      const photoUrls: (string | null)[] = [];
      const collectedUrls: string[] = [];
      for (const cand of candidates) {
        if (!cand.primary_photo_id) {
          photoUrls.push(null);
          continue;
        }
        try {
          const url = await fetchPhotoBlobUrl(cand.primary_photo_id);
          photoUrls.push(url);
          collectedUrls.push(url);
        } catch {
          photoUrls.push(null);
        }
      }
      revokeDiscoveryPhotos();
      discoveryPhotoBlobUrlsRef.current = collectedUrls;
      const mapped = candidates.map((c: ApiDiscoveryCandidate, i: number) =>
        apiCandidateToUserProfile(c, photoUrls[i]),
      );
      setDiscoveryCandidates(mapped);
      setDiscoveryCursor(page.nextCursor);
      setUsers((prev) => {
        const map = new Map(prev.map((u) => [u.id, u] as const));
        for (const u of mapped) {
          if (!map.has(u.id)) map.set(u.id, u);
        }
        return Array.from(map.values());
      });
    } catch (e) {
      console.error('loadDiscovery failed:', e);
    } finally {
      setDiscoveryLoading(false);
    }
  };

  const loadMatches = async (): Promise<ApiMatchListItem[]> => {
    try {
      const res = await listMatches();
      const rows = res.matches;
      const partners: UserProfile[] = [];
      for (const m of rows) {
        if (!m.partner) continue;
        let blobUrl: string | null = null;
        if (m.partner.primary_photo_id) {
          try {
            blobUrl = await fetchPhotoBlobUrl(m.partner.primary_photo_id);
          } catch {
            blobUrl = null;
          }
        }
        partners.push({
          id: m.partner.user_id,
          name: m.partner.display_name,
          age: m.partner.age,
          bio: '',
          location: m.partner.city ?? 'Unbekannt',
          images: blobUrl ? [blobUrl] : [],
          traits: [],
          interests: [],
          socialBattery: 50,
          matchPercentage: 100,
          revealLevel: m.level,
          currentXp: m.xp,
          matchId: m.id,
        });
      }
      setUsers((prev) => {
        const map = new Map(prev.map((u) => [u.id, u] as const));
        for (const p of partners) map.set(p.id, { ...(map.get(p.id) ?? {}), ...p });
        return Array.from(map.values());
      });
      // Seed a placeholder ChatSession for every match without one yet, so the
      // MatchesView list shows the match before any message has been sent.
      setChats((prev) => {
        const byMatchId = new Map(prev.map((c) => [c.id, c] as const));
        for (const m of rows) {
          if (!m.partner || byMatchId.has(m.id)) continue;
          byMatchId.set(m.id, {
            id: m.id,
            partnerId: m.partner.user_id,
            messages: [],
            lastActive: m.matched_at ? m.matched_at * 1000 : Date.now(),
            unreadCount: 0,
            xp: m.xp,
            level: m.level,
          });
        }
        return Array.from(byMatchId.values());
      });
      return rows;
    } catch (e) {
      console.error('loadMatches failed:', e);
      return [];
    }
  };

  const handleLike = async (targetUserId: string): Promise<{ matched: boolean }> => {
    try {
      const res = await likeUser(targetUserId);
      setDiscoveryCandidates((prev) => prev.filter((u) => u.id !== targetUserId));
      const matched = res.match.status === 'matched';
      if (matched) {
        await loadMatches();
      }
      return { matched };
    } catch (e) {
      console.error('handleLike failed:', e);
      return { matched: false };
    }
  };

  const handlePass = async (targetUserId: string): Promise<void> => {
    try {
      await passUser(targetUserId);
    } catch (e) {
      console.error('handlePass failed:', e);
    }
    setDiscoveryCandidates((prev) => prev.filter((u) => u.id !== targetUserId));
  };

  const handleLogout = async () => {
    await logout();
    setView('auth');
  };

  const refreshProfileFromServer = async (): Promise<ApiProfile | null> => {
    const api = await getMyProfile();
    if (!api) return null;
    const { urls: blobUrls, ids: photoIds } = await hydratePhotos(api);
    installPhotos(blobUrls, photoIds);
    setCurrentUser(apiProfileToUserProfile(api, blobUrls));
    return api;
  };

  const handleOnboardingComplete = async (answers: Record<string, any>) => {
    if (!authUser) return;
    const traits = mapAnswersToTraits(answers);
    const newProfile: UserProfile = {
      ...currentUser,
      id: authUser.id,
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
      gender: answers.gender as ApiGender | undefined,
      lookingFor: answers.looking_for,
      queerMode: answers.queer_mode === 'true' || answers.queer_mode === true,
      onboardingAnswers: { ...DEFAULT_ONBOARDING_ANSWERS, ...answers },
      bio: answers.bio || '',
      traits,
      revealLevel: 0
    };
    try {
        const payload = userProfileToApiInput(newProfile);
        await updateMyProfile(payload);
        // Pull canonical row back so dob/age stays in lockstep with what the server stored.
        const refreshed = await refreshProfileFromServer();
        if (!refreshed) setCurrentUser(newProfile);
        setView('home');
    } catch (e) {
        console.error('Onboarding submit failed:', e);
        // Surface the local state so the user isn't stranded on the last step — they can retry
        // from Settings/Profile once back online.
        setCurrentUser(newProfile);
        setView('home');
    }
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!authUser) return;

    const incomingImages = updates.images;
    // ImageCropper round-trips through a data: URL — anything else (blob: URLs already in state,
    // or an empty array) is treated as a no-op for the upload path.
    const dataUrlsToUpload = Array.isArray(incomingImages)
      ? incomingImages.filter(isDataUrl)
      : [];

    // Strip out images from the JSON update — photos are managed via a separate endpoint and
    // the upload path below rehydrates the gallery from the server response.
    const restUpdates: Partial<UserProfile> = { ...updates };
    delete restUpdates.images;

    let merged: UserProfile = currentUser;
    setCurrentUser(prev => {
        const next = { ...prev, ...restUpdates };
        if (restUpdates.onboardingAnswers) {
            next.traits = mapAnswersToTraits(next.onboardingAnswers ?? {});
            const ans = next.onboardingAnswers as Record<string, any>;
            if (ans.age_range) next.ageRange = ans.age_range;
            if (ans.loc_distance !== undefined) next.maxDistance = ans.loc_distance;
        }
        merged = next;
        return next;
    });

    try {
        if (Object.keys(restUpdates).length > 0) {
            const payload = userProfileToApiInput(merged);
            await updateMyProfile(payload);
        }
        // If `images` was provided, treat it as the new canonical gallery. Any existing photo
        // whose blob URL is NOT preserved in the incoming list must be deleted from R2 / DB —
        // otherwise every "update avatar" silently grows the gallery (see Step 2 bug).
        let galleryChanged = dataUrlsToUpload.length > 0;
        if (Array.isArray(incomingImages)) {
            const preservedBlobUrls = new Set<string>(incomingImages.filter(u => !isDataUrl(u)));
            const idsToDelete: string[] = [];
            photoIdsRef.current.forEach((id, idx) => {
                const blobUrl = photoBlobUrlsRef.current[idx];
                if (!blobUrl || !preservedBlobUrls.has(blobUrl)) idsToDelete.push(id);
            });
            for (const id of idsToDelete) {
                try { await deletePhoto(id); } catch (err) { console.warn('deletePhoto failed', id, err); }
            }
            if (idsToDelete.length > 0) galleryChanged = true;
        }
        for (const dataUrl of dataUrlsToUpload) {
            const blob = dataUrlToBlob(dataUrl);
            await uploadPhoto(blob);
        }
        if (galleryChanged) {
            await refreshProfileFromServer();
        }
    } catch (e) {
        if (e instanceof ApiError) {
            console.error('Profile update failed:', e.code ?? e.message);
        } else {
            console.error('Profile update failed:', e);
        }
    }
  };

  const dispatchEnvelope = (env: IncomingEnvelope): void => {
    switch (env.type) {
      case 'message': {
        const meId = currentUserIdRef.current;
        const matchId = env.message.match_id;
        const incoming = apiMessageToFeMessage(env.message);
        const clientId =
          typeof (env.message.metadata as Record<string, unknown> | undefined)?.client_id === 'string'
            ? ((env.message.metadata as Record<string, unknown>).client_id as string)
            : null;
        setChats((prev) => {
          const idx = prev.findIndex((c) => c.id === matchId);
          if (idx === -1) return prev;
          const chat = prev[idx];

          // Try clientId-based replacement first (echo of our own send).
          if (clientId) {
            const optimisticId = pendingClientIdsRef.current.get(clientId);
            if (optimisticId) {
              const replaced = chat.messages.map((m) =>
                m.id === optimisticId ? incoming : m,
              );
              pendingClientIdsRef.current.delete(clientId);
              const next = { ...chat, messages: replaced, lastActive: incoming.timestamp };
              const others = prev.filter((c) => c.id !== matchId);
              return [next, ...others];
            }
          }

          // Fallback: ID-based dedup.
          if (chat.messages.some((m) => m.id === incoming.id)) return prev;

          const isMe = incoming.senderId === meId;
          const isActiveChat =
            viewRef.current === 'chat' &&
            selectedUserIdRef.current === chat.partnerId;
          const unreadCount = isMe || isActiveChat ? 0 : chat.unreadCount + 1;
          const next: ChatSession = {
            ...chat,
            messages: [...chat.messages, incoming],
            lastActive: incoming.timestamp,
            unreadCount,
          };
          const others = prev.filter((c) => c.id !== matchId);
          return [next, ...others];
        });
        return;
      }
      case 'xp': {
        const matchId = env.match_id;
        setChats((prev) =>
          prev.map((c) =>
            c.id === matchId ? { ...c, xp: env.new_xp, level: env.new_level } : c,
          ),
        );
        // Mirror onto the partner UserProfile so the photo un-blur animates.
        const partnerId = chats.find((c) => c.id === matchId)?.partnerId;
        if (partnerId) {
          setUsers((prev) =>
            prev.map((u) =>
              u.id === partnerId
                ? { ...u, revealLevel: env.new_level, currentXp: env.new_xp }
                : u,
            ),
          );
        }
        return;
      }
      case 'typing': {
        if (env.user_id === currentUserIdRef.current) return;
        const matchId = activeMatchIdRef.current;
        if (!matchId) return;
        setTypingByMatch((prev) => ({ ...prev, [matchId]: env.is_typing }));
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        if (env.is_typing) {
          typingTimerRef.current = setTimeout(() => {
            setTypingByMatch((prev) => ({ ...prev, [matchId]: false }));
          }, TYPING_AUTO_CLEAR_MS);
        }
        return;
      }
      case 'read': {
        const matchId = activeMatchIdRef.current;
        if (!matchId) return;
        // Mark our own messages up to the read pointer as locally read.
        const nowMs = Date.now();
        setChats((prev) =>
          prev.map((c) => {
            if (c.id !== matchId) return c;
            const target = c.messages.find((m) => m.id === env.up_to_message_id);
            const ts = target?.timestamp ?? Number.POSITIVE_INFINITY;
            return {
              ...c,
              messages: c.messages.map((m) =>
                m.senderId === currentUserIdRef.current && m.timestamp <= ts
                  ? { ...m, metadata: { ...(m.metadata ?? {}), read_at: nowMs } }
                  : m,
              ),
            };
          }),
        );
        return;
      }
      case 'ack': {
        setChats((prev) =>
          prev.map((c) => ({
            ...c,
            messages: c.messages.map((m) =>
              m.id === env.message_id
                ? { ...m, metadata: { ...(m.metadata ?? {}), ...env.metadata } }
                : m,
            ),
          })),
        );
        return;
      }
      case 'unmatched': {
        const matchId = activeMatchIdRef.current;
        closeActiveChatSocket();
        if (matchId) {
          let partnerId: string | null = null;
          setChats((prev) => {
            const dropped = prev.find((c) => c.id === matchId);
            partnerId = dropped?.partnerId ?? null;
            return prev.filter((c) => c.id !== matchId);
          });
          if (partnerId) {
            setUsers((prev) => prev.filter((u) => u.id !== partnerId));
          }
        }
        setView('matches');
        setSelectedUserId(null);
        setUnmatchedToast('chat.unmatchedToast');
        setTimeout(() => setUnmatchedToast(null), 3000);
        return;
      }
      case 'error':
        console.error('chat ws error:', env.code);
        return;
    }
  };

  const handleOpenChat = async (partnerId: string) => {
    if (!authUser) return;

    // Tear down any previous socket before opening a new one.
    closeActiveChatSocket();

    setSelectedUserId(partnerId);
    setView('chat');
    // Optimistic unread reset.
    setChats((prev) => prev.map((c) => (c.partnerId === partnerId ? { ...c, unreadCount: 0 } : c)));

    const partner = users.find((u) => u.id === partnerId);
    const matchId = partner?.matchId;
    if (!matchId) {
      console.error('handleOpenChat: no matchId on partner', partnerId);
      return;
    }
    activeMatchIdRef.current = matchId;

    // Hydrate chat history.
    try {
      const page = await listMessages(matchId, { limit: 100 });
      const ordered = [...page.messages]
        .sort((a, b) => a.created_at - b.created_at)
        .map(apiMessageToFeMessage);
      setChats((prev) => {
        const others = prev.filter((c) => c.id !== matchId);
        const existing = prev.find((c) => c.id === matchId);
        const next: ChatSession = {
          id: matchId,
          partnerId,
          messages: ordered,
          unreadCount: 0,
          lastActive:
            ordered.length > 0
              ? ordered[ordered.length - 1].timestamp
              : existing?.lastActive ?? Date.now(),
          xp: existing?.xp ?? 0,
          level: existing?.level ?? 0,
        };
        return [next, ...others];
      });
    } catch (e) {
      console.error('listMessages failed:', e);
    }

    // Open the live socket.
    chatSocketRef.current = openChatSocket(matchId, {
      onEnvelope: dispatchEnvelope,
      onClose: (code, reason) => {
        if (code !== 1000) console.warn('chat ws closed', code, reason);
      },
      onError: (err) => console.error('chat ws error event', err),
    });
  };

  const handleSendMessage = async (
    text: string,
    type: MessageType = 'text',
    metadata?: any,
  ): Promise<number | undefined> => {
    if (!selectedUserId || !authUser) return undefined;
    const matchId = activeMatchIdRef.current;
    if (!matchId) return undefined;

    const clientId =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `c_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const optimisticId = `local_${clientId}`;
    const ts = Date.now();
    const meId = currentUser.id;
    const outboundMetadata: Record<string, unknown> = { ...(metadata ?? {}), client_id: clientId };

    const newMessage: Message = {
      id: optimisticId,
      senderId: meId,
      text,
      timestamp: ts,
      type,
      metadata: outboundMetadata,
    };
    pendingClientIdsRef.current.set(clientId, optimisticId);

    setChats((prev) => {
      const others = prev.filter((c) => c.id !== matchId);
      const existing = prev.find((c) => c.id === matchId);
      const updated: ChatSession = existing
        ? { ...existing, messages: [...existing.messages, newMessage], lastActive: ts }
        : {
            id: matchId,
            partnerId: selectedUserId,
            messages: [newMessage],
            lastActive: ts,
            unreadCount: 0,
            xp: 0,
            level: 0,
          };
      return [updated, ...others];
    });

    const kind = type as SendableKind;
    chatSocketRef.current?.send(kind, text, outboundMetadata);

    // Animation XP comes from the local table so the +XP toast can fire
    // before the server's xp envelope round-trips. Server is authoritative
    // for chats[].xp/level via the xp dispatch above.
    if (kind === 'text') return XP_REWARDS.text;
    if (kind === 'audio') return XP_REWARDS.audio;
    if (kind === 'image') return XP_REWARDS.image;
    return 0;
  };

  const ackActionFromUpdates = (updates: Partial<Message['metadata']>): {
    action: AckAction;
    extra?: { answer_text?: string; proof_storage_key?: string };
  } | null => {
    const u = updates as Record<string, unknown>;
    if (u.answered === true) {
      return {
        action: 'answered',
        extra: { answer_text: typeof u.answerText === 'string' ? u.answerText : '' },
      };
    }
    if (u.skipped === true) return { action: 'skipped' };
    if (u.challengeStatus === 'verified') return { action: 'verified' };
    if (u.challengeStatus === 'completed') {
      // Backend requires a chats/media/ storage key. Media upload isn't wired
      // yet (Phase 7) so we can't ack 'completed' on the server — local merge
      // only. Flagged in Step 4 report.
      return null;
    }
    return null;
  };

  const handleUpdateMessage = async (
    messageId: string,
    updates: Partial<Message['metadata']>,
  ): Promise<void> => {
    if (!selectedUserId || !authUser) return;
    const matchId = activeMatchIdRef.current;

    // Optimistic local merge.
    setChats((prev) =>
      prev.map((chat) => {
        if (matchId && chat.id !== matchId) return chat;
        if (!matchId && chat.partnerId !== selectedUserId) return chat;
        return {
          ...chat,
          messages: chat.messages.map((msg) =>
            msg.id === messageId ? { ...msg, metadata: { ...msg.metadata, ...updates } } : msg,
          ),
        };
      }),
    );

    const mapped = ackActionFromUpdates(updates);
    if (!mapped) return;
    chatSocketRef.current?.ack(messageId, mapped.action, mapped.extra);
  };

  const openDetail = (userId: string, returnView: ViewState) => {
    setSelectedUserId(userId);
    setProfileReturnView(returnView);
    setView('detail');
  };

  const closeChat = () => {
    closeActiveChatSocket();
    setView('matches');
    setSelectedUserId(null);
  };

  const setPartnerTyping = (isTyping: boolean): void => {
    chatSocketRef.current?.typing(isTyping);
  };

  const activeMatchId = activeMatchIdRef.current;
  const isPartnerTyping = activeMatchId ? !!typingByMatch[activeMatchId] : false;

  const beginLoading = () => setAppLoading(true);

  const value: AppDataContextValue = {
    currentUser,
    users,
    discoveryCandidates,
    discoveryLoading,
    chats,
    selectedUserId,
    view,
    appLoading,
    filterMatches,
    profileReturnView,
    showSettings,
    setView,
    setShowSettings,
    setFilterMatches,
    openDetail,
    closeChat,
    beginLoading,
    handleLogout,
    handleOnboardingComplete,
    handleUpdateProfile,
    handleOpenChat,
    handleSendMessage,
    handleUpdateMessage,
    loadDiscovery,
    handleLike,
    handlePass,
    isPartnerTyping,
    setPartnerTyping,
    unmatchedToast,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within an AppDataProvider');
  return ctx;
}
