// frontend/src/App.jsx
import { useState } from 'react';
import FileUploader from './components/FileUploader';
import ModelTrainer from './components/ModelTrainer';
import ResultsDisplay from './components/ResultsDisplay';
import PlottingTab from './components/PlottingTab';
import { motion, AnimatePresence } from 'framer-motion';
import { BrainCircuit, BarChart2 } from 'lucide-react';

export default function App() {
  const [datasetInfo, setDatasetInfo] = useState(null);
  const [trainingResults, setTrainingResults] = useState(null);
  const [trainingConfig, setTrainingConfig] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentTab, setCurrentTab] = useState('results'); // 'results' or 'plots'

  const handleUploadSuccess = (info) => {
    setDatasetInfo(info);
    setTrainingResults(null);
    setTrainingConfig(null);
    setError(null);
  };

  const handleTrainingComplete = (results, config) => {
    setTrainingResults(results);
    setTrainingConfig(config);
    setIsLoading(false);
    setError(null);
  };

  const handleTrainingStart = () => {
    setIsLoading(true);
    setError(null);
    setTrainingResults(null);
  };

  const handleTrainingError = (err) => {
    setError(err);
    setIsLoading(false);
  };

  const renderRightPanel = () => {
    if (isLoading) {
      return (
        <div className="h-[400px] flex flex-col items-center justify-center bg-brand-surface border-2 border-dashed border-brand-border rounded-lg p-8 text-center">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                <BrainCircuit className="h-16 w-16 text-brand-primary mb-4" />
            </motion.div>
            <h3 className="text-xl font-semibold">Training in Progress...</h3>
            <p className="text-brand-text-light mt-1">Please wait while the model is being trained.</p>
        </div>
      );
    }

    if (error) {
      return (
          <motion.div
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-red-900/50 border border-brand-error text-white p-4 rounded-lg" role="alert"
          >
            <p className="font-semibold">Training Error</p>
            <p className="text-sm">{error}</p>
          </motion.div>
      );
    }
    
    if (trainingResults) {
      return <ResultsDisplay key={trainingResults.model_id} results={trainingResults} trainingConfig={trainingConfig} />;
    }
    
    return (
      <div className="h-[400px] flex flex-col items-center justify-center bg-brand-surface border-2 border-dashed border-brand-border rounded-lg p-8 text-center">
        <BrainCircuit className="h-16 w-16 text-brand-text-light mb-4" />
        <h3 className="text-xl font-semibold">Ready to Train</h3>
        <p className="text-brand-text-light mt-1">Configure your model on the left and start training.</p>
      </div>
    );
  };


  return (
    <div className="min-h-screen bg-brand-bg text-brand-text antialiased">
      <main className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-cyan-400">
            <i>"Finding Relations in Randomness"</i>
          </h1>
          <p className="mt-2 text-lg text-brand-text-light">Upload, Train, Predict, and Visualize—Seamlessly.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="flex flex-col gap-8">
            <FileUploader onUploadSuccess={handleUploadSuccess} />
            <AnimatePresence>
              {datasetInfo && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                  <ModelTrainer
                    columns={datasetInfo.columns}
                    onTrainingStart={handleTrainingStart}
                    onTrainingComplete={handleTrainingComplete}
                    onTrainingError={handleTrainingError}
                    isLoading={isLoading}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="sticky top-8 space-y-4">
            {renderRightPanel()}
          </div>
        </div>

        {datasetInfo && (
          <div className="mt-12">
            <PlottingTab key={datasetInfo.columns.join('-')} datasetInfo={datasetInfo} trainingConfig={trainingConfig} />
          </div>
        )}
      </main>
    </div>
  );
}