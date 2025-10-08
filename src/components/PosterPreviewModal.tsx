import React, { useState } from 'react';
import { Download, X, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface PosterPreviewModalProps {
  posterUrl: string;
  onClose: () => void;
}

const PosterPreviewModal: React.FC<PosterPreviewModalProps> = ({ posterUrl, onClose }) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      // Fetch the image data
      const response = await fetch(posterUrl);
      if (!response.ok) {
        throw new Error(`Network response was not ok: ${response.statusText}`);
      }
      const blob = await response.blob();

      // Create a temporary URL for the blob
      const objectUrl = window.URL.createObjectURL(blob);
      
      // Create a temporary link element
      const link = document.createElement('a');
      link.href = objectUrl;
      
      // Extract filename from the URL, or use a default
      const filename = posterUrl.split('/').pop()?.split('?')[0] || 'result-poster.jpg';
      link.setAttribute('download', filename);
      
      // Append to the body, click, and then remove
      document.body.appendChild(link);
      link.click();
      
      // Clean up by removing the link and revoking the object URL
      if(link.parentNode) {
        link.parentNode.removeChild(link);
      }
      window.URL.revokeObjectURL(objectUrl);

    } catch (error) {
      console.error('Download failed:', error);
      alert('Failed to download the poster. Please check your connection or try again later.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-ui-surface rounded-lg max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 flex justify-between items-center border-b border-black/10">
          <h3 className="font-bold text-lg text-ui-text-primary">Poster Preview</h3>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-200 transition-colors">
            <X size={20} className="text-ui-text-secondary" />
          </button>
        </div>
        <div className="flex-grow p-4 overflow-auto flex items-center justify-center bg-ui-background">
          <img src={posterUrl} alt="Poster Preview" className="max-w-full max-h-full object-contain shadow-lg" />
        </div>
        <div className="p-4 border-t border-black/10 flex justify-end">
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="bg-brand-accent text-white font-semibold py-2 px-4 rounded-lg flex items-center gap-2 hover:brightness-110 transition-transform transform hover:-translate-y-px disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isDownloading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Downloading...
              </>
            ) : (
              <>
                <Download size={16} />
                Download
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PosterPreviewModal;
