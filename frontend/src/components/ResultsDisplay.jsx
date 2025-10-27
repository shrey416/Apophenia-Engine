// frontend/src/components/ResultsDisplay.jsx
import { useState } from 'react';
import axios from 'axios';
import Plot from 'react-plotly.js';
import { Award, Target, Sigma, X } from 'lucide-react';
import Card from './Card';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000';

function MetricCard({ title, value, isPrimary = false }) {
    const formattedValue = typeof value === 'number' ? value.toFixed(4) : value;
    return (
        <div className={`p-4 rounded-lg ${isPrimary ? 'bg-brand-primary/20' : 'bg-brand-bg'}`}>
            <p className="text-sm text-brand-text-light">{title}</p>
            <p className={`text-2xl font-bold ${isPrimary ? 'text-brand-primary' : 'text-brand-text'}`}>{formattedValue}</p>
        </div>
    );
}

function PredictionModal({ isOpen, onClose, modelId, features, onPredict }) {
    const [predictionInput, setPredictionInput] = useState({});
    const [predictionResult, setPredictionResult] = useState(null);
    const [predictionError, setPredictionError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleInputChange = (feature, value) => {
        setPredictionInput(prev => ({ ...prev, [feature]: value }));
    };

    const handlePredict = async (e) => {
        e.preventDefault();
        setPredictionError(null);
        setIsSubmitting(true);
        try {
            const response = await axios.post(`${API_URL}/predict`, { model_id: modelId, features: predictionInput });
            setPredictionResult(response.data.prediction);
            onPredict(response.data.prediction);
        } catch (err) {
            setPredictionError(err.response?.data?.detail || 'Prediction failed.');
        } finally {
            setIsSubmitting(false);
        }
    };
    
    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                className="bg-brand-surface w-full max-w-2xl rounded-lg border border-brand-border shadow-2xl"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-4 border-b border-brand-border">
                    <h3 className="font-semibold text-lg flex items-center gap-2"><Target className="w-5 h-5 text-brand-primary"/>Make a Prediction</h3>
                    <button onClick={onClose} className="text-brand-text-light hover:text-white transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={handlePredict} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[50vh] overflow-y-auto pr-2">
                        {features.map(col => (
                            <div key={col}>
                                <label className="block text-sm font-medium text-brand-text-light mb-1">{col}</label>
                                <input
                                    type="text"
                                    onChange={(e) => handleInputChange(col, e.target.value)}
                                    className="w-full bg-brand-bg border border-brand-border rounded-md px-3 py-2 text-brand-text focus:ring-brand-primary focus:border-brand-primary"
                                    required
                                />
                            </div>
                        ))}
                    </div>
                    <button type="submit" disabled={isSubmitting} className="w-full bg-brand-success/80 text-white font-semibold py-2 px-4 rounded-lg transition-colors hover:bg-brand-success disabled:opacity-50">
                        {isSubmitting ? 'Predicting...' : 'Predict'}
                    </button>
                    <AnimatePresence>
                        {predictionResult !== null && (
                            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 p-4 bg-brand-primary/20 border border-brand-primary rounded-lg text-center">
                                <p className="text-sm text-brand-text-light">Predicted Result:</p>
                                <p className="text-3xl font-bold text-brand-primary">{String(predictionResult)}</p>
                            </motion.div>
                        )}
                        {predictionError && <p className="mt-2 text-sm text-brand-error text-center">{predictionError}</p>}
                    </AnimatePresence>
                </form>
            </motion.div>
        </motion.div>
    );
}

export default function ResultsDisplay({ results, trainingConfig }) {
    const [isPredictModalOpen, setIsPredictModalOpen] = useState(false);
    const [lastPrediction, setLastPrediction] = useState(null);
    const isClassification = 'accuracy' in results.metrics;

    const renderMetrics = () => {
        if (isClassification) {
            return ( <div className="grid grid-cols-2 gap-4">
                    <MetricCard title="Accuracy" value={results.metrics.accuracy} isPrimary />
                </div>
            )
        }
        return (
            <div className="grid grid-cols-2 gap-4">
                <MetricCard title="R² Score" value={results.metrics.r2_score} isPrimary />
                <MetricCard title="MAE" value={results.metrics.mae} />
                <MetricCard title="MSE" value={results.metrics.mse} />
                <MetricCard title="RMSE" value={results.metrics.rmse} />
            </div>
        )
    };
    
    const renderConfusionMatrix = () => {
        if (!isClassification || !results.metrics.confusion_matrix) return null;
        return (<div>
            <h4 className="font-semibold mb-2">Confusion Matrix</h4>
            <Plot data={[{ z: results.metrics.confusion_matrix, x: results.metrics.labels, y: results.metrics.labels, type: 'heatmap', colorscale: 'Blues', reversescale: true }]} layout={{ paper_bgcolor: 'transparent', plot_bgcolor: 'transparent', font: { color: '#C9D1D9' }, xaxis: { title: 'Predicted' }, yaxis: { title: 'Actual', autorange: 'reversed' }, margin: { t: 20, b: 50, l: 50, r: 20 } }} config={{ responsive: true, displayModeBar: false }} className="w-full h-full" />
        </div>);
    };

    const renderFeatureImportance = () => {
        if (!results.feature_importance || Object.keys(results.feature_importance).length === 0) return null;
        const sortedFeatures = Object.entries(results.feature_importance).sort(([,a],[,b]) => Math.abs(b)-Math.abs(a)).slice(0, 15);
        return (<div>
            <h4 className="font-semibold mb-2">Feature Importance / Coefficients</h4>
            <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                {sortedFeatures.map(([feature, importance]) => (
                    <div key={feature} className="text-sm">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-brand-text-light truncate pr-2">{feature}</span>
                            <span className="font-mono text-brand-primary">{importance.toFixed(4)}</span>
                        </div>
                        <div className="w-full bg-brand-bg rounded-full h-1.5">
                            <div className="bg-brand-primary h-1.5 rounded-full" style={{ width: `${(Math.abs(importance) / Math.abs(sortedFeatures[0][1])) * 100}%`}}></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>);
    };

    const renderTreePlot = () => {
        if (!results.tree_plot) return null;
        return (<div>
            <h4 className="font-semibold mb-2">Decision Tree</h4>
            <div className="bg-white rounded-lg p-2 overflow-auto max-h-96"><img src={`data:image/svg+xml;base64,${results.tree_plot}`} alt="Decision Tree Plot" /></div>
        </div>);
    };

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <Card title="Training Results" icon={Award}>
                {renderMetrics()}
                <div className="mt-4">
                  <button onClick={() => setIsPredictModalOpen(true)} className="w-full bg-brand-primary text-white font-semibold py-2 px-4 rounded-lg transition-all duration-300 ease-in-out hover:bg-brand-primary-hover focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 focus:ring-offset-brand-surface">
                      Make a Prediction
                  </button>
                  {lastPrediction && <p className="text-center text-sm mt-2 text-brand-text-light">Last Prediction: <span className="font-bold text-brand-text">{String(lastPrediction)}</span></p>}
                </div>
            </Card>

            {(renderConfusionMatrix() || renderFeatureImportance() || renderTreePlot()) && (
              <Card title="Model Insights" icon={Sigma}>
                  <div className="space-y-6">
                    {renderConfusionMatrix()}
                    {renderFeatureImportance()}
                    {renderTreePlot()}
                  </div>
              </Card>
            )}

            <AnimatePresence>
                <PredictionModal
                    isOpen={isPredictModalOpen}
                    onClose={() => setIsPredictModalOpen(false)}
                    modelId={results.model_id}
                    features={trainingConfig.feature_columns}
                    onPredict={(p) => setLastPrediction(p)}
                />
            </AnimatePresence>
        </motion.div>
    );
}