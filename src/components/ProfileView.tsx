import React, { useState, useRef } from 'react';
import { UserProfile, OnboardingQuestion } from '../types';
import { ONBOARDING_STEPS } from '../constants';
import { Edit2, Settings, User as LucideUser, Info, Shield, Heart, Zap, Lock, Save, X, Check, Battery, BatteryCharging, Coffee, Camera, Move, ZoomIn, ZoomOut, TrendingUp, Sparkles, Gamepad2, MapPin } from 'lucide-react';
import { generateAvatarGradient, getCroppedImg } from '../utils/imageUtils';
import { ProfileViewProps } from '../types';

export const ProfileView: React.FC<ProfileViewProps> = ({ profile, onLogout, onUpdateProfile, onOpenSettings }) => {
  const [showMechanics, setShowMechanics] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cropContainerRef = useRef<HTMLDivElement>(null);
  
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [imageAspect, setImageAspect] = useState(1);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState(false);

  const [tempBio, setTempBio] = useState(profile.bio || '');

  const toggleLowEnergyMode = () => {
      onUpdateProfile({ isLowEnergyMode: !profile.isLowEnergyMode });
  };

  const handleImageClick = () => {
      fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onload = () => {
              setPreviewImage(reader.result as string);
              setCrop({ x: 0, y: 0 });
              setZoom(1);
              setImageAspect(1);
              // Reset input value so the same file can be selected again if needed
              e.target.value = '';
          };
          reader.onerror = (error) => {
              console.error("FileReader Error: ", error);
              setIsProcessing(false);
          };
          reader.readAsDataURL(file);
      }
  };

  const handleCropSave = async () => {
      if (!previewImage) return;
      setIsProcessing(true);
      try {
          const containerWidth = cropContainerRef.current?.offsetWidth || 256;
          // Clean crop values to ensure they are numbers
          const cleanCrop = {
              x: Number(crop.x) || 0,
              y: Number(crop.y) || 0
          };
          const croppedBase64 = await getCroppedImg(previewImage, cleanCrop, zoom, containerWidth);
          onUpdateProfile({ images: [croppedBase64] });
          setPreviewImage(null);
      } catch (e) {
          console.error("Error cropping image:", e);
          alert("Fehler beim Zuschneiden des Bildes. Bitte versuchen Sie es erneut.");
      } finally {
          setIsProcessing(false);
      }
  };

  const [tempFacts, setTempFacts] = useState({ fact1: '', fact2: '', fact3: '' });

  const startEditing = (sectionId: string) => {
      setEditingSection(sectionId);
      if (sectionId === 'bio') {
          setTempBio(profile.bio || '');
      }
      if (sectionId === 'fun_facts') {
          setTempFacts({
              fact1: profile.revealBits?.fact1 || '',
              fact2: profile.revealBits?.fact2 || '',
              fact3: profile.revealBits?.fact3 || ''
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
              onboardingAnswers: {
                  ...profile.onboardingAnswers,
                  bio: tempBio
              }
          });
      }
      if (sectionId === 'fun_facts') {
          onUpdateProfile({
              revealBits: tempFacts,
              onboardingAnswers: {
                  ...profile.onboardingAnswers,
                  fact_1: tempFacts.fact1,
                  fact_2: tempFacts.fact2,
                  fact_3: tempFacts.fact3
              }
          });
      }
      setEditingSection(null);
  };

  const isMe = true; // Temporary or check against auth
  const revealLevel = profile.revealLevel ?? 4; // Own profile is always level 4? Actually this view is used for others too?
  // Wait, looking at ProfileView usage... ProfileView is used for the OWN profile. 
  // For others, there is usually a DetailView or similar. 
  // Let's check App.tsx renderDetail()

  const renderBio = () => {
      let bioText = profile.bio || "Deine Geschichte wartet darauf, erzählt zu werden.";
      const isExternalProfile = !isMe;
      
      if (isExternalProfile) {
          if (revealLevel < 2) bioText = bioText.substring(0, 30) + "... (noch verhüllt)";
          else if (revealLevel < 4) bioText = bioText.substring(0, Math.floor(bioText.length / 2)) + "...";
      }

      return (
        <div className="relative py-1 px-4 flex flex-col items-center text-center">
            <span className="text-rose-500/20 text-3xl font-serif absolute -left-1 -top-2 pointer-events-none select-none">“</span>
            <p className="text-stone-200 text-base md:text-lg leading-relaxed italic font-medium relative z-10 px-2 whitespace-pre-wrap">
                {bioText}
            </p>
            <span className="text-rose-500/20 text-3xl font-serif leading-none mt-1 pointer-events-none select-none self-end">”</span>
        </div>
      );
  };

  return (
    <div className="h-full bg-stone-950 text-stone-100 overflow-y-auto pb-32 scroll-smooth">
      {/* Header Bereich */}
      <div className="relative h-80 bg-stone-900 overflow-hidden">
        <div className="absolute inset-0 opacity-40" style={{ background: 'radial-gradient(circle at top right, #fb7185, transparent 70%), radial-gradient(circle at bottom left, #10b981, transparent 70%)' }} />
        <div className="absolute inset-0 bg-stone-950/40 backdrop-blur-md" />
        
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-stone-950 via-stone-950/80 to-transparent z-0" />
        
        {previewImage && (
            <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-6 backdrop-blur-xl">
                <div className="max-w-md w-full bg-stone-900 rounded-[2.5rem] overflow-hidden border border-stone-800 shadow-2xl animate-scale-up relative">
                    <div className="p-5 border-b border-stone-800 flex justify-between items-center bg-stone-900/50">
                        <h3 className="font-black text-stone-200 uppercase tracking-widest text-xs">Profilbild anpassen</h3>
                        <button onClick={() => setPreviewImage(null)} className="p-2 text-stone-500 hover:text-stone-300 bg-stone-800 rounded-full transition-colors"><X size={18}/></button>
                    </div>
                    <div 
                        ref={cropContainerRef}
                        className="relative aspect-square bg-black overflow-hidden touch-none"
                        onMouseDown={(e) => { setIsDragging(true); setDragStart({ x: e.clientX - crop.x, y: e.clientY - crop.y }); }}
                        onMouseMove={(e) => { if (isDragging) setCrop({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }); }}
                        onMouseUp={() => setIsDragging(false)}
                        onMouseLeave={() => setIsDragging(false)}
                        onTouchStart={(e) => { setIsDragging(true); setDragStart({ x: e.touches[0].clientX - crop.x, y: e.touches[0].clientY - crop.y }); }}
                        onTouchMove={(e) => { if (isDragging) setCrop({ x: e.touches[0].clientX - dragStart.x, y: e.touches[0].clientY - dragStart.y }); }}
                        onTouchEnd={() => setIsDragging(false)}
                    >
                        <img 
                            src={previewImage} 
                            alt="Crop preview" 
                            onLoad={(e) => setImageAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
                            className="absolute cursor-move select-none max-w-none transition-transform duration-75"
                            style={{ 
                                left: '50%',
                                top: '50%',
                                width: imageAspect > 1 ? 'auto' : '100%',
                                height: imageAspect > 1 ? '100%' : 'auto',
                                transform: `translate(calc(-50% + ${crop.x}px), calc(-50% + ${crop.y}px)) scale(${zoom})`,
                                transformOrigin: 'center',
                                minWidth: '100%',
                                minHeight: '100%',
                                objectFit: 'cover'
                            }}
                        />
                    </div>
                    <div className="p-8 space-y-8 bg-stone-900/80 backdrop-blur-xl">
                        <div className="flex items-center gap-4">
                            <ZoomOut size={16} className="text-stone-500" />
                            <input type="range" min="1" max="3" step="0.1" value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="flex-1 h-1 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-rose-500" />
                            <ZoomIn size={16} className="text-stone-500" />
                        </div>
                        <button 
                            disabled={isProcessing}
                            onClick={handleCropSave} 
                            className="w-full bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-xs transition-all shadow-xl shadow-rose-500/20 active:scale-95 flex items-center justify-center gap-3"
                        >
                            {isProcessing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check size={20} strokeWidth={3}/>}
                            <span>Speichern</span>
                        </button>
                    </div>
                </div>
            </div>
        )}

        <div className="max-w-2xl mx-auto px-6 pt-20 relative z-10">
          <div className="flex justify-between items-start mb-8">
            <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Mein Profil</h1>
            <button onClick={onOpenSettings} className="p-3 text-stone-200 hover:text-white bg-stone-800/40 hover:bg-rose-500/20 backdrop-blur-xl rounded-2xl border border-white/10 transition-all active:scale-90 shadow-xl">
              <Settings size={22} />
            </button>
          </div>

          <div className="flex items-center gap-6">
            <div onClick={handleImageClick} className="w-24 h-24 rounded-[2rem] border-2 border-white/10 flex items-center justify-center text-stone-500 overflow-hidden shadow-2xl cursor-pointer bg-stone-800 relative group transition-all hover:scale-105 hover:rotate-2">
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
              <div className="absolute inset-0 bg-rose-500/40 backdrop-blur-sm items-center justify-center hidden group-hover:flex transition-all z-10"><Camera size={24} className="text-white animate-bounce" /></div>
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
              <p className="text-rose-400 font-bold text-sm tracking-wide">{profile.age ? `${profile.age} Jahre alt` : 'Alter verborgen'}</p>
              {profile.isLowEnergyMode && (
                <div className="mt-3 px-3 py-1 bg-rose-500/20 backdrop-blur-md border border-rose-500/30 rounded-full inline-flex items-center gap-2 shadow-lg shadow-rose-500/10">
                  <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="text-[10px] text-rose-100 uppercase tracking-widest font-black">Ruhemodus aktiv</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inhaltsbereich */}
      <div className="max-w-2xl mx-auto px-6 -mt-14 pb-12 space-y-8 relative z-10">
        
        {/* Über mich - Subtil & Kompakt */}
        <div className="bg-gradient-to-br from-stone-900 to-stone-950 border border-stone-800/80 rounded-[2.5rem] p-6 shadow-2xl relative overflow-hidden group transition-all duration-500 flex flex-col items-center">
          <div className="absolute top-0 right-0 p-12 bg-rose-500/5 blur-[80px] rounded-full -mr-16 -mt-16 pointer-events-none transition-all group-hover:bg-rose-500/10" />
          
          <div className="flex justify-between items-center w-full mb-3 relative z-10">
            <div className="flex items-center gap-2">
                <div className="w-1 h-4 bg-rose-500 rounded-full shadow-[0_0_10px_rgba(244,63,94,0.4)]" />
                <h3 className="text-stone-400 text-[9px] font-black uppercase tracking-[0.2em]">Über mich</h3>
            </div>
            {editingSection === 'bio' ? (
                <div className="flex gap-2">
                    <button onClick={() => saveEditing('bio')} className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg hover:bg-emerald-500/30 transition-all shadow-lg"><Check size={14} strokeWidth={3}/></button>
                    <button onClick={cancelEditing} className="p-1.5 bg-stone-800 text-stone-400 rounded-lg hover:bg-stone-700 transition-all"><X size={14}/></button>
                </div>
            ) : (
                <button onClick={() => startEditing('bio')} className="p-2 bg-stone-800/50 text-stone-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all shadow-sm"><Edit2 size={12}/></button>
            )}
          </div>

          <div className="relative z-10 w-full flex flex-col items-center">
            {editingSection === 'bio' ? (
                <textarea 
                    value={tempBio} 
                    onChange={(e) => setTempBio(e.target.value)} 
                    className="w-full bg-stone-950/50 border border-stone-800 rounded-xl px-4 py-3 text-stone-200 focus:outline-none focus:border-rose-500/50 transition-all resize-none shadow-inner text-sm leading-relaxed text-center min-h-[80px]" 
                    rows={Math.max(1, tempBio.split('\n').length)}
                    placeholder="Erzähle kurz etwas über dich..." 
                    autoFocus
                />
            ) : (
                <div className="relative py-1 px-4 flex flex-col items-center text-center">
                    <span className="text-rose-500/20 text-3xl font-serif absolute -left-1 -top-2 pointer-events-none select-none">“</span>
                    <p className="text-stone-200 text-base md:text-lg leading-relaxed italic font-medium relative z-10 px-2 whitespace-pre-wrap">
                        {profile.bio || "Deine Geschichte wartet darauf, erzählt zu werden."}
                    </p>
                    <span className="text-rose-500/20 text-3xl font-serif leading-none mt-1 pointer-events-none select-none self-end">”</span>
                </div>
            )}
          </div>
        </div>

        {/* Ruhemodus */}
        <div className={`overflow-hidden transition-all duration-500 border rounded-3xl shadow-xl relative ${profile.isLowEnergyMode ? 'bg-gradient-to-br from-rose-950/40 to-stone-900 border-rose-500/30 ring-1 ring-rose-500/10' : 'bg-stone-900/40 border-stone-800/60 shadow-lg'}`}>
            <div className="p-6 flex justify-between items-center relative z-10">
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl transition-all duration-500 ${profile.isLowEnergyMode ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30' : 'bg-stone-800 text-stone-500'}`}>
                        {profile.isLowEnergyMode ? <Coffee size={20} /> : <Battery size={20} />}
                    </div>
                    <div>
                        <h3 className={`font-black text-sm uppercase tracking-wider transition-colors ${profile.isLowEnergyMode ? 'text-rose-100' : 'text-stone-300'}`}>Ruhemodus</h3>
                        <p className="text-stone-500 text-[10px] font-bold uppercase tracking-widest">{profile.isLowEnergyMode ? "Pause aktiv" : "Bereit für Matches"}</p>
                    </div>
                </div>
                <button onClick={toggleLowEnergyMode} className={`relative w-14 h-7 rounded-full transition-all duration-500 ${profile.isLowEnergyMode ? 'bg-rose-500 shadow-lg shadow-rose-500/30' : 'bg-stone-700'}`}>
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
                    <h3 className="text-stone-400 text-[9px] font-black uppercase tracking-[0.2em]">Reveal Facts</h3>
                </div>
                {editingSection === 'fun_facts' ? (
                    <div className="flex gap-2">
                        <button onClick={() => saveEditing('fun_facts')} className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg hover:bg-emerald-500/30 transition-all shadow-lg"><Check size={14} strokeWidth={3}/></button>
                        <button onClick={cancelEditing} className="p-1.5 bg-stone-800 text-stone-400 rounded-lg hover:bg-stone-700 transition-all"><X size={14}/></button>
                    </div>
                ) : (
                    <button onClick={() => startEditing('fun_facts')} className="p-2 bg-stone-800/50 text-stone-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-xl transition-all shadow-sm"><Edit2 size={12}/></button>
                )}
            </div>

            <div className="space-y-4">
                {[
                    { id: 'fact1', label: 'Comfort-Food', icon: <Coffee size={14} />, val: profile.revealBits?.fact1, temp: tempFacts.fact1, lvl: 2 },
                    { id: 'fact2', label: 'Freier Sonntag', icon: <Gamepad2 size={14} />, val: profile.revealBits?.fact2, temp: tempFacts.fact2, lvl: 3 },
                    { id: 'fact3', label: 'Traumreise', icon: <MapPin size={14} />, val: profile.revealBits?.fact3, temp: tempFacts.fact3, lvl: 4 }
                ].map(f => (
                    <div key={f.id} className="p-4 bg-stone-950/40 border border-white/5 rounded-2xl">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-1.5 bg-stone-800 text-stone-400 rounded-lg">{f.icon}</div>
                            <span className="text-[8px] font-black text-stone-500 uppercase tracking-widest">{f.label}</span>
                            <span className="ml-auto text-[7px] font-black text-rose-500/40 uppercase tracking-tighter">Sichtbar ab Level {f.lvl}</span>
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
                            <p className="text-xs font-bold text-stone-200 pl-1">{f.val || 'Noch nichts eingetragen'}</p>
                        )}
                    </div>
                ))}
            </div>
        </div>

        {/* Reveal Mechanik Guide */}
        <div className={`overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] border rounded-3xl shadow-2xl relative ${showMechanics ? 'bg-gradient-to-b from-stone-900 via-stone-900 to-rose-950/20 border-rose-500/30 ring-1 ring-rose-500/20' : 'bg-stone-900/40 border-stone-800/60 hover:border-rose-500/30 shadow-md'}`}>
            {showMechanics && (
                <>
                    <div className="absolute top-0 left-1/4 w-32 h-32 bg-rose-600/10 blur-[60px] rounded-full pointer-events-none" />
                    <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-emerald-600/10 blur-[60px] rounded-full pointer-events-none" />
                </>
            )}

            <button onClick={() => setShowMechanics(!showMechanics)} className="w-full p-5 flex items-center justify-between group relative z-10 transition-all">
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl transition-all duration-500 ${showMechanics ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/40 scale-110' : 'bg-stone-800 text-stone-500'}`}>
                        <Zap size={20} className={showMechanics ? 'fill-white' : ''} />
                    </div>
                    <div className="text-left">
                        <h3 className={`font-black text-sm uppercase tracking-wider transition-colors ${showMechanics ? 'text-white' : 'text-stone-300'}`}>Wie Reveal funktioniert</h3>
                        <div className="flex items-center gap-2">
                            <span className="flex h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                            <p className="text-stone-500 text-[10px] uppercase tracking-[0.15em] font-black">Level & Fair Play</p>
                        </div>
                    </div>
                </div>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-500 ${showMechanics ? 'bg-rose-500/20 text-rose-300 rotate-180' : 'bg-stone-800 text-stone-500'}`}>
                    <span className="text-xs">▼</span>
                </div>
            </button>

            <div className={`transition-all duration-700 ease-in-out ${showMechanics ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'}`}>
                <div className="px-6 pb-8 space-y-10 relative z-10">
                    <div className="space-y-6 pt-4">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="p-1.5 bg-rose-500/10 rounded-lg text-rose-400"><TrendingUp size={14} /></div>
                            <h4 className="text-[11px] text-rose-200 uppercase tracking-[0.2em] font-black">Der Entwicklungspfad</h4>
                        </div>
                        <div className="relative ml-4 space-y-0">
                            <div className="absolute left-[13px] top-4 bottom-4 w-[2px] bg-gradient-to-b from-stone-800 via-rose-500/40 to-rose-500" />
                            {[
                                { step: 1, title: "Eisbrecher", desc: "Bilder & Namen sind verhüllt. Fokus auf Werte & Charakter. Reiner Text-Chat.", icon: <Lock size={12} />, status: "Verhüllt" },
                                { step: 2, title: "Vertiefung", desc: "Erste Umrisse erkennbar. Freigeschaltet: Sprachnachrichten 🎙️", icon: <LucideUser size={12} />, status: "Schemenhaft" },
                                { step: 3, title: "Vertrauen", desc: "Konturen werden deutlicher. Freigeschaltet: Deep Questions 🧠", icon: <TrendingUp size={12} />, status: "Sichtbar" },
                                { step: 4, title: "Verbundenheit", desc: "Bilder deutlich klarer. Freigeschaltet: Challenges 🎮", icon: <Heart size={12} />, status: "Erkennbar" },
                                { step: 5, title: "The Reveal", desc: "Vollständige Sichtbarkeit & Transparenz. Wahre Verbindung ohne Grenzen. ✨", icon: <Check size={12} />, status: "Enthüllt", active: true }
                            ].map((item, idx) => (
                                <div key={idx} className="relative flex gap-6 pb-8 last:pb-0 group/step">
                                    <div className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${item.active ? 'bg-rose-500 border-rose-400 shadow-lg shadow-rose-500/50 scale-125' : 'bg-stone-900 border-stone-700 group-hover/step:border-rose-500/50'}`}>
                                        <span className={`text-[10px] font-black ${item.active ? 'text-white' : 'text-stone-500 group-hover/step:text-rose-300'}`}>{item.step}</span>
                                    </div>
                                    <div className={`flex-1 p-4 rounded-2xl border transition-all duration-500 ${item.active ? 'bg-rose-500/10 border-rose-500/30 shadow-lg shadow-rose-950/20' : 'bg-stone-950/40 border-stone-800/60 group-hover/step:bg-stone-800/60'}`}>
                                        <div className="flex justify-between items-start mb-1">
                                            <p className={`text-xs font-black uppercase tracking-wider ${item.active ? 'text-rose-200' : 'text-stone-300'}`}>{item.title}</p>
                                            <div className={`px-2 py-0.5 rounded-md text-[8px] font-bold uppercase tracking-tighter ${item.active ? 'bg-rose-500 text-white' : 'bg-stone-800 text-stone-500'}`}>{item.status}</div>
                                        </div>
                                        <p className="text-stone-500 text-[11px] leading-relaxed">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="pt-4">
                        <div className="bg-stone-950/60 border border-stone-800/80 rounded-3xl p-6 space-y-6 relative overflow-hidden shadow-inner">
                            <div className="absolute top-0 right-0 p-4 bg-emerald-500/5 blur-2xl rounded-full" />
                            <div className="flex items-center gap-3 mb-2">
                                <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400"><Shield size={14} /></div>
                                <h4 className="text-[11px] text-emerald-400/80 uppercase tracking-[0.2em] font-black">Fair Play Kodex</h4>
                            </div>
                            <div className="grid grid-cols-1 gap-5">
                                <div className="flex gap-4 items-start group/rule">
                                    <div className="w-1.5 h-12 bg-emerald-500/20 rounded-full transition-all group-hover/rule:bg-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]" />
                                    <p className="text-stone-400 text-[11px] leading-relaxed">
                                        <span className="text-stone-200 font-black block mb-1 text-xs uppercase tracking-tighter">Respekt & Ehrlichkeit</span>
                                        Reveal ist ein Safe Space. Ghosting oder Respektlosigkeit beenden deine Reise hier sofort.
                                    </p>
                                </div>
                                <div className="flex gap-4 items-start group/rule">
                                    <div className="w-1.5 h-12 bg-rose-500/20 rounded-full transition-all group-hover/rule:bg-rose-500/40 shadow-[0_0_10px_rgba(244,63,94,0.2)]" />
                                    <p className="text-stone-400 text-[11px] leading-relaxed">
                                        <span className="text-stone-200 font-black block mb-1 text-xs uppercase tracking-tighter">Aktive Teilnahme</span>
                                        Wer schweigt, bleibt unsichtbar. Das Level-System bewegt sich nur durch echten Dialog.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div className="pt-8 pb-12 text-center relative">
           <div className="h-[1px] bg-gradient-to-r from-transparent via-stone-800 to-transparent mb-6" />
           <p className="text-[10px] text-stone-600 uppercase font-black tracking-[0.5em] hover:text-rose-500/50 transition-colors cursor-default">Version 1.1.0 (DE) • Reveal Deep Dating</p>
        </div>
      </div>
    </div>
  );
};