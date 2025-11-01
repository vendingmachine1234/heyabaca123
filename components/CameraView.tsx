import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { UploadIcon, CloseIcon, HelpIcon } from './Icons';
import { loadModel } from '../services/abacaAnalyzer';
import type { Prediction } from '../types';
import { useTranslation } from '../i18n/i18nContext';

interface CameraViewProps {
  onCapture: (imageSrc: string, prediction: Prediction) => void;
  onClose: () => void;
}

interface PredictionRowProps {
  grade: string;
  confidence: number;
  isTop: boolean;
}

const PredictionRow: React.FC<PredictionRowProps> = ({ grade, confidence, isTop }) => {
  const confidencePercentage = (confidence * 100).toFixed(1);
  return (
    <div className={`p-2 rounded-lg transition-all duration-200 ${isTop ? 'bg-green-500/20 border border-green-500' : 'bg-gray-800'}`}>
      <div className="flex justify-between items-center text-white">
        <span className={`font-bold ${isTop ? 'text-green-300' : 'text-gray-300'}`}>{grade}</span>
        <span className={`text-sm ${isTop ? 'text-white' : 'text-gray-400'}`}>{confidencePercentage}%</span>
      </div>
      <div className="w-full bg-gray-700/50 rounded-full h-1.5 mt-1">
        <div 
            className={`h-1.5 rounded-full transition-all duration-200 ${isTop ? 'bg-green-400' : 'bg-green-600'}`} 
            style={{ width: `${confidencePercentage}%` }}
        ></div>
      </div>
    </div>
  );
};

const CameraView: React.FC<CameraViewProps> = ({ onCapture, onClose }) => {
  const { translate } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const predictionsContainerRef = useRef<HTMLDivElement>(null);
  const [hasCamera, setHasCamera] = useState(true);
  const [model, setModel] = useState<any>(null);
  const [allPredictions, setAllPredictions] = useState<Prediction[]>([]);
  const [classLabels, setClassLabels] = useState<string[]>([]);
  // FIX: Initialize useRef with null to fix "Expected 1 arguments, but got 0" error.
  const animationFrameId = useRef<number | null>(null);
  const predictionHistory = useRef<Prediction[][]>([]);
  const PREDICTION_HISTORY_SIZE = 10; // Number of frames to average for smoothing

  // Load model and get class labels
  useEffect(() => {
    loadModel().then(loadedModel => {
      setModel(loadedModel);
      const labels = loadedModel.getClassLabels();
      // Defensive check to prevent crash if labels are not an array
      if (Array.isArray(labels)) {
        setClassLabels(labels);
      } else {
        console.error("Model's class labels are not an array:", labels);
        setClassLabels([]); // Default to an empty array to avoid crashes
      }
    }).catch(err => console.error("Failed to load model for CameraView", err));
  }, []);
  
  // Setup camera
  useEffect(() => {
    let stream: MediaStream | null = null;
    const enableCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing camera: ", err);
        setHasCamera(false);
      }
    };

    enableCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Prediction loop with smoothing
  useEffect(() => {
    const predict = async () => {
      if (model && videoRef.current && videoRef.current.readyState === 4 && classLabels.length > 0) {
        const predictions: Prediction[] = await model.predict(videoRef.current);
        
        predictionHistory.current.push(predictions);
        if (predictionHistory.current.length > PREDICTION_HISTORY_SIZE) {
            predictionHistory.current.shift();
        }

        if (predictionHistory.current.length > 0) {
            const probabilitySums: { [key: string]: number } = {};
            
            classLabels.forEach(label => {
                probabilitySums[label] = 0;
            });

            for (const framePredictions of predictionHistory.current) {
                for (const prediction of framePredictions) {
                    if (probabilitySums[prediction.className] !== undefined) {
                        probabilitySums[prediction.className] += prediction.probability;
                    }
                }
            }
            
            const smoothedPredictions = Object.keys(probabilitySums).map(className => ({
                className,
                probability: probabilitySums[className] / predictionHistory.current.length
            }));

            setAllPredictions(smoothedPredictions);
        }
      }
      animationFrameId.current = requestAnimationFrame(predict);
    };

    if (model && hasCamera) {
      animationFrameId.current = requestAnimationFrame(predict);
    }
    
    return () => {
      if(animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      predictionHistory.current = []; 
    };
  }, [model, hasCamera, classLabels]);
  
  const topPrediction = allPredictions.length > 0
    ? allPredictions.reduce((prev, current) =>
        (prev.probability > current.probability) ? prev : current
      )
    : null;

  // Scroll to top when the top prediction changes
  useEffect(() => {
    if (predictionsContainerRef.current) {
        predictionsContainerRef.current.scrollTop = 0;
    }
  }, [topPrediction?.className]);

  // Sort labels by prediction confidence for rendering
  const sortedLabels = useMemo(() => {
    if (allPredictions.length === 0) {
        return classLabels;
    }
    const probabilityMap = new Map(allPredictions.map(p => [p.className, p.probability]));
    return [...classLabels].sort((a, b) => {
        const probB = probabilityMap.get(b) || 0;
        const probA = probabilityMap.get(a) || 0;
        return probB - probA;
    });
  }, [allPredictions, classLabels]);

  const handleViewDetailsClick = useCallback(() => {
    if (videoRef.current && canvasRef.current && topPrediction) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const dataUrl = canvas.toDataURL('image/jpeg');
        onCapture(dataUrl, topPrediction);
      }
    }
  }, [onCapture, topPrediction]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && model) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (typeof e.target?.result === 'string') {
          const imageSrc = e.target.result;
          const img = new Image();
          img.src = imageSrc;
          img.onload = async () => {
              const predictions: Prediction[] = await model.predict(img);
              if (predictions && predictions.length > 0) {
                  const top = predictions.reduce((prev, current) => 
                    (prev.probability > current.probability) ? prev : current
                  );
                  onCapture(imageSrc, top);
              }
          };
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="relative w-full h-full bg-black flex flex-col">
      {/* Top Section: Camera Preview */}
      <div className="relative w-full flex-shrink-0" style={{ height: '60%' }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        ></video>
        {!hasCamera && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-75 text-white p-4">
              <h2 className="text-xl font-bold mb-2">{translate('common.cameraNotFoundTitle')}</h2>
              <p className="text-center">{translate('common.cameraNotFoundMessage')}</p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden"></canvas>
        
        {/* Top Controls */}
        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent">
          <button onClick={onClose} className="p-2 bg-black/30 rounded-full backdrop-blur-sm">
            <CloseIcon className="w-6 h-6 text-white" />
          </button>
          <button className="p-2 bg-black/30 rounded-full backdrop-blur-sm">
            <HelpIcon className="w-6 h-6 text-white" />
          </button>
        </div>
      </div>

      {/* Bottom Section: Live Classification */}
      <div className="w-full flex-grow bg-gray-900 p-4 flex flex-col overflow-hidden">
        <h2 className="text-lg font-semibold text-green-300 text-center mb-1">{translate('common.liveClassification')}</h2>
        
        {topPrediction ? (
          <p className="text-center text-gray-400 text-sm mb-3">
            {translate('common.predictionGrade')} <span className="font-bold text-white">{topPrediction.className}</span>
          </p>
        ) : (
          <p className="text-center text-gray-400 text-sm mb-3 h-[20px]">&nbsp;</p>
        )}
        
        <div ref={predictionsContainerRef} className="flex-grow overflow-y-auto space-y-2 pr-2">
            {sortedLabels.length > 0 ? (
                sortedLabels.map(label => {
                    const prediction = allPredictions.find(p => p.className === label);
                    const confidence = prediction ? prediction.probability : 0;
                    return (
                        <PredictionRow
                            key={label}
                            grade={label}
                            confidence={confidence}
                            isTop={label === topPrediction?.className}
                        />
                    );
                })
            ) : (
              <div className="text-center text-gray-400 pt-8">
                <p>{translate('common.loadingModel')}</p>
              </div>
            )}
        </div>

        {/* Action Button Area */}
        <div className="pt-4 mt-auto flex-shrink-0">
          <button
            onClick={handleViewDetailsClick}
            disabled={!topPrediction}
            className="w-full bg-green-500 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-600 transition-all focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-opacity-75 shadow-lg shadow-green-500/20 disabled:bg-gray-600 disabled:text-gray-400 disabled:cursor-not-allowed disabled:shadow-none"
          >
            {topPrediction ? `${translate('common.viewDetails')} ${topPrediction.className}` : translate('common.waitingForPrediction')}
          </button>
          
          <button onClick={handleUploadClick} className="w-full text-center text-gray-400 mt-3 text-sm hover:text-white">
            <div className="flex items-center justify-center">
                <UploadIcon className="w-4 h-4 mr-2" />
                <span>{translate('common.orUploadImage')}</span>
            </div>
          </button>
          <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        </div>
      </div>
    </div>
  );
};

export default CameraView;