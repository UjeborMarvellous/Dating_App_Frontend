import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '../../../types';
import { Play, Pause, Lock } from 'lucide-react';

export const AudioMessage: React.FC<{ msg: Message; isMe: boolean; disabled?: boolean }> = ({ msg, isMe, disabled }) => {
    const { t } = useTranslation();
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
                <span className={`text-[9px] font-black uppercase tracking-widest ${isMe ? 'text-rose-200/60' : 'text-stone-500'}`}>{disabled ? t('chat.audio.locked') : `${t('chat.audio.label')} • ${isPlaying ? t('chat.audio.playing') : t('chat.audio.ready')}`}</span>
            </div>
        </div>
    );
};
