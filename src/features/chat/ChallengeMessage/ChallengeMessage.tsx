import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '../../../types';
import { Gamepad2, Eye, Sparkles, Loader, Camera, Mic, Send, Upload, ShieldCheck } from 'lucide-react';
import { AudioMessage } from '../AudioMessage/AudioMessage';

export const ChallengeMessage: React.FC<{
    msg: Message;
    isMe: boolean;
    onComplete: (data: string) => void;
    onVerify: () => void;
    onUploadImage: () => void;
    onUploadAudio: () => void;
    onStartAudio: () => void;
    showErrorFallback?: boolean;
}> = ({ msg, isMe, onComplete, onVerify, onUploadImage, onUploadAudio, onStartAudio, showErrorFallback }) => {
    const { t } = useTranslation();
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
                <span className="text-[10px] font-black text-purple-200 uppercase tracking-[0.2em]">{t('chat.challenge.badge')}</span>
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
                                    <span className="text-[8px] font-black text-white/60 uppercase tracking-widest">{t('chat.challenge.revealAfterVerify')}</span>
                                </div>
                            )}
                        </div>
                    ) : requiredType === 'audio' ? (
                        <div className={`p-4 rounded-2xl border transition-all ${isVerified ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-stone-900 border-stone-800 opacity-60'}`}>
                             {/* Fix: Pass proofData as msg.text for AudioMessage player */}
                             <AudioMessage msg={{ ...msg, text: proofData }} isMe={false} disabled={!isVerified} />
                             {!isVerified && <p className="text-[8px] font-black text-stone-500 uppercase tracking-widest mt-3 text-center">{t('chat.challenge.audioProofLocked')}</p>}
                        </div>
                    ) : (
                        <div className="p-4 bg-stone-900/80 rounded-2xl border border-purple-500/20 shadow-inner relative overflow-hidden">
                            <span className="block text-[9px] text-purple-400 font-black uppercase tracking-widest mb-2">{t('chat.challenge.proofTextLabel')}</span>
                            <p className={`text-sm text-stone-200 leading-relaxed transition-all duration-700 ${isVerified ? 'blur-0' : 'blur-md select-none opacity-40'}`}>
                                {proofData}
                            </p>
                            {!isVerified && <div className="absolute inset-0 flex items-center justify-center bg-black/10 backdrop-blur-[2px]"><span className="text-[8px] font-black text-white/40 uppercase tracking-widest">{t('chat.challenge.revealing')}</span></div>}
                        </div>
                    )}
                </div>
            )}

            <div className="bg-stone-900/60 p-3 rounded-2xl border border-white/5 shadow-inner">
                {status === 'verified' && <div className="text-emerald-400 text-xs font-black text-center py-1 flex items-center justify-center gap-2 animate-fade-in"><Sparkles size={14}/> {t('chat.challenge.done')}</div>}

                {status === 'pending' && (isMe ? (
                    <div className="text-center py-2 text-[10px] text-stone-500 font-bold uppercase tracking-widest animate-pulse">{t('chat.challenge.waitingPartner')}</div>
                ) : (
                    <div className="space-y-3">
                        {requiredType === 'text' && (
                            <textarea
                                value={textAnswer}
                                onChange={(e) => setTextAnswer(e.target.value)}
                                placeholder={t('chat.challenge.answerPlaceholder')}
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
                            {requiredType === 'image' ? t('chat.challenge.uploadPhoto') : requiredType === 'audio' ? t('chat.challenge.recordAudio') : t('chat.challenge.sendAnswer')}
                        </button>

                        {requiredType === 'audio' && showErrorFallback && !isSubmitting && (
                            <button
                                onClick={() => handleAction(onUploadAudio)}
                                className="w-full py-2.5 border border-purple-500/20 text-purple-300/70 text-[8px] font-black uppercase tracking-[0.15em] rounded-xl hover:bg-purple-500/5 hover:text-purple-200 transition-all flex items-center justify-center gap-2"
                            >
                                <Upload size={12} /> {t('chat.challenge.uploadFile')}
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
                        {isSubmitting ? t('chat.challenge.processing') : t('chat.challenge.verify')}
                    </button>
                ) : (
                    <div className="text-center py-2 text-[10px] text-purple-300 font-bold uppercase tracking-widest italic animate-pulse">{t('chat.challenge.waitingVerification')}</div>
                ))}
            </div>
        </div>
    );
};
