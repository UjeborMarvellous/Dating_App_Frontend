import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '../../../types';
import { Play, Pause, Lock, Loader, AlertCircle } from 'lucide-react';
import { fetchMediaBlobUrl } from '../../../services/api/media';

type LoadState = 'loading' | 'ready' | 'error';

export const AudioMessage: React.FC<{ msg: Message; isMe: boolean; disabled?: boolean }> = ({ msg, isMe, disabled }) => {
    const { t } = useTranslation();
    const [isPlaying, setIsPlaying] = useState(false);
    const [src, setSrc] = useState<string | null>(null);
    const [loadState, setLoadState] = useState<LoadState>('loading');
    const audioRef = useRef<HTMLAudioElement | null>(null);

    // Resolve the playable source. Priority:
    //  1. metadata.localBlobUrl — our own optimistic send, no round-trip needed.
    //  2. a blob:/data: URL already sitting in msg.text (e.g. challenge proof / legacy).
    //  3. otherwise msg.text is an R2 storage key → fetch a Bearer-authed blob URL.
    useEffect(() => {
        let cancelled = false;
        let createdUrl: string | null = null;

        const localBlobUrl = msg.metadata?.localBlobUrl as string | undefined;
        const body = msg.text ?? '';

        if (localBlobUrl) {
            setSrc(localBlobUrl);
            setLoadState('ready');
            return;
        }
        if (body.startsWith('blob:') || body.startsWith('data:')) {
            setSrc(body);
            setLoadState('ready');
            return;
        }

        setLoadState('loading');
        fetchMediaBlobUrl(body)
            .then((url) => {
                if (cancelled) { URL.revokeObjectURL(url); return; }
                createdUrl = url;
                setSrc(url);
                setLoadState('ready');
            })
            .catch(() => { if (!cancelled) setLoadState('error'); });

        return () => {
            cancelled = true;
            // Only revoke URLs we created here — never the caller-owned localBlobUrl.
            if (createdUrl) URL.revokeObjectURL(createdUrl);
        };
    }, [msg.text, msg.metadata?.localBlobUrl]);

    useEffect(() => { return () => { if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; } }; }, []);

    const togglePlay = () => {
        if (disabled || !src) return;
        if (!audioRef.current) {
            const audio = document.createElement('audio');
            audio.src = src;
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

    const isLoading = !disabled && loadState === 'loading';
    const isError = !disabled && loadState === 'error';

    return (
        <div className={`flex items-center gap-4 min-w-[140px] ${disabled ? 'opacity-50' : ''}`}>
            <button onClick={togglePlay} disabled={isLoading || isError || !!disabled} className={`p-3 rounded-2xl transition-all shadow-lg ${disabled || isError ? 'bg-stone-800 text-stone-600' : (isMe ? 'bg-rose-500 text-white shadow-rose-500/20' : 'bg-stone-700 text-stone-200 shadow-black/20')}`}>
                {disabled ? <Lock size={18} /> : isLoading ? <Loader size={18} className="animate-spin" /> : isError ? <AlertCircle size={18} /> : (isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />)}
            </button>
            <div className="flex flex-col gap-1.5">
                <div className="h-5 flex items-center gap-1 opacity-80">
                    {[...Array(15)].map((_, i) => (
                        <div key={i} className={`w-1 rounded-full ${isMe ? 'bg-rose-200' : 'bg-stone-400'} ${isPlaying ? 'animate-pulse' : ''}`} style={{ height: `${20 + (Math.sin(i * 0.5) * 30 + 50)}%` }} />
                    ))}
                </div>
                <span className={`text-[9px] font-black uppercase tracking-widest ${isMe ? 'text-rose-200/60' : 'text-stone-500'}`}>
                    {disabled ? t('chat.audio.locked') : isLoading ? t('chat.audio.loading') : isError ? t('chat.audio.error') : `${t('chat.audio.label')} • ${isPlaying ? t('chat.audio.playing') : t('chat.audio.ready')}`}
                </span>
            </div>
        </div>
    );
};
