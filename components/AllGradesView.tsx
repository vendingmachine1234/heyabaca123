import React from 'react';
import { useTranslation } from '../i18n/i18nContext';
import { ChevronLeftIcon, InformationCircleIcon } from './Icons';

// Re-defining these types locally for AllGradesView, as they are part of App.tsx's scope.
// In a larger app, these would likely be in a shared `types.ts`
interface GradeItem {
    grade: string;
    price: string;
    imageUrl: string;
}

interface AllGradesViewProps {
    onBack: () => void;
    abacaGrades: GradeItem[];
    pinaGrades: GradeItem[];
    onOpenTermsModal: () => void; // New prop for Terms & Conditions modal
}

const AllGradesView: React.FC<AllGradesViewProps> = ({ onBack, abacaGrades, pinaGrades, onOpenTermsModal }) => {
    const { translate } = useTranslation();

    const renderGradeGrid = (grades: GradeItem[]) => (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 mt-4">
            {grades.map((item) => (
                <div key={item.grade} className="relative aspect-square rounded-2xl overflow-hidden group cursor-pointer shadow-lg bg-gray-800">
                    <img src={item.imageUrl} alt={`${item.grade} Fiber`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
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
    );

    return (
        <div className="w-full h-full bg-black text-white flex flex-col font-sans">
            {/* Header */}
            <header className="p-6 flex-shrink-0">
                <div className="flex items-center">
                    <button onClick={onBack} className="p-2 text-gray-400 hover:text-white transition-colors" aria-label={translate('common.back')}>
                        <ChevronLeftIcon className="w-7 h-7" />
                    </button>
                    <h1 className="text-2xl font-bold text-white ml-4">{translate('allGrades.title')}</h1>
                </div>
            </header>

            {/* Main Content - Scrollable */}
            <main className="flex-grow overflow-y-auto custom-scrollbar px-6 pb-6">
                {/* Abaca Grades */}
                <section className="mb-8">
                    <h2 className="text-xl font-bold text-gray-200 mb-4">{translate('allGrades.abacaGradesTitle')}</h2>
                    {renderGradeGrid(abacaGrades)}
                </section>

                {/* Piña Grades */}
                <section>
                    <h2 className="text-xl font-bold text-gray-200 mb-4">{translate('allGrades.pinaGradesTitle')}</h2>
                    {renderGradeGrid(pinaGrades)}
                </section>
            </main>
        </div>
    );
};

export default AllGradesView;