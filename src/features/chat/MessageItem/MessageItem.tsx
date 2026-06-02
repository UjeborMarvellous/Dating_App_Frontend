import React from 'react';
import { AudioMessage } from '../AudioMessage/AudioMessage';
import { ImageMessage } from '../ImageMessage/ImageMessage';
import { DeepQuestionMessage } from '../DeepQuestionMessage/DeepQuestionMessage';
import { ChallengeMessage } from '../ChallengeMessage/ChallengeMessage';

const MemoizedAudioMessage = React.memo(AudioMessage);
const MemoizedImageMessage = React.memo(ImageMessage);
const MemoizedDeepQuestionMessage = React.memo(DeepQuestionMessage);

// Optimized Message Item Component
export const MessageItem = React.memo(({ msg, isMe, onAnswer, onSkip, onChallengeAction, onUploadImage, onUploadAudio, onStartAudio, recordingError }: any) => {
    const isAutoReply = msg.type === 'system' && msg.metadata?.isAutoReply;

    const renderContent = () => {
        switch(msg.type) {
            case 'audio': return <MemoizedAudioMessage msg={msg} isMe={isMe} />;
            case 'image': return <MemoizedImageMessage msg={msg} isMe={isMe} />;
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
