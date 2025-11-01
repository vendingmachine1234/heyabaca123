import React from 'react';
import type { AbacaDetails } from '../types';
import { DocumentTextIcon, CurrencyDollarIcon, WrenchScrewdriverIcon, CheckCircleIcon } from './Icons';
import { useTranslation } from '../i18n/i18nContext';

interface SearchResultsViewProps {
  fiberType: 'abaca' | 'pina';
  grade: string;
  imageSrc: string;
  result: AbacaDetails | null;
  onBackHome: () => void;
}

const LoadingSpinner: React.FC = () => {
    const { translate } = useTranslation();
    return (
        <div className="flex flex-col items-center justify-center h-full text-white">
            <svg className="animate-spin -ml-1 mr-3 h-10 w-10 text-green-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="mt-4 text-lg">{translate('common.fetchingDetails')}</p>
        </div>
    );
};

const SearchResultsView: React.FC<SearchResultsViewProps> = ({ fiberType, grade, imageSrc, result, onBackHome }) => {
  const { translate } = useTranslation();

  if (!result) {
      // Loading state for Gemini data
      return (
        <div className="w-full h-full bg-gray-900 text-white flex flex-col font-sans">
             <div
                className="relative w-full h-1/3 min-h-[280px] bg-cover bg-center"
                style={{ backgroundImage: `url(${imageSrc})` }}
            >
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/70 to-transparent"></div>
            </div>
            <div className="flex-grow p-6">
                <LoadingSpinner />
            </div>
             <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-gray-900 to-transparent">
                <div className="max-w-md mx-auto">
                    <button
                      disabled
                      className="w-full bg-gray-600 text-gray-400 font-bold py-4 px-4 rounded-lg cursor-not-allowed"
                    >
                      {translate('common.backHome')}
                    </button>
                </div>
            </div>
        </div>
      );
  }

  return (
    <div className="w-full h-full bg-gray-900 text-white flex flex-col font-sans">
      {/* Top section with background image and hero result */}
      <div
        className="relative w-full h-1/3 min-h-[280px] bg-cover bg-center"
        style={{ backgroundImage: `url(${imageSrc})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/70 to-transparent"></div>
        <div className="absolute bottom-0 left-0 p-6 w-full">
          <p className="text-gray-400 text-lg capitalize">{fiberType} {translate('common.identifiedGrade').toLowerCase()}</p>
          <h1 className="text-7xl font-bold text-green-300 leading-none tracking-tighter">{grade}</h1>
        </div>
      </div>

      {/* Scrollable content section */}
      <div className="flex-grow p-6 overflow-y-auto pb-28 space-y-8 custom-scrollbar">
        <DetailSection icon={<DocumentTextIcon className="w-6 h-6 text-green-400" />} title={translate('common.description')}>
          <p className="text-gray-300 leading-relaxed">{result.description}</p>
        </DetailSection>

        <DetailSection icon={<CurrencyDollarIcon className="w-6 h-6 text-green-400" />} title={translate('common.estimatedPrice')}>
          <p className="text-2xl font-semibold text-white">{result.price}</p>
        </DetailSection>

        <DetailSection icon={<WrenchScrewdriverIcon className="w-6 h-6 text-green-400" />} title={translate('common.commonUses')}>
          <ul className="space-y-2">
            {result.uses.map((use, index) => (
              <li key={index} className="flex items-start">
                <CheckCircleIcon className="w-5 h-5 text-green-400 mr-3 mt-1 flex-shrink-0" />
                <span className="text-gray-300">{use}</span>
              </li>
            ))}
          </ul>
        </DetailSection>
      </div>

      {/* Fixed "Back Home" button */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-gray-900 to-transparent">
         <div className="max-w-md mx-auto">
            <button
              onClick={onBackHome}
              className="w-full bg-green-500 text-white font-bold py-4 px-4 rounded-lg hover:bg-green-600 transition-colors focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-opacity-75 shadow-lg shadow-green-500/20"
            >
              {translate('common.backHome')}
            </button>
         </div>
      </div>
    </div>
  );
};

interface DetailSectionProps {
    icon: React.ReactNode;
    title: string;
    children: React.ReactNode;
}

const DetailSection: React.FC<DetailSectionProps> = ({ icon, title, children }) => (
    <div>
        <div className="flex items-center mb-3">
            {icon}
            <h3 className="text-xl font-semibold text-green-300 ml-3">{title}</h3>
        </div>
        <div className="border-l-2 border-gray-700 pl-5 ml-3">
            {children}
        </div>
    </div>
);

export default SearchResultsView;