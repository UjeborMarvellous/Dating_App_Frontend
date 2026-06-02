import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '../../../types';
import { Loader, AlertCircle } from 'lucide-react';
import { fetchMediaBlobUrl } from '../../../services/api/media';

type LoadState = 'loading' | 'ready' | 'error';

export const ImageMessage: React.FC<{ msg: Message; isMe: boolean }> = ({ msg }) => {
    const { t } = useTranslation();
    const [src, setSrc] = useState<string | null>(null);
    const [loadState, setLoadState] = useState<LoadState>('loading');

    // Mirrors AudioMessage: prefer our own optimistic blob URL, then any blob:/data: already in
    // msg.text, otherwise treat msg.text as an R2 storage key and fetch a Bearer-authed blob URL.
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
            if (createdUrl) URL.revokeObjectURL(createdUrl);
        };
    }, [msg.text, msg.metadata?.localBlobUrl]);

    if (loadState === 'loading') {
        return (
            <div className="flex items-center justify-center w-48 h-48 rounded-2xl bg-stone-900/60 border border-white/5">
                <Loader size={24} className="animate-spin text-stone-500" />
            </div>
        );
    }
    if (loadState === 'error' || !src) {
        return (
            <div className="flex flex-col items-center justify-center gap-2 w-48 h-48 rounded-2xl bg-stone-900/60 border border-white/5 text-stone-600">
                <AlertCircle size={24} />
                <span className="text-[9px] font-black uppercase tracking-widest">{t('chat.image.error')}</span>
            </div>
        );
    }
    return (
        <img
            src={src}
            alt={t('chat.image.label')}
            className="rounded-2xl max-w-[15rem] max-h-[20rem] object-cover border border-white/10 shadow-lg"
        />
    );
};
