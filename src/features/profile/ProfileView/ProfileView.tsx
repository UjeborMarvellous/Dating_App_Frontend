import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Edit2, Settings, User as LucideUser, X, Check, Battery, Coffee, Camera, Gamepad2, MapPin, Info } from 'lucide-react';
import { generateAvatarGradient } from '../../../utils/imageUtils';
import { ProfileViewProps } from '../../../types';
import { ImageCropper } from '../ImageCropper/ImageCropper';
import { RevealGuide } from '../RevealGuide/RevealGuide';
import { Tooltip } from '../../../components';

export const ProfileView: React.FC<ProfileViewProps> = ({ profile, onUpdateProfile, onOpenSettings }) => {
  const { t } = useTranslation();
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const [tempBio, setTempBio] = useState(profile.bio || '');
  const [tempFacts, setTempFacts] = useState({ fact1: '', fact2: '', fact3: '' });

  const toggleLowEnergyMode = () => {
    onUpdateProfile({ isLowEnergyMode: !profile.isLowEnergyMode });
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setPreviewImage(reader.result as string);
        // Reset input value so the same file can be selected again if needed
        e.target.value = '';
      };
      reader.onerror = (error) => {
        console.error('FileReader Error: ', error);
      };
      reader.readAsDataURL(file);
    }
  };

  const startEditing = (sectionId: string) => {
    setEditingSection(sectionId);
    if (sectionId === 'bio') {
      setTempBio(profile.bio || '');
    }
    if (sectionId === 'fun_facts') {
      setTempFacts({
        fact1: profile.revealBits?.fact1 || '',
        fact2: profile.revealBits?.fact2 || '',
        fact3: profile.revealBits?.fact3 || '',
      });
    }
  };

  const cancelEditing = () => {
    setEditingSection(null);
  };

  const saveEditing = (sectionId: string) => {
    if (sectionId === 'bio') {
      onUpdateProfile({
        bio: tempBio,
        onboardingAnswers: { ...profile.onboardingAnswers, bio: tempBio },
      });
    }
    if (sectionId === 'fun_facts') {
      onUpdateProfile({
        revealBits: tempFacts,
        onboardingAnswers: {
          ...profile.onboardingAnswers,
          fact_1: tempFacts.fact1,
          fact_2: tempFacts.fact2,
          fact_3: tempFacts.fact3,
        },
      });
    }
    setEditingSection(null);
  };

  const facts = [
    { id: 'fact1' as const, label: t('profile.facts.comfortFood'), icon: <Coffee size={14} />, val: profile.revealBits?.fact1, temp: tempFacts.fact1, lvl: 2 },
    { id: 'fact2' as const, label: t('profile.facts.freeSunday'), icon: <Gamepad2 size={14} />, val: profile.revealBits?.fact2, temp: tempFacts.fact2, lvl: 3 },
    { id: 'fact3' as const, label: t('profile.facts.dreamTrip'), icon: <MapPin size={14} />, val: profile.revealBits?.fact3, temp: tempFacts.fact3, lvl: 4 },
  ];

  return (
    <div className="h-full bg-stone-950 text-stone-100 overflow-y-auto pb-32 scroll-smooth">
      {/* Header Bereich */}
      <div className="relative h-80 bg-stone-900 overflow-hidden">
        <div
          className="absolute inset-0 opacity-40"
          style={{ background: 'radial-gradient(circle at top right, #fb7185, transparent 70%), radial-gradient(circle at bottom left, #10b981, transparent 70%)' }}
        />
        <div className="absolute inset-0 bg-stone-950/40 backdrop-blur-md" />

        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-stone-950 via-stone-950/80 to-transparent z-0" />

        {previewImage && (
          <ImageCropper
            image={previewImage}
            onClose={() => setPreviewImage(null)}
            onSave={(cropped) => {
              onUpdateProfile({ images: [cropped] });
              setPreviewImage(null);
            }}
          />
        )}

        <div className="max-w-2xl mx-auto px-6 pt-20 relative z-10">
          <div className="flex justify-between items-start mb-8">
            <h1 className="text-3xl font-black text-white uppercase tracking-tighter">{t('profile.title')}</h1>
            <button
              onClick={onOpenSettings}
              className="p-3 text-stone-200 hover:text-white bg-stone-800/40 hover:bg-rose-500/20 backdrop-blur-xl rounded-2xl border border-white/10 transition-all active:scale-90 shadow-xl"
            >
              <Settings size={22} />
            </button>
          </div>

          <div className="flex items-center gap-6">
            <div
              onClick={handleImageClick}
              className="w-24 h-24 rounded-[2rem] border-2 border-white/10 flex items-center justify-center text-stone-500 overflow-hidden shadow-2xl cursor-pointer bg-stone-800 relative group transition-all hover:scale-105 hover:rotate-2"
            >
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
              <div className="absolute inset-0 bg-rose-500/40 backdrop-blur-sm items-center justify-center hidden group-hover:flex transition-all z-10">
                <Camera size={24} className="text-white animate-bounce" />
              </div>
              {profile.images && profile.images.length > 0 ? (
                <img
                  src={profile.images[0]}
                  alt="Me"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    if (parent) {
                      parent.style.background = generateAvatarGradient(profile.name || 'User');
                    }
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center" style={{ background: generateAvatarGradient(profile.name || 'User') }}>
                  <LucideUser size={40} className="text-white/50" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-black text-white tracking-tight">{profile.name || 'Anonym'}</h2>
              <p className="text-rose-400 font-bold text-sm tracking-wide">{profile.age ? t('profile.ageYears', { age: profile.age }) : t('profile.ageHidden')}</p>
              {profile.isLowEnergyMode && (
                <div className="mt-3 px-3 py-1 bg-rose-500/20 backdrop-blur-md border border-rose-500/30 rounded-full inline-flex items-center gap-2 shadow-lg shadow-rose-500/10">
                  <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="text-[10px] text-rose-100 uppercase tracking-widest font-black">{t('profile.quietModeActive')}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inhaltsbereich */}
      <div className="max-w-2xl mx-auto px-6 -mt-14 pb-12 space-y-8 relative z-10">
        {/* Über mich */}
        <div className="bg-gradient-to-br from-stone-900 to-stone-950 border border-stone-800/80 rounded-[2.5rem] p-6 shadow-2xl relative overflow-hidden group transition-all duration-500 flex flex-col items-center">
          <div className="absolute top-0 right-0 p-12 bg-rose-500/5 blur-[80px] rounded-full -mr-16 -mt-16 pointer-events-none transition-all group-hover:bg-rose-500/10" />

          <div className="flex justify-between items-center w-full mb-3 relative z-10">
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 bg-rose-500 rounded-full shadow-[0_0_10px_rgba(244,63,94,0.4)]" />
              <h3 className="text-stone-400 text-[9px] font-black uppercase tracking-[0.2em]">{t('profile.about')}</h3>
            </div>
            {editingSection === 'bio' ? (
              <div className="flex gap-2">
                <button onClick={() => saveEditing('bio')} className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg hover:bg-emerald-500/30 transition-all shadow-lg">
                  <Check size={14} strokeWidth={3} />
                </button>
                <button onClick={cancelEditing} className="p-1.5 bg-stone-800 text-stone-400 rounded-lg hover:bg-stone-700 transition-all">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button onClick={() => startEditing('bio')} className="p-2 bg-stone-800/50 text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all shadow-sm">
                <Edit2 size={12} />
              </button>
            )}
          </div>

          <div className="relative z-10 w-full flex flex-col items-center">
            {editingSection === 'bio' ? (
              <textarea
                value={tempBio}
                onChange={(e) => setTempBio(e.target.value)}
                className="w-full bg-stone-950/50 border border-stone-800 rounded-xl px-4 py-3 text-stone-200 focus:outline-none focus:border-rose-500/50 transition-all resize-none shadow-inner text-sm leading-relaxed text-center min-h-[80px]"
                rows={Math.max(1, tempBio.split('\n').length)}
                placeholder={t('profile.bioPlaceholder')}
                autoFocus
              />
            ) : (
              <div className="relative py-1 px-4 flex flex-col items-center text-center">
                <span className="text-rose-500/20 text-3xl font-serif absolute -left-1 -top-2 pointer-events-none select-none">“</span>
                <p className="text-stone-200 text-base md:text-lg leading-relaxed italic font-medium relative z-10 px-2 whitespace-pre-wrap">{profile.bio || t('profile.bioEmpty')}</p>
                <span className="text-rose-500/20 text-3xl font-serif leading-none mt-1 pointer-events-none select-none self-end">”</span>
              </div>
            )}
          </div>
        </div>

        {/* Ruhemodus */}
        <div
          className={`overflow-hidden transition-all duration-500 border rounded-3xl shadow-xl relative ${profile.isLowEnergyMode ? 'bg-gradient-to-br from-rose-950/40 to-stone-900 border-rose-500/30 ring-1 ring-rose-500/10' : 'bg-stone-900/40 border-stone-800/60 shadow-lg'}`}
        >
          <div className="p-6 flex justify-between items-center relative z-10">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-2xl transition-all duration-500 ${profile.isLowEnergyMode ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30' : 'bg-stone-800 text-stone-500'}`}>
                {profile.isLowEnergyMode ? <Coffee size={20} /> : <Battery size={20} />}
              </div>
              <div>
                <h3 className={`font-black text-sm uppercase tracking-wider transition-colors flex items-center gap-2 ${profile.isLowEnergyMode ? 'text-rose-100' : 'text-stone-300'}`}>
                  {t('profile.quietMode.title')}
                  <Tooltip content={t('tooltips.socialBattery')}>
                    <Info size={14} className="text-stone-500" />
                  </Tooltip>
                </h3>
                <p className="text-stone-500 text-[10px] font-bold uppercase tracking-widest">{profile.isLowEnergyMode ? t('profile.quietMode.on') : t('profile.quietMode.off')}</p>
              </div>
            </div>
            <button
              onClick={toggleLowEnergyMode}
              className={`relative w-14 h-7 rounded-full transition-all duration-500 ${profile.isLowEnergyMode ? 'bg-rose-500 shadow-lg shadow-rose-500/30' : 'bg-stone-700'}`}
            >
              <div className={`absolute top-1 left-1 bg-white w-5 h-5 rounded-full shadow-md transition-transform duration-500 ${profile.isLowEnergyMode ? 'translate-x-7' : 'translate-x-0'}`} />
            </button>
          </div>
          {profile.isLowEnergyMode && <div className="absolute top-0 right-0 p-8 bg-rose-500/5 blur-3xl rounded-full -mr-10 -mt-10" />}
        </div>

        {/* Fun Facts Edit Section */}
        <div className="bg-stone-900/40 border border-stone-800/80 rounded-[2.5rem] p-6 shadow-xl relative overflow-hidden group">
          <div className="flex justify-between items-center w-full mb-6">
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.4)]" />
              <h3 className="text-stone-400 text-[9px] font-black uppercase tracking-[0.2em]">{t('profile.facts.title')}</h3>
            </div>
            {editingSection === 'fun_facts' ? (
              <div className="flex gap-2">
                <button onClick={() => saveEditing('fun_facts')} className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg hover:bg-emerald-500/30 transition-all shadow-lg">
                  <Check size={14} strokeWidth={3} />
                </button>
                <button onClick={cancelEditing} className="p-1.5 bg-stone-800 text-stone-400 rounded-lg hover:bg-stone-700 transition-all">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button onClick={() => startEditing('fun_facts')} className="p-2 bg-stone-800/50 text-stone-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-xl transition-all shadow-sm">
                <Edit2 size={12} />
              </button>
            )}
          </div>

          <div className="space-y-4">
            {facts.map((f) => (
              <div key={f.id} className="p-4 bg-stone-950/40 border border-white/5 rounded-2xl">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-1.5 bg-stone-800 text-stone-400 rounded-lg">{f.icon}</div>
                  <span className="text-[8px] font-black text-stone-500 uppercase tracking-widest">{f.label}</span>
                  <span className="ml-auto text-[7px] font-black text-rose-500/40 uppercase tracking-tighter">{t('profile.facts.visibleFrom', { level: f.lvl })}</span>
                </div>
                {editingSection === 'fun_facts' ? (
                  <input
                    type="text"
                    value={f.temp}
                    onChange={(e) => setTempFacts({ ...tempFacts, [f.id]: e.target.value })}
                    className="w-full bg-stone-900 border border-stone-800 rounded-lg px-3 py-2 text-xs text-stone-200 outline-none focus:border-emerald-500/50 transition-all"
                    placeholder="..."
                  />
                ) : (
                  <p className="text-xs font-bold text-stone-200 pl-1">{f.val || t('profile.facts.empty')}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Reveal Mechanik Guide */}
        <RevealGuide />

        <div className="pt-8 pb-12 text-center relative">
          <div className="h-[1px] bg-gradient-to-r from-transparent via-stone-800 to-transparent mb-6" />
          <p className="text-[10px] text-stone-600 uppercase font-black tracking-[0.5em] hover:text-rose-500/50 transition-colors cursor-default">{t('profile.footer')}</p>
        </div>
      </div>
    </div>
  );
};
