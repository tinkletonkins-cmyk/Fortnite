import React, { useEffect, useState, useRef } from 'react';
import { Loader2, MoreHorizontal, ArrowLeft, Search, X, Palette, Check, RotateCcw, Clock, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    aistudio?: {
      openSelectKey?: () => Promise<boolean | void>;
    };
  }
}

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

type UIState = 'IDLE' | 'GENERATING' | 'DONE';

const CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+';

const COLOR_PRESETS = [
  { name: 'Yellow', hex: '#FAE125' },
  { name: 'Parchment', hex: '#F5EFEB' },
  { name: 'Sage', hex: '#E2ECE9' },
  { name: 'Sky', hex: '#E3EDF7' },
  { name: 'Lavender', hex: '#EFE6F7' },
  { name: 'Rose', hex: '#FCEBEB' },
  { name: 'Buttercream', hex: '#FFF2C5' },
  { name: 'Mint', hex: '#D8F3DC' },
  { name: 'Peach', hex: '#FFE5D9' },
  { name: 'Latte', hex: '#EFE7DA' },
  { name: 'Lilac', hex: '#E8DFF5' },
  { name: 'Olive', hex: '#DDE4D2' },
  { name: 'Clay', hex: '#E7CBA9' },
  { name: 'Steel', hex: '#4A5568' },
  { name: 'Forest', hex: '#1B2A26' },
  { name: 'Dark', hex: '#1C1C21' },
];

function getContrastColors(hex: string) {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2) || '00', 16);
  const g = parseInt(cleanHex.substring(2, 4) || '00', 16);
  const b = parseInt(cleanHex.substring(4, 6) || '00', 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  const isDark = yiq < 128;
  return {
    isDark,
    textColor: isDark ? '#F3F4F6' : '#333333',
    borderColor: isDark ? '#FFFFFF' : '#000000',
    placeholderColor: isDark ? 'rgba(243, 244, 246, 0.5)' : 'rgba(51, 51, 51, 0.5)',
    secondaryTextColor: isDark ? 'rgba(243, 244, 246, 0.4)' : 'rgba(51, 51, 51, 0.3)',
    popoverBg: isDark ? '#26262D' : '#FFFFFF',
    popoverText: isDark ? '#FFFFFF' : '#000000',
    popoverBorder: isDark ? '#FFFFFF' : '#000000',
  };
}

const ColorPalettePopover = ({
  bgColor,
  setBgColor,
  onClose,
  contrast,
}: {
  bgColor: string;
  setBgColor: (color: string) => void;
  onClose: () => void;
  contrast: ReturnType<typeof getContrastColors>;
}) => {
  const [hexInput, setHexInput] = useState(bgColor);

  useEffect(() => {
    setHexInput(bgColor);
  }, [bgColor]);

  const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setHexInput(val);
    if (/^#([0-9A-F]{3}){1,2}$/i.test(val)) {
      setBgColor(val);
    }
  };

  return (
    <>
      <div 
        className="fixed inset-0 z-40" 
        onClick={onClose} 
      />

      <motion.div
        initial={{ opacity: 0, y: -6, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6, scale: 0.96 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        className="absolute left-0 top-full mt-2 w-[290px] sm:w-[320px] p-3.5 border-[2.5px] z-50 flex flex-col gap-3 font-sans select-none text-left"
        style={{
          borderColor: contrast.borderColor,
          backgroundColor: bgColor,
          color: contrast.textColor,
          boxShadow: `4px 4px 0px 0px ${contrast.borderColor}`,
        }}
      >
        <div className="flex items-center justify-between border-b-[2px] pb-2 font-mono" style={{ borderColor: contrast.borderColor }}>
          <span className="font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" /> Canvas Palette
          </span>
          <div className="flex items-center gap-2">
            {bgColor.toUpperCase() !== '#FAE125' && (
              <button
                onClick={() => {
                  setBgColor('#FAE125');
                  setHexInput('#FAE125');
                }}
                className="text-[10px] font-bold uppercase underline hover:opacity-75 transition-opacity"
              >
                Reset
              </button>
            )}
            <button 
              onClick={onClose} 
              className="p-0.5 hover:opacity-75 transition-opacity flex items-center justify-center"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 16 Swatches Grid */}
        <div className="grid grid-cols-4 gap-2 pt-0.5">
          {COLOR_PRESETS.map((preset) => {
            const isSelected = bgColor.toLowerCase() === preset.hex.toLowerCase();
            const swatchContrast = getContrastColors(preset.hex);
            return (
              <button
                key={preset.hex}
                onClick={() => {
                  setBgColor(preset.hex);
                  setHexInput(preset.hex);
                }}
                className="group flex flex-col items-center gap-1 focus:outline-none"
                title={preset.name}
              >
                <div
                  className={`w-9 h-9 border-[2px] flex items-center justify-center transition-all ${
                    isSelected ? 'scale-105 shadow-[2px_2px_0px_0px_#000]' : 'hover:scale-105'
                  }`}
                  style={{
                    backgroundColor: preset.hex,
                    borderColor: contrast.borderColor,
                  }}
                >
                  {isSelected && (
                    <Check className="w-4 h-4 stroke-[3]" style={{ color: swatchContrast.textColor }} />
                  )}
                </div>
                <span className="text-[9px] font-mono font-medium opacity-80 truncate max-w-full">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Hex / Color Picker input */}
        <div 
          className="flex items-center justify-between pt-2 border-t-[2px] font-mono text-xs" 
          style={{ borderColor: contrast.borderColor }}
        >
          <span className="font-semibold text-[10px] uppercase tracking-wider opacity-80">Custom HEX</span>
          <label 
            className="flex items-center gap-2 border-[2px] px-2 py-0.5 cursor-pointer transition-colors"
            style={{ borderColor: contrast.borderColor, backgroundColor: bgColor }}
          >
            <div 
              className="w-3.5 h-3.5 border border-black/40" 
              style={{ backgroundColor: bgColor }} 
            />
            <input
              type="color"
              value={bgColor.startsWith('#') && bgColor.length === 7 ? bgColor : '#FAE125'}
              onChange={(e) => {
                setBgColor(e.target.value);
                setHexInput(e.target.value);
              }}
              className="sr-only"
            />
            <input
              type="text"
              value={hexInput}
              onChange={handleHexChange}
              maxLength={7}
              className="w-16 bg-transparent font-mono font-bold uppercase focus:outline-none text-xs"
              style={{ color: contrast.textColor }}
            />
          </label>
        </div>
      </motion.div>
    </>
  );
};

const SearchHistoryDropdown = ({
  history,
  onSelect,
  onRemove,
  onClear,
  onClose,
  contrast,
  bgColor,
}: {
  history: string[];
  onSelect: (item: string) => void;
  onRemove: (item: string, e: React.MouseEvent) => void;
  onClear: () => void;
  onClose: () => void;
  contrast: ReturnType<typeof getContrastColors>;
  bgColor: string;
}) => {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: -6, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6, scale: 0.98 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        className="absolute left-0 top-full mt-2 w-full border-[2.5px] z-50 p-3 flex flex-col gap-2.5 font-sans text-left"
        style={{
          borderColor: contrast.borderColor,
          backgroundColor: bgColor,
          color: contrast.textColor,
          boxShadow: `4px 4px 0px 0px ${contrast.borderColor}`,
        }}
      >
        <div className="flex items-center justify-between border-b-[2px] pb-2 font-mono text-xs" style={{ borderColor: contrast.borderColor }}>
          <span className="font-bold text-[10px] uppercase tracking-wider flex items-center gap-1.5 opacity-80">
            <Clock className="w-3.5 h-3.5" /> Recent Searches
          </span>
          {history.length > 0 && (
            <button
              onClick={onClear}
              className="text-[10px] font-bold uppercase underline hover:opacity-70 transition-opacity"
            >
              Clear All
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="py-3 text-center text-xs font-mono opacity-50">
            No search history yet
          </div>
        ) : (
          <div className="flex flex-col gap-1 max-h-[200px] overflow-y-auto pr-0.5">
            {history.map((item, idx) => (
              <div
                key={idx}
                onClick={() => {
                  onSelect(item);
                  onClose();
                }}
                className="group flex items-center justify-between px-2.5 py-2 border border-transparent hover:border-black/30 dark:hover:border-white/30 cursor-pointer transition-all"
                style={{
                  backgroundColor: contrast.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                }}
              >
                <div className="flex items-center gap-2 truncate pr-2">
                  <Clock className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 shrink-0" />
                  <span className="text-sm font-medium truncate">{item}</span>
                </div>
                <button
                  onClick={(e) => onRemove(item, e)}
                  className="p-1 opacity-40 hover:opacity-100 hover:text-red-500 transition-opacity shrink-0"
                  title="Remove from history"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </>
  );
};

const ScrambleParagraph = ({ text, isSearching }: { text: string, isSearching: boolean, key?: any }) => {
  const [displayText, setDisplayText] = useState(text);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isSearching) {
      interval = setInterval(() => {
        setDisplayText(prev => {
          let scrambled = '';
          const chars = prev.length > 0 ? prev : text;
          for (let i = 0; i < chars.length; i++) {
             if (chars[i] === ' ') scrambled += ' ';
             else scrambled += CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
          }
          return scrambled;
        });
      }, 50);
    } else {
      let frame = 0;
      const step = Math.max(1, Math.floor(text.length / 20));
      interval = setInterval(() => {
        setDisplayText(() => {
          let next = '';
          for (let i = 0; i < text.length; i++) {
            if (i < frame) {
              next += text[i];
            } else {
              next += text[i] === ' ' ? ' ' : CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
            }
          }
          return next;
        });
        frame += step;
        if (frame > text.length) {
          clearInterval(interval);
          setDisplayText(text);
        }
      }, 30);
    }
    return () => clearInterval(interval);
  }, [isSearching, text]);

  return <p className="text-justify mb-8">{displayText}</p>;
};

const PixelArtLoader = () => {
  const COLS = 7;
  const ROWS = 9;
  
  const [pixels, setPixels] = useState(() => Array.from({length: ROWS * COLS}, (_, i) => ({
    r: Math.floor(i / COLS),
    c: i % COLS,
    active: false,
    color: '#000',
    char: ''
  })));

  useEffect(() => {
    const update = () => {
      setPixels(prev => prev.map(p => {
        const dx = p.c - COLS / 2;
        const dy = p.r - ROWS / 2;
        // make an irregular shape
        const isActive = Math.random() > 0.1 && (dx*dx*1.8 + dy*dy < 14);
        if (isActive) {
          const isWhite = Math.random() < 0.25 && p.c <= COLS / 2; // mostly white on the left side
          const shades = ['#4a4a4a', '#5c5c5c', '#6d6d6d', '#7e7e7e', '#8f8f8f', '#a1a1a1'];
          return {
            ...p,
            active: true,
            color: isWhite ? '#ffffff' : shades[Math.floor(Math.random() * shades.length)],
            char: isWhite ? Math.floor(Math.random() * 10).toString() : ''
          };
        } else {
          return { ...p, active: false };
        }
      }));
    };
    
    update();
    const interval = setInterval(update, 150); // flickering effect
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="flex pointer-events-none"
    >
      <div 
        className="grid gap-[1px]" 
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, width: '70px', height: '90px' }}
      >
        {pixels.map((p, i) => (
          <div 
            key={i} 
            className="flex items-center justify-center text-[10px] font-mono leading-none font-bold overflow-hidden"
            style={{
              backgroundColor: p.active ? p.color : 'transparent',
              color: p.color === '#ffffff' ? '#000000' : 'transparent',
            }}
          >
            {p.char}
          </div>
        ))}
      </div>
    </motion.div>
  );
};

export default function App() {
  const [rects, setRects] = useState<Rect[]>([]);
  const [uiState, setUiState] = useState<UIState>('IDLE');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [selectionText, setSelectionText] = useState('');
  const [headerText, setHeaderText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const autoTypeActive = useRef(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [articleParagraphs, setArticleParagraphs] = useState<string[]>([]);
  const [showWelcome, setShowWelcome] = useState(true);
  const [hasLinkedKey, setHasLinkedKey] = useState(false);

  const [bgColor, setBgColor] = useState(() => {
    try {
      return localStorage.getItem('peek_bg_color') || '#FAE125';
    } catch (e) {
      return '#FAE125';
    }
  });
  const [showPalette, setShowPalette] = useState(false);

  useEffect(() => {
    document.body.style.backgroundColor = bgColor;
    try {
      localStorage.setItem('peek_bg_color', bgColor);
    } catch (e) {}
  }, [bgColor]);

  const contrast = getContrastColors(bgColor);

  const handleEnterClick = async () => {
    if (!hasLinkedKey) {
      if (window.aistudio && window.aistudio.openSelectKey) {
        const success = await window.aistudio.openSelectKey();
        if (success !== false) {
          setHasLinkedKey(true);
          setShowWelcome(false);
        }
        return;
      } else {
        console.warn("AI Studio native context not found.");
      }
    }
    setShowWelcome(false);
  };

  const uiStateRef = useRef(uiState);
  uiStateRef.current = uiState;

  const rectsRef = useRef(rects);
  rectsRef.current = rects;

  const isMouseDownRef = useRef(isMouseDown);
  isMouseDownRef.current = isMouseDown;

  const selectionTextRef = useRef(selectionText);
  selectionTextRef.current = selectionText;

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (showWelcome) return;
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        inputRef.current?.focus();
        setHeaderText((prev) => {
          autoTypeActive.current = false;
          setIsTyping(false);
          return prev.slice(0, -1);
        });
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        inputRef.current?.focus();
        setHeaderText((prev) => {
          autoTypeActive.current = false;
          setIsTyping(false);
          return prev + e.key;
        });
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [showWelcome]);

  useEffect(() => {
    if (showWelcome) return;

    let timeout: NodeJS.Timeout;
    const textToType = 'Type something here';
    let currentIndex = 0;

    const typeNextChar = () => {
      if (!autoTypeActive.current) {
        setIsTyping(false);
        return;
      }
      if (currentIndex < textToType.length) {
        setHeaderText(textToType.substring(0, currentIndex + 1));
        currentIndex++;
        const delay = Math.random() * 120 + 30; // irregular delay
        timeout = setTimeout(typeNextChar, delay);
      } else {
        setIsTyping(false);
      }
    };

    timeout = setTimeout(typeNextChar, 500);
    return () => clearTimeout(timeout);
  }, [showWelcome]);

  useEffect(() => {
    const handleSelectionChange = () => {
      // Don't clear selection UI while generating
      if (uiStateRef.current === 'GENERATING') {
        return;
      }
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) {
        setRects([]);
        setSelectionText('');
        if (uiStateRef.current !== 'IDLE') {
          setUiState('IDLE');
          setImageUrl(null);
          setExplanation(null);
        }
        return;
      }

      const range = selection.getRangeAt(0);
      const domRects = Array.from(range.getClientRects());
      setRects(domRects.map((r) => ({
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      })));
      setSelectionText(selection.toString());
    };

    const handleMouseDown = (e: MouseEvent) => {
      setIsMouseDown(true);
    };

    const handleMouseUp = () => {
      setIsMouseDown(false);
    };

    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousemove', handleMouseMove);

    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  useEffect(() => {
    if (rects.length > 0 && selectionText.trim().length > 0) {
      // Debounce the trigger by 400ms to allow drag selection to finish or pause
      const timeoutId = setTimeout(() => {
        if (uiStateRef.current === 'IDLE') {
          setUiState('GENERATING');
          
          fetch('/api/generate-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: selectionText })
          })
          .then(r => r.json())
          .then(data => {
            if (data.imageUrl && uiStateRef.current === 'GENERATING') {
              setImageUrl(data.imageUrl);
              setExplanation(data.explanation || null);
              setUiState('DONE');
            } else if (data.error && uiStateRef.current === 'GENERATING') {
               setUiState('IDLE');
               console.error(data.error);
            }
          })
          .catch(err => {
            console.error(err);
            if (uiStateRef.current === 'GENERATING') {
               setUiState('IDLE');
            }
          });
        }
      }, 400);
      return () => clearTimeout(timeoutId);
    }
  }, [rects, selectionText]);

  const showTooltip = uiState === 'GENERATING' || uiState === 'DONE';

  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('peek_search_history');
      return saved ? JSON.parse(saved) : ['Quantum Computing', 'Photosynthesis', 'Artificial Intelligence', 'Renaissance Art'];
    } catch (e) {
      return ['Quantum Computing', 'Photosynthesis', 'Artificial Intelligence'];
    }
  });
  const [showHistory, setShowHistory] = useState(false);

  const addToHistory = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 10);
      try {
        localStorage.setItem('peek_search_history', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  const removeFromHistory = (itemToRemove: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSearchHistory((prev) => {
      const updated = prev.filter((item) => item !== itemToRemove);
      try {
        localStorage.setItem('peek_search_history', JSON.stringify(updated));
      } catch (err) {}
      return updated;
    });
  };

  const clearAllHistory = () => {
    setSearchHistory([]);
    try {
      localStorage.removeItem('peek_search_history');
    } catch (err) {}
  };

  const handleSearch = async (query: string) => {
    if (!query.trim()) return;
    addToHistory(query);
    setIsSearching(true);
    
    if (articleParagraphs.length === 0) {
      setArticleParagraphs([
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras cursus quam vel diam egestas, non elementum turpis finibus. Sed feugiat, justo accumsan feugiat sagittis, enim ex hendrerit turpis, auctor finibus eros odio ut purus. Sed sit amet mi tristique, fermentum elit id, mollis neque.",
        "Curabitur facilisis varius enim ac dictum. Pellentesque suscipit tortor ac ex interdum, et interdum eros vulputate. Quisque tristique magna eu congue eleifend.",
        "Integer laoreet congue elit, vel dignissim lorem feugiat non. Cras pellentesque lectus a iaculis porta. Nunc sit amet lorem auctor, mattis risus ac, mollis turpis."
      ]);
    }

    try {
      const res = await fetch('/api/generate-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (data.title && data.paragraphs) {
        // We do not overwrite the header text anymore
        setArticleParagraphs(data.paragraphs);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className={`w-full min-h-screen ${showTooltip && uiState === 'GENERATING' ? 'cursor-none' : ''}`}>
      <div 
        className={`w-full max-w-[600px] mx-auto px-8 sm:px-16 min-h-screen pt-10 pb-24 font-sans leading-relaxed text-lg relative flex flex-col transition-colors duration-300 ${
          showTooltip ? 'sm:opacity-40' : ''
        }`}
        style={{ backgroundColor: bgColor, color: contrast.textColor }}
      >
        {showWelcome ? (
          <div className="flex-1 flex flex-col justify-center gap-[12px] relative">
            <div className="absolute top-0 left-0 z-30">
              <div className="relative">
                <button
                  onClick={() => setShowPalette(prev => !prev)}
                  className="p-3 border-[2.5px] flex items-center justify-center transition-colors hover:opacity-80 active:scale-95"
                  style={{ borderColor: contrast.borderColor, backgroundColor: bgColor, color: contrast.textColor }}
                  title="Change Canvas Color"
                >
                  <Palette className="w-5 h-5" />
                </button>

                <AnimatePresence>
                  {showPalette && (
                    <ColorPalettePopover
                      bgColor={bgColor}
                      setBgColor={setBgColor}
                      onClose={() => setShowPalette(false)}
                      contrast={contrast}
                    />
                  )}
                </AnimatePresence>
              </div>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight">
              Welcome to <span className="block sm:inline">peek-a-word</span>
            </h1>
            <p className="text-xl leading-relaxed font-medium">
              Enjoy the interactive reading experience where you can highlight any word to get an instant definition with contextual images.
            </p>
            <button 
              onClick={handleEnterClick}
              className="w-full h-[56px] border-[2.5px] font-semibold text-lg transition-colors"
              style={{
                borderColor: contrast.borderColor,
                backgroundColor: bgColor,
                color: contrast.textColor
              }}
            >
              Enter
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center h-[56px] gap-2 sm:gap-2.5 relative">
              <div className="relative shrink-0">
                <button
                  onClick={() => setShowPalette(prev => !prev)}
                  className="h-[56px] aspect-square flex items-center justify-center border-[2.5px] transition-colors hover:opacity-80 active:scale-95"
                  style={{ borderColor: contrast.borderColor, backgroundColor: bgColor, color: contrast.textColor }}
                  title="Change Canvas Color"
                >
                  <Palette className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>

                <AnimatePresence>
                  {showPalette && (
                    <ColorPalettePopover
                      bgColor={bgColor}
                      setBgColor={setBgColor}
                      onClose={() => setShowPalette(false)}
                      contrast={contrast}
                    />
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={() => setShowWelcome(true)}
                className="h-full aspect-square flex items-center justify-center border-[2.5px] shrink-0 transition-colors hover:opacity-80 active:scale-95"
                style={{ borderColor: contrast.borderColor, backgroundColor: bgColor, color: contrast.textColor }}
                title="Back to Welcome"
              >
                <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
              
              <div 
                className="flex-1 h-full border-[2.5px] flex items-center px-3 sm:px-4 relative transition-colors"
                style={{ borderColor: contrast.borderColor, backgroundColor: bgColor }}
              >
                <input
                  ref={inputRef}
                  autoFocus
                  value={headerText}
                  onChange={(e) => {
                    autoTypeActive.current = false;
                    setIsTyping(false);
                    setHeaderText(e.target.value);
                  }}
                  onFocus={() => {
                    autoTypeActive.current = false;
                    setIsTyping(false);
                    setShowHistory(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setShowHistory(false);
                      handleSearch(headerText);
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="Type something here"
                  className="w-full bg-transparent focus:outline-none text-lg sm:text-xl font-medium transition-colors pr-6"
                  style={{ color: contrast.textColor }}
                  spellCheck={false}
                />

                <button
                  type="button"
                  onClick={() => setShowHistory(prev => !prev)}
                  className="p-1 opacity-60 hover:opacity-100 transition-opacity"
                  title="Search History"
                >
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: contrast.textColor }} />
                </button>

                <AnimatePresence>
                  {showHistory && (
                    <SearchHistoryDropdown
                      history={searchHistory}
                      onSelect={(item) => {
                        setHeaderText(item);
                        handleSearch(item);
                      }}
                      onRemove={removeFromHistory}
                      onClear={clearAllHistory}
                      onClose={() => setShowHistory(false)}
                      contrast={contrast}
                      bgColor={bgColor}
                    />
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={() => {
                  setShowHistory(false);
                  if (articleParagraphs.length > 0) {
                    setHeaderText('');
                    setArticleParagraphs([]);
                    inputRef.current?.focus();
                  } else {
                    handleSearch(headerText);
                  }
                }}
                className="h-full aspect-square flex items-center justify-center border-[2.5px] shrink-0 transition-colors hover:opacity-80 active:scale-95"
                style={{ borderColor: contrast.borderColor, backgroundColor: bgColor, color: contrast.textColor }}
              >
                {articleParagraphs.length > 0 ? (
                  <X className="w-5 h-5 sm:w-6 sm:h-6" />
                ) : (
                  <Search className="w-5 h-5 sm:w-6 sm:h-6" />
                )}
              </button>
            </div>

            {articleParagraphs.map((p, i) => (
              <ScrambleParagraph key={i} text={p} isSearching={isSearching} />
            ))}
          </>
        )}
      </div>

      <AnimatePresence>
        {showTooltip && (
          <>
            {/* Desktop Tooltip */}
            <div
              className="fixed hidden sm:flex pointer-events-none z-40 items-start gap-3 transition-transform duration-[50ms]"
              style={{
                left: mousePos.x,
                top: mousePos.y,
                transform: `translate(16px, 16px)`
              }}
            >
              {uiState === 'GENERATING' && (
                <>
                  <PixelArtLoader />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    transition={{ duration: 0.2, type: 'spring', bounce: 0.4 }}
                    className="overflow-hidden pointer-events-none flex flex-col w-[304px] bg-black rounded-2xl rounded-tl-none p-5"
                  >
                    <div className="pb-5 shrink-0 flex flex-col gap-2.5">
                      <div className="h-4 bg-gray-300 rounded-xl w-full animate-pulse flex-shrink-0"></div>
                      <div className="h-4 bg-gray-300 rounded-xl w-11/12 animate-pulse flex-shrink-0"></div>
                      <div className="h-4 bg-gray-300 rounded-xl w-4/5 animate-pulse flex-shrink-0"></div>
                    </div>
                    <div className="w-full h-48 sm:h-56 shrink-0 bg-gray-400 rounded-xl animate-pulse"></div>
                  </motion.div>
                </>
              )}
              {uiState === 'DONE' && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ duration: 0.2, type: 'spring', bounce: 0.4 }}
                  className="overflow-hidden pointer-events-none flex flex-col w-[320px] bg-black rounded-2xl rounded-tl-none p-5"
                >
                  {explanation && (
                    <div className="pb-5 shrink-0">
                      <p className="text-sm text-white leading-relaxed font-medium">
                        {explanation}
                      </p>
                    </div>
                  )}
                  {imageUrl && (
                    <div className="w-full h-48 sm:h-56 shrink-0 bg-gray-900 flex items-center justify-center overflow-hidden rounded-xl">
                      <img src={imageUrl} alt="Generated visual context" className="w-full h-full object-cover" />
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            {/* Mobile Bottom Sheet */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-x-0 bottom-0 z-50 flex sm:hidden flex-col bg-white rounded-t-3xl p-6 shadow-[0_-10px_40px_rgba(0,0,0,0.15)] pointer-events-auto"
              style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
            >
              <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6"></div>
              {uiState === 'GENERATING' && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2.5 mb-4">
                    <div className="h-4 bg-gray-200 rounded-xl w-full animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded-xl w-11/12 animate-pulse"></div>
                    <div className="h-4 bg-gray-200 rounded-xl w-4/5 animate-pulse"></div>
                  </div>
                  <div className="w-full h-48 bg-gray-200 rounded-xl animate-pulse"></div>
                </div>
              )}
              {uiState === 'DONE' && (
                <div className="flex flex-col gap-4">
                  {explanation && (
                    <div className="text-base text-gray-800 leading-relaxed font-medium mb-2">
                      {explanation}
                    </div>
                  )}
                  {imageUrl && (
                    <div className="w-full h-48 bg-gray-50 flex items-center justify-center overflow-hidden rounded-xl">
                      <img src={imageUrl} alt="Generated visual context" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

