import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import QRCode from 'qrcode';
import { getMobileTestUrl } from '../../config/mobile';

interface ShareModalProps {
  type: 'poll' | 'survey';
  id: string;
  title: string;
  onClose: () => void;
}

export default function ShareModal({ type, id, title, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [embedCode, setEmbedCode] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [qrLoading, setQrLoading] = useState(true);
  const [showZoomedQR, setShowZoomedQR] = useState(false);

  // Użyj mobile test URL dla środowisk lokalnych, w przeciwnym razie użyj aktualnego URL
  const baseUrl = typeof window !== 'undefined' 
    ? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
        ? getMobileTestUrl() 
        : window.location.origin)
    : getMobileTestUrl();
  const shareUrl = type === 'survey' 
    ? `${baseUrl}/biz/survey/${id}` 
    : `${baseUrl}/biz/poll/${id}`;
  const embedUrl = `${baseUrl}/embed/${id}`;
  
  // Debug: loguj URL
  console.log('Share URL:', shareUrl);

  // Generuj kod QR
  useEffect(() => {
    const generateQR = async () => {
      try {
        setQrLoading(true);
        const qrDataUrl = await QRCode.toDataURL(shareUrl, {
          width: 256,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        });
        setQrCodeDataUrl(qrDataUrl);
      } catch (error) {
        console.error('Błąd podczas generowania kodu QR:', error);
      } finally {
        setQrLoading(false);
      }
    };

    generateQR();
  }, [shareUrl]);

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(null), 2000);
    } catch (err) {
      console.error('Błąd podczas kopiowania:', err);
    }
  };

  const generateEmbedCode = () => {
    const code = `<iframe 
  src="${embedUrl}" 
  width="100%" 
  height="600" 
  frameborder="0" 
  allowfullscreen>
</iframe>`;
    setEmbedCode(code);
  };

  const downloadQRCode = () => {
    if (qrCodeDataUrl) {
      const link = document.createElement('a');
      link.download = `qr-code-${type}-${id}.png`;
      link.href = qrCodeDataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="w-full max-w-5xl bg-gray-900/95 backdrop-blur-xl border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-500/20 max-h-[90vh] flex flex-col relative overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700/30 flex-shrink-0">
          <h2 className="text-lg font-bold text-white">Udostępnij {type === 'poll' ? 'pytanie' : 'ankietę'}</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-300 hover:scale-110 active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Title - Full Width */}
            <div className="md:col-span-2 bg-gradient-to-br from-gray-800/50 to-gray-800/30 rounded-lg p-4 border border-gray-700/50">
              <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
              <p className="text-gray-400 text-sm">
                Udostępnij {type === 'poll' ? 'to pytanie' : 'tę ankietę'} innym osobom
              </p>
            </div>


            {/* QR Code - Tile */}
            <div className="bg-gradient-to-br from-blue-900/30 to-purple-900/30 rounded-lg p-4 border border-blue-500/30 hover:border-blue-500/50 transition-all duration-200">
              <div className="flex items-center space-x-2 mb-3">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-3v2a8 8 0 01-8-8V9a8 8 0 018-8h3v1m6 0h-2v2m2 0a8 8 0 01-8 8h-3v-2m6 0a8 8 0 01-8-8V9a8 8 0 018-8v1" />
                </svg>
                <h4 className="text-sm font-semibold text-white">Kod QR</h4>
              </div>
              
              <div className="text-center mb-3">
                <div className="inline-block p-4 bg-white rounded-lg cursor-pointer hover:scale-105 transition-transform duration-200" onClick={() => setShowZoomedQR(true)}>
                  {qrLoading ? (
                    <div className="w-32 h-32 bg-gray-200 rounded flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-600"></div>
                    </div>
                  ) : qrCodeDataUrl ? (
                    <img 
                      src={qrCodeDataUrl} 
                      alt="QR Code" 
                      className="w-32 h-32 rounded"
                    />
                  ) : (
                    <div className="w-32 h-32 bg-gray-200 rounded flex items-center justify-center">
                      <span className="text-gray-500 text-sm">Błąd</span>
                    </div>
                  )}
                </div>
              </div>
              
              {qrCodeDataUrl && (
                <div className="flex items-center justify-center space-x-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowZoomedQR(true);
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs transition-colors duration-200"
                  >
                    Powiększ
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadQRCode();
                    }}
                    className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded text-xs transition-colors duration-200"
                  >
                    Pobierz
                  </button>
                </div>
              )}
            </div>

            {/* Share URL - Tile */}
            <div className="bg-gradient-to-br from-emerald-900/30 to-teal-900/30 rounded-lg p-4 border border-emerald-500/30 hover:border-emerald-500/50 transition-all duration-200">
              <div className="flex items-center space-x-2 mb-3">
                <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <h4 className="text-sm font-semibold text-white">Link do udostępnienia</h4>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 px-2 py-1 bg-gray-700/50 border border-gray-600/50 rounded text-white text-xs"
                  />
                  <button
                    onClick={() => copyToClipboard(shareUrl, 'url')}
                    className={`px-2 py-1 rounded text-xs transition-colors duration-200 ${
                      copied === 'url' 
                        ? 'bg-green-600 text-white' 
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {copied === 'url' ? '✓' : 'Kopiuj'}
                  </button>
                </div>
                
                <p className="text-gray-400 text-xs">
                  Ten link pozwoli innym osobom wypełnić {type === 'poll' ? 'pytanie' : 'ankietę'}
                </p>
              </div>
            </div>

            {/* Social Media - Full Width */}
            <div className="md:col-span-2 bg-gradient-to-br from-orange-900/30 to-red-900/30 rounded-lg p-4 border border-orange-500/30 hover:border-orange-500/50 transition-all duration-200">
              <div className="flex items-center space-x-2 mb-3">
                <svg className="w-5 h-5 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C7.172 13.342 5.75 12.428 5.75 11.314c0-1.113 1.422-2.028 2.934-2.028.423 0 .816.099 1.172.28.365.185.764.373 1.208.465.445.091.887.09 1.199-.015.312-.105.568-.292.734-.439a2 2 0 003.52-1.539 2 2 0 00-1.96-2.54H15a2 2 0 00-2 2v.5M8 7h.01M16 17h.01" />
                </svg>
                <h4 className="text-sm font-semibold text-white">Udostępnij w mediach społecznościowych</h4>
              </div>
              
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`, '_blank')}
                  className="px-2 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded text-xs transition-colors duration-200"
                >
                  Twitter
                </button>
                <button
                  onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank')}
                  className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs transition-colors duration-200"
                >
                  Facebook
                </button>
                <button
                  onClick={() => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, '_blank')}
                  className="px-2 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs transition-colors duration-200"
                >
                  LinkedIn
                </button>
              </div>
            </div>

            {/* Embed Code */}
            <div className="bg-gray-800/50 rounded-lg p-2 border border-gray-700/50">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-md font-semibold text-white">Kod do osadzenia</h4>
                <button
                  onClick={generateEmbedCode}
                  className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded text-xs transition-colors duration-200"
                >
                  Generuj
                </button>
              </div>
              
              {embedCode && (
                <div className="space-y-2">
                  <textarea
                    value={embedCode}
                    readOnly
                    className="w-full px-2 py-1 bg-gray-700/50 border border-gray-600/50 rounded text-white text-xs h-16 resize-none"
                  />
                  <button
                    onClick={() => copyToClipboard(embedCode, 'embed')}
                    className={`w-full px-2 py-1 rounded text-xs transition-colors duration-200 ${
                      copied === 'embed' 
                        ? 'bg-green-600 text-white' 
                        : 'bg-purple-600 hover:bg-purple-700 text-white'
                    }`}
                  >
                    {copied === 'embed' ? '✓ Skopiowano' : 'Kopiuj kod'}
                  </button>
                  
                  <p className="text-gray-400 text-xs">
                    Wklej ten kod na swojej stronie internetowej
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-4 border-t border-gray-700/30">
          <button
            onClick={onClose}
            className="px-3 py-1 bg-gray-600 hover:bg-gray-500 text-white rounded text-xs transition-colors duration-200"
          >
            Zamknij
          </button>
        </div>
      </motion.div>

      {/* Zoomed QR Code Modal */}
      {showZoomedQR && qrCodeDataUrl && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowZoomedQR(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white rounded-xl p-8 shadow-2xl max-w-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Kod QR</h3>
              <div className="inline-block p-4 bg-white rounded-lg border-4 border-gray-900">
                <img 
                  src={qrCodeDataUrl} 
                  alt="QR Code" 
                  className="w-64 h-64 rounded"
                />
              </div>
              <p className="text-gray-600 text-sm mt-4 mb-4">
                Zeskanuj ten kod, aby szybko udostępnić {type === 'poll' ? 'pytanie' : 'ankietę'}
              </p>
              <div className="flex items-center justify-center space-x-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadQRCode();
                  }}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors duration-200"
                >
                  Pobierz QR
                </button>
                <button
                  onClick={() => setShowZoomedQR(false)}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm transition-colors duration-200"
                >
                  Zamknij
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}
