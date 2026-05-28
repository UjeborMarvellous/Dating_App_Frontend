export const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = document.createElement('img');
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 500;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;

        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Compress to JPEG with 0.7 quality
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

export const getCroppedImg = (imageSrc: string, pixelCrop: { x: number, y: number }, zoom: number = 1, containerSize: number = 256): Promise<string> => {
  return new Promise((resolve, reject) => {
    const image = document.createElement('img');
    image.src = imageSrc;
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        // Output size (Avatar resolution)
        canvas.width = 500;
        canvas.height = 500;

        // Draw background (Stone 800) to blend seamlessly with UI cards
        ctx.fillStyle = '#292524'; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // --- Calculation Logic ---
        
        // 1. Base Scale (Cover): How big must the image be to cover the 500x500 box?
        const scaleX = canvas.width / image.width;
        const scaleY = canvas.height / image.height;
        const baseScale = Math.max(scaleX, scaleY);
        
        // 2. Final Dimensions based on Zoom
        const finalWidth = image.width * baseScale * zoom;
        const finalHeight = image.height * baseScale * zoom;
        
        // 3. Offset Scaling
        const uiToCanvasRatio = canvas.width / Math.max(containerSize, 1);
        const offsetX = pixelCrop.x * uiToCanvasRatio;
        const offsetY = pixelCrop.y * uiToCanvasRatio;

        // 4. Center Position
        const drawX = (canvas.width - finalWidth) / 2 + offsetX;
        const drawY = (canvas.height - finalHeight) / 2 + offsetY;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        ctx.drawImage(
          image, 
          Math.round(drawX), 
          Math.round(drawY), 
          Math.round(finalWidth), 
          Math.round(finalHeight)
        );

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        if (dataUrl.length < 100) {
          reject(new Error('Generated image is too small or invalid'));
          return;
        }
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      }
    };
    image.onerror = (err) => reject(new Error('Failed to load image for cropping'));
  });
};

export const generateAvatarGradient = (name: string) => {
    let hash = 0;
    const safeName = name || 'User';
    for (let i = 0; i < safeName.length; i++) {
        hash = safeName.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    // Generate colors
    const c1 = `hsl(${Math.abs(hash % 360)}, 60%, 40%)`;
    const c2 = `hsl(${Math.abs((hash + 40) % 360)}, 60%, 30%)`;
    
    return `linear-gradient(135deg, ${c1}, ${c2})`;
};