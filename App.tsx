import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import type { View, AnalysisResult, Prediction, AbacaGrade, AbacaDetails } from './types';
import BottomNav from './components/BottomNav';
import CameraView from './components/CameraView';
import ResultsView from './components/ResultsView';
import AllGradesView from './components/AllGradesView'; // Import the new component
import TermsAndConditionsModal from './components/TermsAndConditionsModal'; // New import
import SearchResultsView from './components/SearchResultsView'; // New import for search results view
import { getFiberDetails } from './services/geminiService'; // Changed to getFiberDetails
import { InformationCircleIcon, SearchIcon, UploadIcon, CameraIcon, ChevronLeftIcon, ChevronRightIcon, TranslateIcon, ChevronDownIcon } from './components/Icons';
import { I18nProvider, useTranslation } from './i18n/i18nContext';
import { LanguageKey } from './i18n/translations';

interface HomeViewProps {
  onCameraClick: () => void;
  onViewAllGradesClick: () => void;
  abacaGrades: typeof abacaGradesData;
  pinaGrades: typeof pinaGradesData;
  onOpenTermsModal: () => void;
  onSearchGradeClick: (fiberType: 'abaca' | 'pina', grade: string, imageUrl: string) => void; // New prop for search
}

// Data is now defined outside HomeView to be accessible by AppContent
const abacaGradesData = [
    { grade: 'S2', price: '$2.80 - $3.10', imageUrl: 'https://placehold.co/300x300/18181b/4ade80/png?text=S2' },
    { grade: 'G', price: '$2.10 - $2.45', imageUrl: 'https://placehold.co/300x300/18181b/4ade80/png?text=G' },
    { grade: 'M1', price: '$1.90 - $2.20', imageUrl: 'https://placehold.co/300x300/18181b/4ade80/png?text=M1' },
    { grade: 'JK', price: '$1.65 - $1.95', imageUrl: 'https://placehold.co/300x300/18181b/4ade80/png?text=JK' },
    { grade: 'EF', price: '$1.50 - $1.75', imageUrl: 'https://placehold.co/300x300/18181b/4ade80/png?text=EF' },
    { grade: 'S3', price: '$2.50 - $2.80', imageUrl: 'https://placehold.co/300x300/18181b/4ade80/png?text=S3' },
];

const pinaGradesData = [
    { grade: 'Lino', price: '$20 - $25 /m', imageUrl: 'https://placehold.co/300x300/18181b/facc15/png?text=Lino' },
    { grade: 'Bastos', price: '$15 - $20 /m', imageUrl: 'https://placehold.co/300x300/18181b/facc15/png?text=Bastos' },
    { grade: 'Seda', price: '$25 - $30 /m', imageUrl: 'https://placehold.co/300x300/18181b/facc15/png?text=Seda' },
    { grade: 'Jusi', price: '$18 - $22 /m', imageUrl: 'https://placehold.co/300x300/18181b/facc15/png?text=Jusi' }
];


const HomeView: React.FC<HomeViewProps> = ({ onCameraClick, onViewAllGradesClick, abacaGrades, pinaGrades, onOpenTermsModal, onSearchGradeClick }) => {
  const { translate, language, setLanguage } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGradeType, setActiveGradeType] = useState('abaca');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);

  const currentGrades = activeGradeType === 'abaca' ? abacaGrades : pinaGrades;

  const allFiberGrades = useMemo(() => {
    return [
      ...abacaGrades.map(grade => ({ ...grade, type: 'abaca' })),
      ...pinaGrades.map(grade => ({ ...grade, type: 'pina' }))
    ];
  }, [abacaGrades, pinaGrades]);

  const filteredGrades = useMemo(() => {
    if (!searchQuery) return [];
    const lowerCaseQuery = searchQuery.toLowerCase();
    return allFiberGrades.filter(item =>
      item.grade.toLowerCase().includes(lowerCaseQuery)
    );
  }, [searchQuery, allFiberGrades]);


  const checkArrows = useCallback(() => {
    const el = scrollContainerRef.current;
    if (el) {
      const isScrollable = el.scrollWidth > el.clientWidth;
      setShowLeftArrow(el.scrollLeft > 0);
      setShowRightArrow(isScrollable && el.scrollLeft < el.scrollWidth - el.clientWidth - 1);
    } else {
      setShowLeftArrow(false);
      setShowRightArrow(false);
    }
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const timeoutId = setTimeout(() => {
      checkArrows();
      // Scroll to the end after checking arrows initially
      if (el.scrollWidth > el.clientWidth) {
        el.scrollLeft = el.scrollWidth - el.clientWidth;
        checkArrows(); // Re-check arrows after scrolling to update state
      }
    }, 100); // Small delay to ensure content has rendered and scrollWidth is accurate

    window.addEventListener('resize', checkArrows);
    el.addEventListener('scroll', checkArrows); // Add listener for manual scroll

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', checkArrows);
      el.removeEventListener('scroll', checkArrows); // Clean up scroll listener
    };
  }, [currentGrades, checkArrows]);

  const handleScroll = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (el) {
      const scrollAmount = el.clientWidth * 0.8;
      el.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  const handleLanguageChange = (lang: LanguageKey) => {
    setLanguage(lang);
    setShowLanguageDropdown(false);
  };

  return (
    <div className="w-full h-full bg-black text-white flex flex-col font-sans">
      {/* Top Navigation */}
      <header className="p-6 flex-shrink-0">
        <div className="flex items-center w-full">
          <button onClick={onOpenTermsModal} className="p-2 text-gray-400 hover:text-white transition-colors" aria-label={translate('common.info')}>
            <InformationCircleIcon className="w-7 h-7" />
          </button>
          <div className="relative flex items-center flex-grow ml-4">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <SearchIcon className="w-5 h-5 text-gray-500" />
            </span>
            <input
              type="search"
              placeholder={translate('common.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-white placeholder-gray-500 text-sm rounded-full focus:ring-green-500 focus:border-green-500 block w-full pl-10 p-2.5 transition-all"
              aria-label={translate('common.searchPlaceholder')}
            />
            {searchQuery && filteredGrades.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto">
                {filteredGrades.map((item, index) => (
                  <button
                    key={item.grade + item.type + index}
                    onClick={() => {
                      onSearchGradeClick(item.type as 'abaca' | 'pina', item.grade, item.imageUrl);
                      setSearchQuery(''); // Clear search after click
                    }}
                    className="block w-full text-left px-4 py-2 text-sm text-white hover:bg-gray-700 transition-colors"
                  >
                    {item.grade} ({item.type === 'abaca' ? translate('home.abaca') : translate('home.pina')})
                  </button>
                ))}
              </div>
            )}
            {searchQuery && filteredGrades.length === 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-10 p-3 text-sm text-gray-400">
                {translate('common.noSearchResults')}
              </div>
            )}
          </div>
          <div className="relative ml-2">
            <button
              onClick={() => setShowLanguageDropdown(!showLanguageDropdown)}
              className="p-2 text-gray-400 hover:text-white transition-colors flex items-center"
              aria-label="Select Language"
              aria-expanded={showLanguageDropdown}
            >
              <TranslateIcon className="w-7 h-7" />
              <ChevronDownIcon className={`w-4 h-4 ml-1 transition-transform ${showLanguageDropdown ? 'rotate-180' : ''}`} />
            </button>
            {showLanguageDropdown && (
              <div className="absolute right-0 mt-2 w-32 bg-gray-800 rounded-md shadow-lg z-20">
                <button
                  onClick={() => handleLanguageChange('en')}
                  className={`block w-full text-left px-4 py-2 text-sm rounded-t-md ${language === 'en' ? 'bg-green-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                >
                  {translate('common.english')}
                </button>
                <button
                  onClick={() => handleLanguageChange('tl')}
                  className={`block w-full text-left px-4 py-2 text-sm rounded-b-md ${language === 'tl' ? 'bg-green-600 text-white' : 'text-gray-300 hover:bg-gray-700'}`}
                >
                  {translate('common.tagalog')}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex flex-col items-center px-6 pt-6 pb-32 overflow-y-auto custom-scrollbar">
        <div className="w-full max-w-sm flex justify-around items-center gap-4">
           <button onClick={onCameraClick} className="flex flex-col items-center justify-center p-4 w-1/2 bg-gray-800 rounded-2xl hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500">
             <UploadIcon className="w-10 h-10 text-green-400 mb-2" />
             <span className="font-semibold text-white">{translate('common.upload')}</span>
           </button>
           <button onClick={onCameraClick} className="flex flex-col items-center justify-center p-4 w-1/2 bg-gray-800 rounded-2xl hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500">
             <CameraIcon className="w-10 h-10 text-green-400 mb-2" />
             <span className="font-semibold text-white">{translate('common.scan')}</span>
           </button>
        </div>

        {/* How to Scan Your Fiber Guide */}
        <section className="w-full max-w-sm mt-8 pb-8">
            <h2 className="text-xl font-bold text-gray-200 mb-4">{translate('home.howToScanTitle')}</h2>
            <div className="grid grid-cols-1 gap-4">
                <div className="flex items-center p-4 bg-gray-800 rounded-xl shadow-md">
                    <div className="p-3 bg-green-500/20 rounded-full flex-shrink-0 mr-4">
                        <span className="w-6 h-6 text-green-500 flex items-center justify-center text-lg">◎</span>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white">{translate('home.prepareSampleTitle')}</h3>
                        <p className="text-gray-300 text-sm">{translate('home.prepareSampleDesc')}</p>
                    </div>
                </div>
                <div className="flex items-center p-4 bg-gray-800 rounded-xl shadow-md">
                    <div className="p-3 bg-green-500/20 rounded-full flex-shrink-0 mr-4">
                        <span className="w-6 h-6 text-green-500 flex items-center justify-center text-lg">▭</span>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white">{translate('home.frameFiberTitle')}</h3>
                        <p className="text-gray-300 text-sm">{translate('home.frameFiberDesc')}</p>
                    </div>
                </div>
                <div className="flex items-center p-4 bg-gray-800 rounded-xl shadow-md">
                    <div className="p-3 bg-green-500/20 rounded-full flex-shrink-0 mr-4">
                        <span className="w-6 h-6 text-green-500 flex items-center justify-center text-lg">◉</span>
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-white">{translate('home.tapToScanTitle')}</h3>
                        <p className="text-gray-300 text-sm">{translate('home.tapToScanDesc')}</p>
                    </div>
                </div>
            </div>
        </section>

        <section className="w-full max-w-sm mt-0 mb-8">
            <h2 className="text-xl font-bold text-gray-200 mb-2">{translate('home.allGradesTitle')}</h2>
            <div className="flex items-center mb-4 justify-between">
                <div className="flex items-center bg-gray-800 rounded-full p-1">
                    <button 
                        onClick={() => setActiveGradeType('abaca')}
                        className={`px-3 py-1 text-sm font-semibold rounded-full transition-colors ${activeGradeType === 'abaca' ? 'bg-green-500 text-white' : 'text-gray-400 hover:bg-gray-700'}`}
                    >
                        {translate('home.abaca')}
                    </button>
                    <button 
                        onClick={() => setActiveGradeType('pina')}
                        className={`px-3 py-1 text-sm font-semibold rounded-full transition-colors ${activeGradeType === 'pina' ? 'bg-green-500 text-white' : 'text-gray-400 hover:bg-gray-700'}`}
                    >
                        {translate('home.pina')}
                    </button>
                </div>
                <button
                  onClick={onViewAllGradesClick} // Attach the handler here
                  className="px-3 py-1 text-sm font-semibold text-green-400 hover:text-green-300 transition-colors"
                >
                  {translate('common.viewAll')}
                </button>
            </div>
            
            <div className="relative">
              <div
                ref={scrollContainerRef}
                onScroll={checkArrows}
                className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide"
              >
                {currentGrades.map((item) => (
                  <div key={item.grade} className="relative aspect-square w-40 flex-shrink-0 rounded-2xl overflow-hidden group cursor-pointer shadow-lg">
                    <img src={item.imageUrl} alt={`Fiber grade ${item.grade}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
                    <div className="absolute bottom-0 left-0 p-3 w-full">
                      <h3 className="text-lg font-bold text-white">{item.grade}</h3>
                      <p className="text-xs text-gray-300">{item.price}</p>
                    </div>
                    <button
                      onClick={onOpenTermsModal} // Attach handler here
                      className="absolute top-2 right-2 p-1.5 bg-black/40 rounded-full backdrop-blur-sm text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label={translate('common.info')}
                    >
                      <InformationCircleIcon className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>

              {showLeftArrow && (
                <button
                  onClick={() => handleScroll('left')}
                  className="absolute left-2 top-1/2 -translate-y-1/2 transform bg-black/40 rounded-full p-1.5 text-white z-10 backdrop-blur-sm hover:bg-black/60 transition-colors"
                  aria-label="Scroll left"
                >
                  <ChevronLeftIcon className="w-6 h-6" />
                </button>
              )}
              {showRightArrow && (
                <button
                  onClick={() => handleScroll('right')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 transform bg-black/40 rounded-full p-1.5 text-white z-10 backdrop-blur-sm hover:bg-black/60 transition-colors"
                  aria-label="Scroll right"
                >
                  <ChevronRightIcon className="w-6 h-6" />
                </button>
              )}
            </div>
        </section>
      </main>
    </div>
  );
};


const AppContent: React.FC = () => {
  const { translate } = useTranslation();
  const [view, setView] = useState<View>('home');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [showTermsModal, setShowTermsModal] = useState(false);

  // New state for search results
  const [searchedGradeName, setSearchedGradeName] = useState<string | null>(null);
  const [searchedFiberType, setSearchedFiberType] = useState<'abaca' | 'pina' | null>(null);
  const [searchedImageUrl, setSearchedImageUrl] = useState<string | null>(null);
  const [searchAnalysisResult, setSearchAnalysisResult] = useState<AbacaDetails | null>(null);


  const handleOpenCamera = useCallback(() => {
    setView('camera');
  }, []);

  const handleCloseCamera = useCallback(() => {
    setView('home');
    setCapturedImage(null);
    setAnalysisResult(null); // Clear previous camera results
  }, []);

  const handleCapture = useCallback(async (imageSrc: string, prediction: Prediction) => {
    setCapturedImage(imageSrc);
    setAnalysisResult(null); // Show loading state in ResultsView
    setView('results');

    try {
      const grade = prediction.className as AbacaGrade;
      const details = await getFiberDetails('abaca', grade); // Call generic service for Abaca
      setAnalysisResult({
        grade,
        confidence: prediction.probability,
        ...details
      });
    } catch (error) {
      console.error("Failed to get abaca details:", error);
      // Set a fallback result on error
      setAnalysisResult({
        grade: prediction.className as AbacaGrade,
        confidence: prediction.probability,
        description: "Could not load details. Please check your network connection and try again.",
        price: "N/A",
        uses: ["-"]
      });
    }
  }, []);
  
  const handleScanAgain = useCallback(() => {
      setCapturedImage(null);
      setAnalysisResult(null);
      setView('camera');
  }, []);

  const handleViewAllGradesClick = useCallback(() => {
    setView('allGrades');
  }, []);

  const handleBackFromAllGrades = useCallback(() => {
    setView('home');
  }, []);

  const handleOpenTermsModal = useCallback(() => {
    setShowTermsModal(true);
  }, []);

  const handleCloseTermsModal = useCallback(() => {
    setShowTermsModal(false);
  }, []);

  const handleSearchGradeClick = useCallback(async (fiberType: 'abaca' | 'pina', grade: string, imageUrl: string) => {
    setSearchedGradeName(grade);
    setSearchedFiberType(fiberType);
    setSearchedImageUrl(imageUrl);
    setSearchAnalysisResult(null); // Show loading state in SearchResultsView
    setView('searchResults');

    try {
      const details = await getFiberDetails(fiberType, grade);
      setSearchAnalysisResult(details);
    } catch (error) {
      console.error(`Failed to get ${fiberType} details for ${grade}:`, error);
      setSearchAnalysisResult({
        description: "Could not load details. Please check your network connection and try again.",
        price: "N/A",
        uses: ["-"]
      });
    }
  }, []);

  const handleBackFromSearchResults = useCallback(() => {
    setView('home');
    setSearchedGradeName(null);
    setSearchedFiberType(null);
    setSearchedImageUrl(null);
    setSearchAnalysisResult(null);
  }, []);


  const renderContent = () => {
    switch (view) {
      case 'camera':
        return <CameraView onCapture={handleCapture} onClose={handleCloseCamera} />;
      case 'results':
        return capturedImage ? <ResultsView result={analysisResult} imageSrc={capturedImage} onScanAgain={handleScanAgain} /> : <HomeView onCameraClick={handleOpenCamera} onViewAllGradesClick={handleViewAllGradesClick} abacaGrades={abacaGradesData} pinaGrades={pinaGradesData} onOpenTermsModal={handleOpenTermsModal} onSearchGradeClick={handleSearchGradeClick} />;
      case 'allGrades':
        return <AllGradesView onBack={handleBackFromAllGrades} abacaGrades={abacaGradesData} pinaGrades={pinaGradesData} onOpenTermsModal={handleOpenTermsModal} />;
      case 'searchResults':
        return searchedGradeName && searchedImageUrl ? (
          <SearchResultsView 
            fiberType={searchedFiberType || 'abaca'}
            grade={searchedGradeName} 
            imageSrc={searchedImageUrl} 
            result={searchAnalysisResult} 
            onBackHome={handleBackFromSearchResults} 
          />
        ) : <HomeView onCameraClick={handleOpenCamera} onViewAllGradesClick={handleViewAllGradesClick} abacaGrades={abacaGradesData} pinaGrades={pinaGradesData} onOpenTermsModal={handleOpenTermsModal} onSearchGradeClick={handleSearchGradeClick} />;
      case 'home':
      default:
        return <HomeView onCameraClick={handleOpenCamera} onViewAllGradesClick={handleViewAllGradesClick} abacaGrades={abacaGradesData} pinaGrades={pinaGradesData} onOpenTermsModal={handleOpenTermsModal} onSearchGradeClick={handleSearchGradeClick} />;
    }
  };

  return (
    <div className="h-screen w-screen bg-gray-900 flex flex-col font-sans overflow-hidden">
      <div className="relative flex-grow h-full">
        <div className="w-full h-full bg-black">
          {renderContent()}
        </div>
      </div>
      {(view === 'home') && ( // Only show bottom nav on home
        <div className="absolute bottom-0 left-0 right-0">
          <BottomNav onCameraClick={handleOpenCamera} />
        </div>
      )}
      {/* Render the modal here */}
      <TermsAndConditionsModal isOpen={showTermsModal} onClose={handleCloseTermsModal} />
    </div>
  );
};

const App: React.FC = () => (
  <I18nProvider>
    <AppContent />
  </I18nProvider>
);

export default App;