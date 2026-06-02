import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageChooser, InstallPrompt, OfflineBanner } from './components';
import { DiscoveryView } from './features/discovery/DiscoveryView/DiscoveryView';
import { ProfileDetailView } from './features/discovery/ProfileDetailView/ProfileDetailView';
import { MatchesView } from './features/matches/MatchesView/MatchesView';
import { ChatInterface } from './features/chat/ChatInterface/ChatInterface';
import { Onboarding } from './features/onboarding/Onboarding/Onboarding';
import { AuthScreen } from './features/auth/AuthScreen/AuthScreen';
import { ProfileView } from './features/profile/ProfileView/ProfileView';
import { SettingsMenu } from './features/settings/SettingsMenu/SettingsMenu';
import { Home, MessageCircle, User as LucideUser } from 'lucide-react';
import { useAppData } from './context/AppDataProvider';
import { Splash } from './components/Splash/Splash';
import { LazyMotion, domAnimation, m, AnimatePresence, MotionConfig, usePageVariants, pressTap } from './lib/motion';

// Minimum time the opening splash stays up so the logo scale-out always
// completes even when auth resolves faster than the animation.
const SPLASH_MIN_MS = 1700;

// A1: Reveal is mobile-only. Block desktop viewports + non-mobile UAs at the shell.
const MOBILE_UA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i;
function isMobile(): boolean {
  if (typeof window === 'undefined') return true;
  const narrow = window.matchMedia('(max-width: 768px)').matches;
  const ua = MOBILE_UA.test(navigator.userAgent);
  return narrow || ua;
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches;
}

function DesktopBlock() {
  const { t } = useTranslation();
  return (
    <div className="h-screen w-full bg-stone-950 flex flex-col items-center justify-center p-8 relative">
      <LanguageChooser className="absolute top-4 left-4 z-20" />
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-3xl font-black text-white uppercase tracking-tighter">{t('desktop.title')}</h1>
        <p className="text-stone-400 text-sm font-medium leading-relaxed">{t('desktop.body')}</p>
      </div>
    </div>
  );
}

export default function App() {
  const { t } = useTranslation();
  const [mobile, setMobile] = useState<boolean>(isMobile);
  useEffect(() => {
    const onResize = () => setMobile(isMobile());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const {
    currentUser,
    users,
    chats,
    selectedUserId,
    view,
    appLoading,
    profileReturnView,
    showSettings,
    setView,
    setShowSettings,
    openDetail,
    closeChat,
    beginLoading,
    handleLogout,
    handleOnboardingComplete,
    handleUpdateProfile,
    handleOpenChat,
    handleSendMessage,
    handleUpdateMessage,
    isPartnerTyping,
    setPartnerTyping,
    unmatchedToast,
  } = useAppData();

  // Reduced-motion-aware variants for the active view (called before any early
  // return to keep hook order stable). Tabs lift+fade, detail/chat push from the
  // right, onboarding/auth fade; reduced motion collapses all to opacity-only.
  const pageVariants = usePageVariants(view);

  // Splash lifecycle: it (re)appears for every load, holds at least SPLASH_MIN_MS
  // so the scale-out completes, then plays its exit-reveal (logo scales back out,
  // overlay fades) to uncover whatever is mounted behind it (login/onboarding/home).
  const [splashPhase, setSplashPhase] = useState<'in' | 'out' | 'done'>('in');
  const [splashMinElapsed, setSplashMinElapsed] = useState(false);
  const handleSplashExited = useCallback(() => setSplashPhase('done'), []);

  // Minimum on-screen hold — keyed to ENTERING the 'in' phase (not to appLoading),
  // so it can't be cancelled the instant auth resolves (which is exactly when we
  // want the exit to start).
  useEffect(() => {
    if (splashPhase !== 'in') return;
    setSplashMinElapsed(false);
    const id = setTimeout(() => setSplashMinElapsed(true), SPLASH_MIN_MS);
    return () => clearTimeout(id);
  }, [splashPhase]);

  // A fresh load after the splash already finished re-shows it.
  useEffect(() => {
    if (appLoading && splashPhase === 'done') setSplashPhase('in');
  }, [appLoading, splashPhase]);

  // Once the load is done and the minimum hold has elapsed, play the exit-reveal.
  useEffect(() => {
    if (splashPhase === 'in' && !appLoading && splashMinElapsed) {
      setSplashPhase('out');
    }
  }, [splashPhase, appLoading, splashMinElapsed]);

  if (!mobile) {
    return <DesktopBlock />;
  }

  const detailUser = view === 'detail' ? users.find(u => u.id === selectedUserId) : undefined;
  // Home now browses the user's auto-matches as a profile-card grid, sorted by
  // the server's compatibility score (highest first). The swipe/discovery
  // surface is gone (Block 3 — like/pass reverted to server-side auto-match).
  const homeMatches = users
    .filter(u => u.matchId)
    .sort((a, b) => (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0));

  // Behavior-preserving: the exact same conditions/guards as the prior
  // `{view === 'x' && <X/>}` chain, just collected so a single keyed motion
  // wrapper can cross-fade/slide between them. What renders and when is unchanged.
  const renderView = () => {
    switch (view) {
      case 'auth':
        return <AuthScreen onLogin={beginLoading} />;
      case 'onboarding':
        return <Onboarding onComplete={handleOnboardingComplete} />;
      case 'home':
        return <DiscoveryView users={homeMatches} onViewDetails={(id) => openDetail(id, 'home')} onStartChat={handleOpenChat} />;
      case 'detail':
        return detailUser ? (
          <ProfileDetailView
            user={detailUser}
            onBack={() => setView(profileReturnView)}
            onStartChat={() => handleOpenChat(selectedUserId!)}
          />
        ) : null;
      case 'matches':
        return (
          <MatchesView
            chats={chats}
            users={users}
            onOpenChat={handleOpenChat}
            onOpenDetail={(id) => openDetail(id, 'matches')}
          />
        );
      case 'profile':
        return <ProfileView profile={currentUser} onLogout={handleLogout} onUpdateProfile={handleUpdateProfile} onOpenSettings={() => setShowSettings(true)} />;
      case 'chat':
        return selectedUserId ? (
          <ChatInterface
            session={chats.find(c => c.partnerId === selectedUserId) || { id: 'temp', partnerId: selectedUserId, messages: [], lastActive: Date.now(), unreadCount: 0, xp: 0, level: 0 }}
            partner={users.find(u => u.id === selectedUserId) || currentUser}
            currentUser={currentUser}
            onSendMessage={handleSendMessage}
            onUpdateMessage={handleUpdateMessage}
            chatXp={chats.find(c => c.partnerId === selectedUserId)?.xp || 0}
            chatLevel={chats.find(c => c.partnerId === selectedUserId)?.level || 0}
            onViewProfile={(id) => openDetail(id, 'chat')}
            onBack={closeChat}
            isPartnerTyping={isPartnerTyping}
            onTyping={setPartnerTyping}
          />
        ) : null;
      default:
        return null;
    }
  };

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
    <div className="h-screen w-full bg-stone-950 relative overflow-hidden flex flex-col">
      <OfflineBanner />
      {unmatchedToast && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 animate-fade-in">
          <div className="bg-stone-900/90 backdrop-blur-xl border border-rose-500/40 px-6 py-2.5 rounded-[2rem] shadow-2xl">
            <span className="text-rose-100 font-black uppercase tracking-widest text-xs">{t(unmatchedToast)}</span>
          </div>
        </div>
      )}
      <div className={`flex-1 relative ${['home', 'matches', 'profile', 'detail'].includes(view) ? 'overflow-y-auto custom-scrollbar' : 'overflow-hidden'}`}>
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={view}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="h-full w-full"
          >
            {renderView()}
          </m.div>
        </AnimatePresence>
      </div>

      {view !== 'auth' && view !== 'onboarding' && view !== 'chat' && view !== 'detail' && (
        <div className="absolute bottom-0 w-full px-2 pb-8 pt-2 bg-gradient-to-t from-stone-950 via-stone-950/80 to-transparent pointer-events-none z-20">
          <div className="bg-stone-900/90 backdrop-blur-xl rounded-[2rem] p-2 flex justify-between items-center shadow-2xl border border-white/5 pointer-events-auto">
            <m.button {...pressTap} onClick={() => setView('home')} className={`flex-1 flex flex-col items-center py-4 rounded-[1.5rem] transition-all ${view === 'home' ? 'text-rose-400 bg-rose-500/10' : 'text-stone-600 hover:text-stone-300'}`}><Home size={24} strokeWidth={2.5}/></m.button>
            <m.button {...pressTap} onClick={() => setView('matches')} className={`flex-1 flex flex-col items-center py-4 rounded-[1.5rem] transition-all relative ${view === 'matches' ? 'text-rose-400 bg-rose-500/10' : 'text-stone-600 hover:text-stone-300'}`}>
                <MessageCircle size={24} strokeWidth={2.5}/>
                {chats.some(c => c.unreadCount > 0) && (
                    <span className="absolute top-3 right-1/4 w-4 h-4 bg-rose-500 rounded-full border-2 border-stone-900 text-[8px] font-black flex items-center justify-center text-white shadow-lg shadow-rose-500/40">
                        {chats.filter(c => c.unreadCount > 0).length}
                    </span>
                )}
            </m.button>
            <m.button {...pressTap} onClick={() => setView('profile')} className={`flex-1 flex flex-col items-center py-4 rounded-[1.5rem] transition-all ${view === 'profile' ? 'text-rose-400 bg-rose-500/10' : 'text-stone-600 hover:text-stone-300'}`}><LucideUser size={24} strokeWidth={2.5}/></m.button>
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

      {!isStandalone() && <InstallPrompt />}

      {/* Opening splash overlay — sits on top of the app and plays its exit-reveal
          (logo scales back out, overlay fades) to uncover the screen beneath. */}
      {splashPhase !== 'done' && <Splash phase={splashPhase} onExited={handleSplashExited} />}
    </div>
      </MotionConfig>
    </LazyMotion>
  );
}
