import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Message } from '../../../types';
import { BrainCircuit } from 'lucide-react';

export const DeepQuestionMessage: React.FC<{ msg: Message; isMe: boolean; onAnswer: (text: string) => void; onSkip: () => void; }> = ({ msg, isMe, onAnswer, onSkip }) => {
    const { t } = useTranslation();
    const [answerText, setAnswerText] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isAnswered = msg.metadata?.answered || msg.metadata?.skipped;
    const answer = msg.metadata?.answerText;

    return (
        <div className="min-w-[260px] space-y-4">
            <div className="flex items-center gap-2 mb-1">
                <div className="p-1.5 bg-amber-500/20 rounded-lg text-amber-400 shadow-inner"><BrainCircuit size={14} strokeWidth={2.5} /></div>
                <span className="text-[10px] font-black text-amber-200 uppercase tracking-[0.2em]">{t('chat.deepQuestion.badge')}</span>
            </div>
            <p className="font-serif italic text-lg leading-relaxed text-stone-100">"{msg.text}"</p>
            {answer && (
                <div className="p-4 bg-stone-900/80 rounded-2xl border border-emerald-500/20 shadow-inner relative overflow-hidden">
                    <span className="block text-[9px] text-emerald-400 font-black uppercase tracking-widest mb-2">{t('chat.deepQuestion.answer')}</span>
                    <p className="text-sm text-stone-200 font-medium">{answer}</p>
                </div>
            )}
            {!isMe && !isAnswered && (
                <div className="space-y-3 animate-fade-in pt-2">
                    <textarea value={answerText} onChange={(e) => setAnswerText(e.target.value)} placeholder={t('chat.deepQuestion.placeholder')} className="w-full bg-stone-900/50 border border-stone-800 rounded-2xl p-4 text-sm text-stone-200 outline-none h-24" />
                    <div className="flex gap-3">
                        <button onClick={onSkip} className="px-4 py-3 rounded-xl border border-stone-800 text-stone-500 text-[10px] font-black uppercase tracking-widest">{t('chat.deepQuestion.skip')}</button>
                        <button disabled={isSubmitting} onClick={async () => { setIsSubmitting(true); await onAnswer(answerText); setIsSubmitting(false); }} className="flex-1 py-3.5 bg-amber-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-amber-900/20">{t('chat.deepQuestion.submit')}</button>
                    </div>
                </div>
            )}
        </div>
    );
};
