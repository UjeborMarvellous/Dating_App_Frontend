import React, { useState, useEffect, useRef } from 'react';
import { ChatSession, UserProfile, Message, MessageType, ChallengeOption } from '../types';
import { Send, Sparkles, MoreVertical, ArrowLeft, Mic, Plus, BrainCircuit, Gamepad2, Coins, X, Loader, CheckCircle, ShieldCheck, BatteryCharging, Coffee, Heart, Zap, Play, Pause, Square, User as LucideUser, MapPin, ShieldAlert, AlertTriangle, Mail, Moon, Camera, Eye, Lock, Upload } from 'lucide-react';
import { generateIceBreaker, generateDeepQuestionOptions, generateChallengeOptions } from '../services/matchService';

import { generateAvatarGradient } from '../utils/imageUtils';
import { socketService } from '../services/socketService';

// --- Sub-Components ---

const AudioMessage: React.FC<{ msg: Message; isMe: boolean; disabled?: boolean }> = ({ msg, isMe, disabled }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    const togglePlay = () => {
        if (disabled) return;
        if (!audioRef.current) {
            const audioSrc = msg.text.startsWith('data:') ? msg.text : `data:audio/webm;base64,${msg.text}`;
            const audio = document.createElement('audio');
            audio.src = audioSrc;
            audioRef.current = audio;
            audioRef.current.onended = () => setIsPlaying(false);
            audioRef.current.onerror = (e) => {
                console.error("Audio playback error", e);
                setIsPlaying(false);
            };
        }
        if (isPlaying) { audioRef.current.pause(); setIsPlaying(false); }
        else { audioRef.current.play().catch(() => setIsPlaying(false)); setIsPlaying(true); }
    };

    useEffect(() => { return () => { if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; } }; }, []);

    return (
        <div className={`flex items-center gap-4 min-w-[140px] ${disabled ? 'opacity-50' : ''}`}>
            <button onClick={togglePlay} className={`p-3 rounded-2xl transition-all shadow-lg ${disabled ? 'bg-stone-800 text-stone-600' : (isMe ? 'bg-rose-500 text-white shadow-rose-500/20' : 'bg-stone-700 text-stone-200 shadow-black/20')}`}>
                {disabled ? <Lock size={18} /> : (isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />)}
            </button>
            <div className="flex flex-col gap-1.5">
                <div className="h-5 flex items-center gap-1 opacity-80">
                    {[...Array(15)].map((_, i) => (
                        <div key={i} className={`w-1 rounded-full ${isMe ? 'bg-rose-200' : 'bg-stone-400'} ${isPlaying ? 'animate-pulse' : ''}`} style={{ height: `${20 + (Math.sin(i * 0.5) * 30 + 50)}%` }} />
                    ))}
                </div>
                <span className={`text-[9px] font-black uppercase tracking-widest ${isMe ? 'text-rose-200/60' : 'text-stone-500'}`}>{disabled ? 'Gesperrt' : `Audio • ${isPlaying ? 'Spielt' : 'Bereit'}`}</span>
            </div>
        </div>
    );
};

const DeepQuestionMessage: React.FC<{ msg: Message; isMe: boolean; onAnswer: (text: string) => void; onSkip: () => void; }> = ({ msg, isMe, onAnswer, onSkip }) => {
    const [answerText, setAnswerText] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isAnswered = msg.metadata?.answered || msg.metadata?.skipped;
    const answer = msg.metadata?.answerText;

    return (
        <div className="min-w-[260px] space-y-4">
            <div className="flex items-center gap-2 mb-1">
                <div className="p-1.5 bg-amber-500/20 rounded-lg text-amber-400 shadow-inner"><BrainCircuit size={14} strokeWidth={2.5} /></div>
                <span className="text-[10px] font-black text-amber-200 uppercase tracking-[0.2em]">Deep Question</span>
            </div>
            <p className="font-serif italic text-lg leading-relaxed text-stone-100">"{msg.text}"</p>
            {answer && (
                <div className="p-4 bg-stone-900/80 rounded-2xl border border-emerald-500/20 shadow-inner relative overflow-hidden">
                    <span className="block text-[9px] text-emerald-400 font-black uppercase tracking-widest mb-2">Antwort</span>
                    <p className="text-sm text-stone-200 font-medium">{answer}</p>
                </div>
            )}
            {!isMe && !isAnswered && (
                <div className="space-y-3 animate-fade-in pt-2">
                    <textarea value={answerText} onChange={(e) => setAnswerText(e.target.value)} placeholder="Deine Gedanken dazu..." className="w-full bg-stone-900/50 border border-stone-800 rounded-2xl p-4 text-sm text-stone-200 outline-none h-24" />
                    <div className="flex gap-3">
                        <button onClick={onSkip} className="px-4 py-3 rounded-xl border border-stone-800 text-stone-500 text-[10px] font-black uppercase tracking-widest">Skip</button>
                        <button disabled={isSubmitting} onClick={async () => { setIsSubmitting(true); await onAnswer(answerText); setIsSubmitting(false); }} className="flex-1 py-3.5 bg-amber-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-amber-900/20">Antworten</button>
                    </div>
                </div>
            )}
        </div>
    );
};

const MemoizedAudioMessage = React.memo(AudioMessage);
const MemoizedDeepQuestionMessage = React.memo(DeepQuestionMessage);

// Optimized Message Item Component
const MessageItem = React.memo(({ msg, isMe, onAnswer, onSkip, onChallengeAction, onUploadImage, onUploadAudio, onStartAudio, recordingError }: any) => {
    const isAutoReply = msg.type === 'system' && msg.metadata?.isAutoReply;

    const renderContent = () => {
        switch(msg.type) {
            case 'audio': return <MemoizedAudioMessage msg={msg} isMe={isMe} />;
            case 'deep_question': return <MemoizedDeepQuestionMessage msg={msg} isMe={isMe} onAnswer={onAnswer} onSkip={onSkip} />;
            case 'challenge':
                return (
                    <ChallengeMessage 
                      msg={msg} 
                      isMe={isMe} 
                      onComplete={onChallengeAction}
                      onVerify={() => onChallengeAction('verify')}
                      onUploadImage={onUploadImage}
                      onUploadAudio={onUploadAudio}
                      onStartAudio={onStartAudio}
                      showErrorFallback={recordingError}
                    />
                );
            default: return msg.text;
        }
    };

    if (isAutoReply) {
        return (
            <div className="flex justify-center w-full animate-fade-in py-2">
                <div className="bg-indigo-500/10 border border-indigo-500/20 backdrop-blur-xl rounded-[2.5rem] p-6 shadow-2xl max-w-[90%] relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 bg-indigo-500/5 blur-2xl rounded-full" />
                    {renderContent()}
                </div>
            </div>
        );
    }

    return (
        <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-slide-up`}>
          <div className={`max-w-[85%] px-5 py-4 rounded-[2rem] text-sm leading-relaxed shadow-2xl relative transition-all ${isMe ? 'bg-gradient-to-br from-rose-600/20 to-rose-900/20 border border-rose-500/20 text-stone-100 rounded-tr-sm' : 'bg-stone-900/80 border border-white/5 text-stone-200 rounded-tl-sm backdrop-blur-md'}`}>
            {renderContent()}
            <span className={`absolute bottom-[-18px] text-[8px] font-black uppercase text-stone-700 ${isMe ? 'right-1' : 'left-1'}`}>{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
          </div>
        </div>
    );
});

const ChallengeMessage: React.FC<{
    msg: Message;
    isMe: boolean;
    onComplete: (data: string) => void;
    onVerify: () => void;
    onUploadImage: () => void;
    onUploadAudio: () => void;
    onStartAudio: () => void;
    showErrorFallback?: boolean;
}> = ({ msg, isMe, onComplete, onVerify, onUploadImage, onUploadAudio, onStartAudio, showErrorFallback }) => {
    const [textAnswer, setTextAnswer] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const status = msg.metadata?.challengeStatus || 'pending';
    const requiredType = msg.metadata?.requiredType || 'image';
    const proofData = msg.metadata?.proof; // Generic proof field
    const isVerified = status === 'verified';

    const handleAction = async (fn: () => void | Promise<void>) => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            await fn();
        } finally {
            // Short delay to prevent rapid double-clicks even after completion
            setTimeout(() => setIsSubmitting(false), 1000);
        }
    };

    return (
        <div className="min-w-[220px] space-y-4">
            <div className="flex items-center gap-2 mb-1">
                <div className="p-1.5 bg-purple-500/20 rounded-lg text-purple-400 shadow-inner"><Gamepad2 size={14} strokeWidth={2.5} /></div>
                <span className="text-[10px] font-black text-purple-200 uppercase tracking-[0.2em]">Challenge</span>
            </div>
            
            <p className="font-bold text-stone-100 leading-tight">{msg.text}</p>

            {proofData && (
                <div className="space-y-3">
                    {requiredType === 'image' ? (
                        <div className="relative rounded-2xl overflow-hidden border border-white/10 aspect-square group shadow-2xl">
                            <img src={proofData} alt="Proof" className={`w-full h-full object-cover transition-all duration-1000 ${isVerified ? 'blur-0' : 'blur-2xl opacity-60 scale-110'}`} />
                            {!isVerified && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm">
                                    <Eye size={24} className="text-white/40 mb-2" />
                                    <span className="text-[8px] font-black text-white/60 uppercase tracking-widest">Wird nach Bestätigung enthüllt</span>
                                </div>
                            )}
                        </div>
                    ) : requiredType === 'audio' ? (
                        <div className={`p-4 rounded-2xl border transition-all ${isVerified ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-stone-900 border-stone-800 opacity-60'}`}>
                             {/* Fix: Pass proofData as msg.text for AudioMessage player */}
                             <AudioMessage msg={{ ...msg, text: proofData }} isMe={false} disabled={!isVerified} />
                             {!isVerified && <p className="text-[8px] font-black text-stone-500 uppercase tracking-widest mt-3 text-center">Audio-Beweis gesperrt</p>}
                        </div>
                    ) : (
                        <div className="p-4 bg-stone-900/80 rounded-2xl border border-purple-500/20 shadow-inner relative overflow-hidden">
                            <span className="block text-[9px] text-purple-400 font-black uppercase tracking-widest mb-2">Beweis-Text</span>
                            <p className={`text-sm text-stone-200 leading-relaxed transition-all duration-700 ${isVerified ? 'blur-0' : 'blur-md select-none opacity-40'}`}>
                                {proofData}
                            </p>
                            {!isVerified && <div className="absolute inset-0 flex items-center justify-center bg-black/10 backdrop-blur-[2px]"><span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Wird enthüllt...</span></div>}
                        </div>
                    )}
                </div>
            )}

            <div className="bg-stone-900/60 p-3 rounded-2xl border border-white/5 shadow-inner">
                {status === 'verified' && <div className="text-emerald-400 text-xs font-black text-center py-1 flex items-center justify-center gap-2 animate-fade-in"><Sparkles size={14}/> Erledigt! (+30 XP)</div>}
                
                {status === 'pending' && (isMe ? (
                    <div className="text-center py-2 text-[10px] text-stone-500 font-bold uppercase tracking-widest animate-pulse">Warte auf Partner...</div>
                ) : (
                    <div className="space-y-3">
                        {requiredType === 'text' && (
                            <textarea 
                                value={textAnswer} 
                                onChange={(e) => setTextAnswer(e.target.value)} 
                                placeholder="Deine Antwort..."
                                disabled={isSubmitting}
                                className="w-full bg-stone-950 border border-stone-800 rounded-xl p-3 text-xs text-stone-200 outline-none focus:border-purple-500/40 transition-all resize-none h-20 shadow-inner disabled:opacity-50"
                            />
                        )}
                        <button 
                            disabled={isSubmitting || (requiredType === 'text' && !textAnswer.trim())}
                            onClick={() => handleAction(() => {
                                if (requiredType === 'image') onUploadImage();
                                else if (requiredType === 'audio') onStartAudio();
                                else onComplete(textAnswer);
                            })} 
                            className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSubmitting ? <Loader size={14} className="animate-spin" /> : (requiredType === 'image' ? <Camera size={14} /> : requiredType === 'audio' ? <Mic size={14} /> : <Send size={14} />)}
                            {requiredType === 'image' ? 'Foto hochladen' : requiredType === 'audio' ? 'Audio aufnehmen' : 'Antwort senden'}
                        </button>

                        {requiredType === 'audio' && showErrorFallback && !isSubmitting && (
                            <button 
                                onClick={() => handleAction(onUploadAudio)}
                                className="w-full py-2.5 border border-purple-500/20 text-purple-300/70 text-[8px] font-black uppercase tracking-[0.15em] rounded-xl hover:bg-purple-500/5 hover:text-purple-200 transition-all flex items-center justify-center gap-2"
                            >
                                <Upload size={12} /> Datei hochladen
                            </button>
                        )}
                    </div>
                ))}

                {status === 'completed' && (isMe ? (
                    <button 
                        disabled={isSubmitting}
                        onClick={() => handleAction(onVerify)} 
                        className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl animate-pulse shadow-lg shadow-emerald-900/20 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? <Loader size={14} className="animate-spin" /> : <ShieldCheck size={14} />} 
                        {isSubmitting ? 'Verarbeite...' : 'Bestätigen (+30 XP)'}
                    </button>
                ) : (
                    <div className="text-center py-2 text-[10px] text-purple-300 font-bold uppercase tracking-widest italic animate-pulse">Warte auf Verifizierung...</div>
                ))}
            </div>
        </div>
    );
};

// --- Main Component ---

interface ChatInterfaceProps {
  session: ChatSession;
  partner: UserProfile;
  currentUser: UserProfile;
  onBack: () => void;
  onSendMessage: (text: string, type: MessageType, metadata?: any) => Promise<number | undefined>;
  onUpdateMessage?: (messageId: string, updates: any) => void;
  chatXp: number;
  chatLevel: number;
  onViewProfile?: (userId: string) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  session,
  partner,
  currentUser,
  onBack,
  onSendMessage,
  onUpdateMessage,
  chatXp,
  chatLevel,
  onViewProfile
}) => {
  const [isSending, setIsSending] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);
  const [lastActivityTime, setLastActivityTime] = useState(Date.now());
  const [displayLimit, setDisplayLimit] = useState(40);
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [xpNotification, setXpNotification] = useState<{amount: number, id: number} | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordingError, setRecordingError] = useState(false);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [deepQuestionOptions, setDeepQuestionOptions] = useState<string[] | null>(null);
  const [loadingDeepQ, setLoadingDeepQ] = useState(false);
  const [challengeOptions, setChallengeOptions] = useState<ChallengeOption[] | null>(null);
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [safetyMenuOpen, setSafetyMenuOpen] = useState(false);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordingChallengeIdRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Socket room and typing indicators
  useEffect(() => {
    if (session.id !== 'temp') {
        socketService.joinChat(session.id);
        
        const handleTyping = (data: { userId: string, isTyping: boolean }) => {
            if (data.userId !== currentUser.id) {
                setIsPartnerTyping(data.isTyping);
            }
        };

        socketService.on('typing_status', handleTyping);
        return () => {
            socketService.off('typing_status', handleTyping);
            socketService.setTyping(session.id, currentUser.id, false);
        };
    }
  }, [session.id]);

  const handleInputChange = (val: string) => {
    setInputValue(val);
    if (session.id !== 'temp') {
        socketService.setTyping(session.id, currentUser.id, val.length > 0);
    }
  };

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
      if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior });
      } else if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
      }
  };

  // Force scroll to bottom on initial load and when switching chats
  useEffect(() => {
    scrollToBottom('auto');
    const timers = [
        setTimeout(() => scrollToBottom('auto'), 50),
        setTimeout(() => scrollToBottom('auto'), 250),
        setTimeout(() => scrollToBottom('smooth'), 500)
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, [session.id]);

  // Universal scroll on new messages
  useEffect(() => {
    const timer = setTimeout(() => {
        scrollToBottom('smooth');
    }, 100);
    return () => clearTimeout(timer);
  }, [session.messages.length]);

  // Icebreaker Logic: Show if no messages or after 1 hour of silence (to keep it low stress)
  useEffect(() => {
    const checkInactivity = async () => {
      if (suggestion || loadingSuggestion || isSending) return;
      const now = Date.now();
      const timeSinceLastActivity = now - lastActivityTime;
      const isNewChat = session.messages.length < 2;
      
      if (isNewChat || timeSinceLastActivity > 3600000) {
        setTimeout(async () => {
            setLoadingSuggestion(true);
            try {
              const text = await generateIceBreaker(currentUser, partner);
              setSuggestion(text);
            } catch (e) {
              console.error("Failed to generate icebreaker", e);
            } finally {
              setLoadingSuggestion(false);
            }
        }, 1000);
      }
    };

    if (session.id !== 'temp' && session.messages.length < 2) {
        const timer = setTimeout(checkInactivity, 500);
        return () => clearTimeout(timer);
    }

    const interval = setInterval(checkInactivity, 10000);
    return () => clearInterval(interval);
  }, [lastActivityTime, session.messages.length, suggestion, loadingSuggestion, isSending, session.id]);

  // Reset inactivity timer on new messages or input
  useEffect(() => {
    setLastActivityTime(Date.now());
    setSuggestion(null);
  }, [session.messages.length, inputValue]);

  const triggerXpAnimation = (amount: number) => {
    if (amount <= 0) return;
    const id = Date.now();
    setXpNotification({ amount, id });
    setTimeout(() => setXpNotification(curr => curr?.id === id ? null : curr), 2500);
  };

  const visibleMessages = session.messages.slice(-displayLimit);
  const hasMoreMessages = session.messages.length > displayLimit;

  const handleLoadMore = () => {
      const container = scrollContainerRef.current;
      const oldScrollHeight = container?.scrollHeight || 0;
      setDisplayLimit(prev => prev + 40);
      setTimeout(() => {
          if (container) {
              const newScrollHeight = container.scrollHeight;
              container.scrollTop = newScrollHeight - oldScrollHeight;
          }
      }, 0);
  };

  const handleSend = async () => {
    if (inputValue.trim() && !isSending) {
      setIsSending(true);
      const textToSend = inputValue;
      setInputValue('');
      setSuggestion(null);
      
      try {
        const result = await onSendMessage(textToSend, 'text');
        if (typeof result === 'number' && result > 0) {
          triggerXpAnimation(result);
        }
      } catch (err) {
        console.error("Failed to send message:", err);
        // Put text back if send failed? (optional, usually safer)
      } finally {
        setIsSending(false);
      }
    }
  };
  const handleSendToolMessage = async (content: string | ChallengeOption, type: MessageType, metadata?: any) => {
      if (isSending) return;
      
      // Close modals immediately for better responsiveness
      setDeepQuestionOptions(null);
      setChallengeOptions(null);
      setActionMenuOpen(false);
      
      setIsSending(true);
      try {
          if (typeof content === 'string') {
              await onSendMessage(content, type, metadata);
          } else {
              // It's a ChallengeOption
              await onSendMessage(content.text, type, { ...metadata, requiredType: content.type });
          }
      } catch (err) {
          console.error("Failed to send tool message:", err);
          // Optional: Show error toast if send failed
      } finally {
          setIsSending(false);
      }
  };

  const handleAnswerDeepQuestion = async (msgId: string, text: string) => {
      if (onUpdateMessage) {
          try {
              await onUpdateMessage(msgId, { answered: true, answerText: text });
              triggerXpAnimation(30);
          } catch (e) {
              console.error("Failed to answer deep question:", e);
          }
      }
  };

  const handleChallengeAction = async (msgId: string, action: 'complete' | 'verify', mediaData?: string) => {
      if (!onUpdateMessage) return;
      try {
          if (action === 'complete') {
              const updates: any = { challengeStatus: 'completed' };
              if (mediaData) {
                  // Store the proof in the generic 'proof' field
                  updates.proof = mediaData; 
              }
              await onUpdateMessage(msgId, updates);
          } else if (action === 'verify') {
              await onUpdateMessage(msgId, { challengeStatus: 'verified' });
              triggerXpAnimation(30);
          }
      } catch (e) {
          console.error("Failed to update challenge action:", e);
      }
  };

  const handleImageUpload = (msgId: string) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e: any) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => {
              handleChallengeAction(msgId, 'complete', reader.result as string);
          };
      };
      input.click();
  };

  const handleAudioUpload = (msgId?: string) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'audio/*';
      input.onchange = (e: any) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = async () => {
              const audioData = reader.result as string;
              if (msgId) {
                await handleChallengeAction(msgId, 'complete', audioData);
              } else {
                setIsProcessingAudio(true);
                const result = await onSendMessage(audioData, 'audio');
                if (typeof result === 'number' && result > 0) {
                  triggerXpAnimation(result);
                }
                setIsProcessingAudio(false);
                setActionMenuOpen(false);
              }
              setRecordingError(false);
          };
      };
      input.click();
  };

  const startRecording = async (challengeId?: string) => {
      if (chatLevel < 1) { 
          alert("Sprachnachrichten sind erst ab Level 2 verfügbar."); 
          return; 
      }

      if (!navigator.mediaDevices) {
          setRecordingError(true);
          alert("Fehler: navigator.mediaDevices ist nicht verfügbar. Dies passiert oft, wenn die Seite nicht über eine sichere Verbindung (HTTPS) oder localhost aufgerufen wird. Ein Datei-Upload wurde als Fallback aktiviert.");
          return;
      }

      if (typeof MediaRecorder === 'undefined') {
          setRecordingError(true);
          alert("Ihr Browser unterstützt MediaRecorder nicht. Bitte verwenden Sie eine aktuelle Version von Chrome, Firefox oder Safari (ab 14.1). Ein Datei-Upload wurde als Fallback aktiviert.");
          return;
      }

      try {
          setRecordingError(false);
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          
          // Suche nach unterstütztem Format
          const types = ['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/wav', ''];
          let supportedType = '';
          for (const type of types) {
              if (type === '' || MediaRecorder.isTypeSupported(type)) {
                  supportedType = type;
                  break;
              }
          }

          const mediaRecorder = new MediaRecorder(stream, supportedType ? { mimeType: supportedType } : {});
          // Store properties directly on the instance
          (mediaRecorder as any)._challengeId = challengeId || null;
          (mediaRecorder as any)._cancelled = false;
          
          mediaRecorderRef.current = mediaRecorder;
          audioChunksRef.current = [];
          
          mediaRecorder.ondataavailable = (e) => {
              if (e.data && e.data.size > 0) {
                  audioChunksRef.current.push(e.data);
              }
          };

          mediaRecorder.onstop = async () => {
              const targetChallengeId = (mediaRecorder as any)._challengeId;
              const isCancelled = (mediaRecorder as any)._cancelled;
              
              if (isCancelled) {
                  stream.getTracks().forEach(t => t.stop());
                  return;
              }

              if (audioChunksRef.current.length === 0) {
                  alert("Es wurden keine Audiodaten aufgenommen.");
                  stream.getTracks().forEach(t => t.stop());
                  return;
              }
              
              const mimeType = mediaRecorder.mimeType || 'audio/webm';
              const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
              
              if (audioBlob.size < 100) {
                  stream.getTracks().forEach(t => t.stop());
                  return;
              }

              setIsProcessingAudio(true);
              const reader = new FileReader();
              reader.readAsDataURL(audioBlob);
              reader.onloadend = async () => {
                  const audioData = reader.result as string;

                  try {
                      if (targetChallengeId) {
                          // IT'S A CHALLENGE PROOF: Update existing message
                          await handleChallengeAction(targetChallengeId, 'complete', audioData);
                      } else {
                          // IT'S A NORMAL VOICE MESSAGE: Send as new message
                          const result = await onSendMessage(audioData, 'audio');
                          if (typeof result === 'number' && result > 0) {
                            triggerXpAnimation(result);
                          }
                      }
                  } catch (err) {
                      console.error("Error processing recording:", err);
                      alert("Fehler beim Senden der Sprachnachricht.");
                  } finally {
                      setIsProcessingAudio(false);
                  }
              };
              stream.getTracks().forEach(t => t.stop());
          };

          mediaRecorder.start();
          setIsRecording(true);
          setRecordingTime(0);
          setActionMenuOpen(false);
          recordingIntervalRef.current = setInterval(() => {
              setRecordingTime(p => {
                  if (p >= 29) {
                      stopRecording(false);
                      return 30;
                  }
                  return p + 1;
              });
          }, 1000);
      } catch (err: any) { 
          console.error("Detailed Mic Error:", err);
          setRecordingError(true);
          alert(`Mikrofon-Fehler: ${err.name}\n${err.message}\nEin Datei-Upload wurde als Fallback aktiviert.`);
      }
  };

  const stopRecording = (cancelled = false) => {
      if (mediaRecorderRef.current) {
          (mediaRecorderRef.current as any)._cancelled = cancelled;
          if (mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
          }
          setIsRecording(false);
          if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
      }
  };

  const handleOpenDeepQModal = async () => {
      if (chatLevel < 2) { // Level 3 index
          alert("Deep Questions sind erst ab Level 3 verfügbar.");
          return;
      }
      setLoadingDeepQ(true); setActionMenuOpen(false);
      const opts = await generateDeepQuestionOptions(currentUser, partner);
      setDeepQuestionOptions(opts); setLoadingDeepQ(false);
  };

  const handleOpenChallengeModal = async () => {
      if (chatLevel < 3) { // Level 4 index
          alert("Challenges sind erst ab Level 4 verfügbar.");
          return;
      }
      setLoadingChallenge(true); setActionMenuOpen(false);
      const opts = await generateChallengeOptions(currentUser, partner);
      setChallengeOptions(opts); setLoadingChallenge(false);
  };

  const renderMessageContent = (msg: Message, isMe: boolean) => {
      switch(msg.type) {
          case 'audio': return <AudioMessage msg={msg} isMe={isMe} />;
          case 'deep_question': return <DeepQuestionMessage msg={msg} isMe={isMe} onAnswer={(t) => handleAnswerDeepQuestion(msg.id, t)} onSkip={() => onUpdateMessage?.(msg.id, { skipped: true })} />;
          case 'challenge':
              return (
                  <ChallengeMessage 
                    msg={msg} 
                    isMe={isMe} 
                    onComplete={(data) => handleChallengeAction(msg.id, 'complete', data)}
                    onVerify={() => handleChallengeAction(msg.id, 'verify')}
                    onUploadImage={() => handleImageUpload(msg.id)}
                    onUploadAudio={() => handleAudioUpload(msg.id)}
                    onStartAudio={() => startRecording(msg.id)}
                    showErrorFallback={recordingError}
                  />
              );
          default: return msg.text;
      }
  };

  const currentXp = chatXp;
  const currentLevel = chatLevel;
  const status = partner.isLowEnergyMode ? { text: "Ruhemodus", color: "text-rose-400", dot: "bg-rose-500" } : (partner.lastSeen && (Date.now() - partner.lastSeen < 35000) ? { text: "Online", color: "text-emerald-400", dot: "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" } : { text: "Offline", color: "text-stone-600", dot: "bg-stone-700" });
  
  const thresholds = [0, 100, 250, 450, 700];
  const nextThreshold = currentLevel >= 4 ? 700 : thresholds[currentLevel + 1];
  const prevThreshold = thresholds[currentLevel];
  const levelProgress = currentLevel >= 4 ? 100 : Math.min(100, Math.max(0, ((currentXp - prevThreshold) / (nextThreshold - prevThreshold)) * 100));

  const getBlurClass = (level: number) => {
      switch(level) {
          case 0: return 'blur-[25px] opacity-50';
          case 1: return 'blur-[18px] opacity-60';
          case 2: return 'blur-[10px] opacity-80';
          case 3: return 'blur-[4px] opacity-90';
          default: return 'blur-0 opacity-100';
      }
  };

  return (
    <div className="flex flex-col h-full bg-stone-950 animate-fade-in relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-64 h-64 bg-rose-500/5 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-0 w-64 h-64 bg-emerald-500/5 blur-[100px] rounded-full pointer-events-none" />

      {xpNotification && (
          <div className="absolute top-24 left-1/2 -translate-x-1/2 z-50 animate-bounce-slow">
              <div className="bg-stone-900/90 backdrop-blur-xl border border-amber-500/40 px-6 py-2.5 rounded-[2rem] flex items-center gap-3 shadow-2xl">
                  <div className="p-1 bg-amber-500 rounded-lg"><Sparkles size={14} className="text-white" /></div>
                  <span className="text-amber-100 font-black uppercase tracking-widest text-xs">+{xpNotification.amount} XP</span>
              </div>
          </div>
      )}

      <div className="h-24 border-b border-white/5 flex items-center justify-between px-6 bg-stone-950/60 backdrop-blur-2xl sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2.5 -ml-2 text-stone-400 hover:text-white bg-stone-900/50 rounded-2xl border border-white/5 active:scale-90 transition-all"><ArrowLeft size={20} /></button>
          <div 
            onClick={() => onViewProfile && onViewProfile(partner.id)}
            className="relative group cursor-pointer"
          >
            <div className="w-12 h-12 rounded-[1.25rem] overflow-hidden border-2 border-white/10 bg-stone-800 shadow-xl group-hover:scale-105 transition-transform">
                {(partner.images || []).length > 0 ? (
                    <img src={partner.images[0]} alt="Partner" className={`w-full h-full object-cover transition-all duration-1000 ${getBlurClass(currentLevel)}`} />
                ) : (
                    <div className="w-full h-full opacity-30" style={{ background: generateAvatarGradient(partner.name || 'User') }} />
                )}
            </div>
            <span className={`absolute -bottom-1 -right-1 w-4 h-4 border-[3px] border-stone-950 rounded-full ${status.dot}`}></span>
          </div>
          <div 
            onClick={() => onViewProfile && onViewProfile(partner.id)}
            className="cursor-pointer group"
          >
            <h3 className={`font-black text-white text-base tracking-tight transition-all duration-700 group-hover:text-rose-400 ${currentLevel === 0 ? 'blur-[6px] opacity-20 select-none' : currentLevel === 1 ? 'blur-[3px] opacity-50 select-none' : currentLevel === 2 ? 'blur-[1px] opacity-80' : ''}`}>
                {(() => {
                    if (currentLevel >= 2) return partner.name;
                    const seed = partner.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
                    let chars = partner.name.split('');
                    if (chars.length < 5) chars.push(['✧', '✦', '✶', '﹡'][seed % 4]);
                    for (let i = chars.length - 1; i > 0; i--) {
                        const j = (seed + i) % (i + 1);
                        [chars[i], chars[j]] = [chars[j], chars[i]];
                    }
                    return chars.join('');
                })()}
            </h3>
            <span className={`text-[9px] font-black uppercase tracking-widest ${status.color}`}>{status.text}</span>
          </div>
        </div>

        <button 
            onClick={() => setSafetyMenuOpen(true)}
            className="w-10 h-10 rounded-2xl bg-rose-500/5 border border-rose-500/20 flex items-center justify-center text-rose-500/50 hover:text-rose-500 hover:bg-rose-500/10 transition-all active:scale-90"
            title="Sicherheits-Optionen"
        >
            <ShieldAlert size={20} />
        </button>

        <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2.5">
                <div className="flex flex-col items-end">
                    <span className="text-[9px] text-stone-500 uppercase tracking-[0.2em] font-black">Level {currentLevel + 1}</span>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-stone-900 border border-white/10 flex items-center justify-center group">
                    <Zap size={18} className={`${currentXp > 0 ? 'text-amber-400 fill-amber-400 animate-pulse' : 'text-stone-700'}`} />
                </div>
            </div>
            <div className="w-32 h-1 bg-stone-900 rounded-full overflow-hidden border border-white/5">
                <div className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-1000" style={{ width: `${levelProgress}%` }} />
            </div>
        </div>
      </div>

      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-6 py-8 space-y-8 custom-scrollbar relative z-10">
        <div className="text-center mb-8 opacity-40"><p className="text-[9px] text-stone-500 uppercase tracking-[0.4em] font-black">Reveal Secure Chat</p></div>
        
        {hasMoreMessages && (
            <div className="flex justify-center py-4">
                <button onClick={handleLoadMore} className="px-6 py-2.5 bg-stone-900 border border-white/5 rounded-[2rem] text-stone-500 text-[9px] font-black uppercase tracking-widest hover:text-white hover:bg-stone-800 transition-all shadow-xl">
                    Ältere Nachrichten laden
                </button>
            </div>
        )}

        {visibleMessages.map((msg) => (
          <MessageItem 
            key={msg.id}
            msg={msg}
            isMe={msg.senderId === currentUser.id}
            onAnswer={(t: string) => handleAnswerDeepQuestion(msg.id, t)}
            onSkip={() => onUpdateMessage?.(msg.id, { skipped: true })}
            onChallengeAction={(data: any) => handleChallengeAction(msg.id, 'complete', data)}
            onUploadImage={() => handleImageUpload(msg.id)}
            onUploadAudio={() => handleAudioUpload(msg.id)}
            onStartAudio={() => startRecording(msg.id)}
            recordingError={recordingError}
          />
        ))}
        
        {isPartnerTyping && (
            <div className="flex justify-start animate-fade-in">
                <div className="bg-stone-900/40 border border-white/5 rounded-2xl px-4 py-3 flex gap-1.5 items-center">
                    <div className="w-1 h-1 rounded-full bg-rose-500/60 animate-bounce [animation-delay:-0.3s]" />
                    <div className="w-1 h-1 rounded-full bg-rose-500/60 animate-bounce [animation-delay:-0.15s]" />
                    <div className="w-1 h-1 rounded-full bg-rose-500/60 animate-bounce" />
                </div>
            </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <div className="p-6 bg-stone-950 border-t border-white/5 relative z-40">
        <div className={`flex items-center gap-3 bg-stone-900 border border-white/10 rounded-[2.5rem] p-2.5 transition-all ${isRecording ? 'ring-4 ring-rose-500/20 border-rose-500/40' : ''} ${isProcessingAudio ? 'opacity-50 pointer-events-none' : ''}`}>
            <button onClick={() => setActionMenuOpen(!actionMenuOpen)} className={`p-3 rounded-full transition-all ${actionMenuOpen ? 'bg-rose-500 text-white rotate-45 shadow-lg' : 'bg-stone-800 text-stone-400'}`}><Plus size={22} strokeWidth={3} /></button>
            {isRecording ? (
                <div className="flex-1 flex flex-col px-4 gap-1">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={`w-2.5 h-2.5 rounded-full bg-rose-500 ${recordingTime < 30 ? 'animate-ping' : ''}`}/>
                            <span className={`text-sm font-black font-mono ${recordingTime > 25 ? 'text-rose-400 animate-pulse' : 'text-rose-100'}`}>
                                {recordingTime}s <span className="text-[10px] text-stone-500 opacity-60">/ 30s</span>
                            </span>
                        </div>
                        <div className="flex items-center gap-4">
                            <button onClick={() => stopRecording(true)} className="text-[10px] font-black uppercase text-stone-500 hover:text-stone-300 transition-colors">Cancel</button>
                            <button onClick={() => stopRecording(false)} className="p-3 bg-rose-500 text-white rounded-2xl hover:bg-rose-400 transition-all shadow-lg shadow-rose-500/20 active:scale-95">
                                <Square size={18} fill="currentColor" />
                            </button>
                        </div>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full h-1 bg-stone-800 rounded-full overflow-hidden">
                        <div 
                            className={`h-full transition-all duration-1000 ease-linear ${recordingTime > 25 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                            style={{ width: `${(recordingTime / 30) * 100}%` }}
                        />
                    </div>
                </div>
            ) : isProcessingAudio ? (
                <div className="flex-1 flex items-center gap-3 px-4 py-3">
                    <Loader size={16} className="animate-spin text-rose-500" />
                    <span className="text-xs font-bold text-stone-500 uppercase tracking-widest animate-pulse">Verarbeite Audio...</span>
                </div>
            ) : <input type="text" value={inputValue} onChange={(e) => handleInputChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder={isSending ? "Sende..." : "Deine Nachricht..."} disabled={isSending} className="flex-1 bg-transparent border-none outline-none text-stone-100 px-2 py-3 text-sm font-medium" onClick={() => setActionMenuOpen(false)} />}
            {!isRecording && !isProcessingAudio && <button onClick={handleSend} disabled={!inputValue.trim() || isSending} className={`p-3.5 rounded-2xl transition-all ${inputValue.trim() && !isSending ? 'bg-rose-500 text-white shadow-lg active:scale-90' : 'bg-stone-800 text-stone-600 opacity-50 cursor-not-allowed'}`}><Send size={20} strokeWidth={3} /></button>}
        </div>

        {actionMenuOpen && (
            <div className="absolute bottom-24 left-6 z-50 bg-stone-900 border border-white/10 rounded-[2.5rem] shadow-2xl p-3 min-w-[240px] animate-slide-up flex flex-col gap-2 backdrop-blur-2xl">
                <div className="px-4 py-2 mb-1 border-b border-white/5"><span className="text-[9px] font-black text-stone-500 uppercase tracking-[0.2em]">Dating Tools</span></div>
                {[
                    { icon: Mic, label: "Voice", color: "text-rose-400", bg: "bg-rose-500/10", xp: "+10 XP", action: () => startRecording() },
                    { icon: BrainCircuit, label: "Deep Question", color: "text-amber-400", bg: "bg-amber-500/10", xp: "+20 XP", action: handleOpenDeepQModal },
                    { icon: Gamepad2, label: "Challenge", color: "text-purple-400", bg: "bg-purple-500/10", xp: "+30 XP", action: handleOpenChallengeModal }
                ].map((item, i) => (
                    <button key={i} onClick={item.action} className="flex items-center justify-between p-4 hover:bg-stone-800 rounded-3xl transition-all group">
                        <div className="flex items-center gap-4"><div className={`p-2.5 ${item.bg} ${item.color} rounded-xl group-hover:scale-110 transition-all`}><item.icon size={20} strokeWidth={2.5}/></div><span className="text-stone-200 text-xs font-black uppercase tracking-widest">{item.label}</span></div>
                        <span className="text-[9px] font-black text-stone-500 group-hover:text-amber-400">{item.xp}</span>
                    </button>
                ))}
                
                {recordingError && (
                    <button onClick={() => handleAudioUpload()} className="flex items-center justify-between p-4 hover:bg-stone-800 rounded-3xl transition-all group border-t border-white/5 mt-1">
                        <div className="flex items-center gap-4"><div className="p-2.5 bg-rose-500/20 text-rose-300 rounded-xl group-hover:scale-110 transition-all"><Upload size={20} strokeWidth={2.5}/></div><span className="text-stone-200 text-xs font-black uppercase tracking-widest">Voice Upload</span></div>
                        <span className="text-[9px] font-black text-rose-500 uppercase italic">Fallback</span>
                    </button>
                )}
            </div>
        )}
      </div>

      {(deepQuestionOptions || loadingDeepQ || challengeOptions || loadingChallenge) && (
          <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 animate-fade-in">
              <div className="w-full max-w-md bg-stone-950 border border-white/10 rounded-[3rem] shadow-2xl overflow-hidden animate-scale-up">
                  <div className="p-8 border-b border-white/5 flex justify-between items-start">
                      <div>
                          <h3 className="text-xl font-black text-white uppercase tracking-tighter">{(deepQuestionOptions || loadingDeepQ) ? 'Deep Question' : 'Challenge'}</h3>
                          <p className="text-[10px] text-stone-500 font-bold uppercase tracking-widest mt-1">Wähle weise für mehr Tiefe</p>
                      </div>
                      <button onClick={() => { setDeepQuestionOptions(null); setChallengeOptions(null); }} className="p-2 bg-stone-900 rounded-full text-stone-500 hover:text-white border border-white/5"><X size={20}/></button>
                  </div>
                  <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
                      {(loadingDeepQ || loadingChallenge) ? <div className="flex flex-col items-center py-10 gap-3"><Loader size={30} className="animate-spin text-amber-400" /><p className="text-stone-500 text-sm animate-pulse">Magie geschieht...</p></div> : (deepQuestionOptions || challengeOptions)?.map((opt, i) => (
                          <button key={i} onClick={() => handleSendToolMessage(opt, deepQuestionOptions ? 'deep_question' : 'challenge')} className="w-full text-left p-6 rounded-3xl bg-stone-900 border border-white/5 hover:border-amber-500/40 hover:bg-amber-500/5 group transition-all shadow-xl">
                              <p className="text-stone-200 font-serif italic text-lg leading-relaxed group-hover:text-white">
                                  {typeof opt === 'string' ? `"${opt}"` : `"${opt.text}"`}
                              </p>
                              {typeof opt !== 'string' && (
                                  <div className="flex items-center gap-2 mt-3 opacity-40 group-hover:opacity-100 transition-opacity">
                                      {opt.type === 'image' && <Camera size={12} className="text-rose-400" />}
                                      {opt.type === 'audio' && <Mic size={12} className="text-rose-400" />}
                                      {opt.type === 'text' && <Send size={12} className="text-rose-400" />}
                                      <span className="text-[9px] font-black uppercase tracking-widest text-stone-500 group-hover:text-rose-200">
                                          {opt.type === 'image' ? 'Foto-Beweis' : opt.type === 'audio' ? 'Sprach-Beweis' : 'Text-Antwort'}
                                      </span>
                                  </div>
                              )}
                          </button>
                      ))}
                  </div>
              </div>
          </div>
      )}

      {safetyMenuOpen && (
          <div className="fixed inset-0 z-[110] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-6 animate-fade-in">
              <div className="w-full max-w-sm bg-stone-950 border border-white/5 rounded-[3rem] shadow-2xl overflow-hidden animate-scale-up">
                  <div className="p-10 flex flex-col items-center text-center">
                      <div className="w-20 h-20 bg-rose-500/10 rounded-[2rem] flex items-center justify-center text-rose-500 mb-8 border border-rose-500/20 animate-pulse">
                          <ShieldAlert size={40} />
                      </div>
                      <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-4">Sicherheits-Check</h3>
                      <p className="text-stone-400 text-sm leading-relaxed mb-10 font-medium">Fühlst du dich unwohl? Du kannst die Verbindung zu diesem Profil sofort trennen.</p>
                      
                      <div className="w-full space-y-4">
                          <button 
                            onClick={() => {
                                const subject = encodeURIComponent(`Meldung: User ID ${partner.id}`);
                                const body = encodeURIComponent(`Hallo Reveal Team,\n\nich möchte einen Vorfall melden (User ID: ${partner.id}).\n\nGrund der Meldung:\n[Bitte hier beschreiben]\n\nHinweis: Da Reveal Ende-zu-Ende verschlüsselt ist, hat das Team keinen Zugriff auf meine privaten Chats. Falls diese Meldung den Chat-Inhalt betrifft, hänge ich dieser E-Mail Screenshots als Beweis an.`);
                                window.location.href = `mailto:reveal@tutanota.de?subject=${subject}&body=${body}`;
                                setSafetyMenuOpen(false);
                            }}
                            className="w-full py-5 bg-rose-600 hover:bg-rose-500 text-white rounded-[2rem] font-black uppercase tracking-[0.2em] text-xs transition-all shadow-xl shadow-rose-900/40 flex items-center justify-center gap-3"
                          >
                             <Mail size={18} /> Problem melden
                          </button>
                          <button 
                            onClick={() => setSafetyMenuOpen(false)}
                            className="w-full py-4 text-stone-600 text-[10px] font-black uppercase tracking-[0.3em] hover:text-white transition-colors"
                          >
                             Abbrechen
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};