import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { GalleryItem } from '../types';
import { Download, Loader2 } from 'lucide-react';

interface HorizontalGalleryProps {
  items: GalleryItem[];
}

const HorizontalGallery: React.FC<HorizontalGalleryProps> = ({ items }) => {
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleDownload = async (e: React.MouseEvent, item: GalleryItem) => {
    e.stopPropagation();
    setDownloading(item.id);
    try {
      const response = await fetch(item.image_url);
      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = item.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() + '.jpg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(objectUrl);
    } catch (error) {
      console.error("Download failed:", error);
      alert("Failed to download image.");
    } finally {
      setDownloading(null);
    }
  };

  if (!items || items.length === 0) {
    return null;
  }

  const displayItems = items.slice(0, 12);

  return (
    <div className="w-full relative">
      <div className="flex space-x-6 overflow-x-auto pb-8 scrollbar-hide -mx-4 px-4">
        {displayItems.map((item, index) => (
          <motion.div
            key={item.id}
            className="flex-shrink-0 w-64 md:w-72"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.08 }}
          >
            <div className="block group">
              <div className="relative overflow-hidden rounded-2xl shadow-lg bg-ui-surface">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="w-full h-80 object-cover"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                  <button
                    onClick={(e) => handleDownload(e, item)}
                    disabled={downloading === item.id}
                    className="bg-white/90 text-black font-semibold py-2 px-4 rounded-lg flex items-center gap-2 hover:bg-white transition-colors disabled:opacity-70"
                  >
                    {downloading === item.id ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Download className="w-5 h-5" />
                    )}
                    <span>{downloading === item.id ? 'Downloading...' : 'Download'}</span>
                  </button>
                </div>
              </div>
              <div className="mt-4 px-1">
                <h3 className="font-semibold text-base text-ui-text-primary truncate">{item.title}</h3>
                <p className="text-xs text-ui-text-secondary mt-1">📸 By {item.photographer}</p>
              </div>
            </div>
          </motion.div>
        ))}
        <div className="flex-shrink-0 w-1"></div>
      </div>
    </div>
  );
};

export default HorizontalGallery;
