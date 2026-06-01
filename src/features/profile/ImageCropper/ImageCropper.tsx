import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, X, ZoomIn, ZoomOut } from 'lucide-react';
import { getCroppedImg } from '../../../utils/imageUtils';

interface ImageCropperProps {
  image: string;
  onSave: (croppedBase64: string) => void;
  onClose: () => void;
}

export const ImageCropper: React.FC<ImageCropperProps> = ({ image, onSave, onClose }) => {
  const { t } = useTranslation();
  const cropContainerRef = useRef<HTMLDivElement>(null);

  const [imageAspect, setImageAspect] = useState(1);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSave = async () => {
    setIsProcessing(true);
    try {
      const containerWidth = cropContainerRef.current?.offsetWidth || 256;
      const cleanCrop = { x: Number(crop.x) || 0, y: Number(crop.y) || 0 };
      const croppedBase64 = await getCroppedImg(image, cleanCrop, zoom, containerWidth);
      onSave(croppedBase64);
    } catch (e) {
      console.error('Error cropping image:', e);
      alert(t('profile.imageCropper.error'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-6 backdrop-blur-xl">
      <div className="max-w-md w-full bg-stone-900 rounded-[2.5rem] overflow-hidden border border-stone-800 shadow-2xl animate-scale-up relative">
        <div className="p-5 border-b border-stone-800 flex justify-between items-center bg-stone-900/50">
          <h3 className="font-black text-stone-200 uppercase tracking-widest text-xs">{t('profile.imageCropper.title')}</h3>
          <button onClick={onClose} className="p-2 text-stone-500 hover:text-stone-300 bg-stone-800 rounded-full transition-colors">
            <X size={18} />
          </button>
        </div>
        <div
          ref={cropContainerRef}
          className="relative aspect-square bg-black overflow-hidden touch-none"
          onMouseDown={(e) => {
            setIsDragging(true);
            setDragStart({ x: e.clientX - crop.x, y: e.clientY - crop.y });
          }}
          onMouseMove={(e) => {
            if (isDragging) setCrop({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
          }}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          onTouchStart={(e) => {
            setIsDragging(true);
            setDragStart({ x: e.touches[0].clientX - crop.x, y: e.touches[0].clientY - crop.y });
          }}
          onTouchMove={(e) => {
            if (isDragging) setCrop({ x: e.touches[0].clientX - dragStart.x, y: e.touches[0].clientY - dragStart.y });
          }}
          onTouchEnd={() => setIsDragging(false)}
        >
          <img
            src={image}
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
              objectFit: 'cover',
            }}
          />
        </div>
        <div className="p-8 space-y-8 bg-stone-900/80 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <ZoomOut size={16} className="text-stone-500" />
            <input
              type="range"
              min="1"
              max="3"
              step="0.1"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="flex-1 h-1 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
            />
            <ZoomIn size={16} className="text-stone-500" />
          </div>
          <button
            disabled={isProcessing}
            onClick={handleSave}
            className="w-full bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-400 hover:to-rose-500 text-white py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-xs transition-all shadow-xl shadow-rose-500/20 active:scale-95 flex items-center justify-center gap-3"
          >
            {isProcessing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check size={20} strokeWidth={3} />}
            <span>{t('common.save')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
