// frontend/src/components/ModelTrainer.jsx
import { useState, useEffect } from 'react';
import axios from 'axios';
import { BrainCircuit, Play } from 'lucide-react';
import Card from './Card';
import ModalSelect from './ModalSelect';
import { motion } from 'framer-motion';

const API_URL = 'http://localhost:8000';

const modelOptions = {
  regression: [
    { value: 'Multiple Linear Regression', label: 'Multiple Linear Regression' },
    { value: 'Lasso', label: 'Lasso (L1)' },
    { value: 'Ridge', label: 'Ridge (L2)' },
    { value: 'Polynomial Regression', label: 'Polynomial Regression' },
    { value: 'SVR', label: 'Support Vector Regressor (SVR)' },
    { value: 'Random Forest Regressor', label: 'Random Forest Regressor' },
    { value: 'XGBoost Regressor', label: 'XGBoost Regressor' },
    { value: 'LightGBM Regressor', label: 'LightGBM Regressor' },
  ],
  classification: [
    { value: 'Logistic Regression', label: 'Logistic Regression' },
    { value: 'Random Forest Classifier', label: 'Random Forest Classifier' },
    { value: 'Decision Tree Classifier', label: 'Decision Tree Classifier' },
    { value: 'K-Nearest Neighbors', label: 'K-Nearest Neighbors (KNN)' },
    { value: 'Support Vector Machine', label: 'Support Vector Machine (SVM)' },
    { value: 'Gaussian Naive Bayes', label: 'Gaussian Naive Bayes' },
  ]
};

const hyperparameterFields = {
    'Lasso': [{ name: 'alpha', type: 'number', default: 1.0, label: 'Alpha' }],
    'Ridge': [{ name: 'alpha', type: 'number', default: 1.0, label: 'Alpha' }],
    'Polynomial Regression': [{ name: 'degree', type: 'number', default: 2, label: 'Degree', min: 2, max: 10 }],
    'SVR': [
        { name: 'C', type: 'number', default: 1.0, label: 'C (Regularization)' },
        { name: 'kernel', type: 'select', options: ['linear', 'poly', 'rbf', 'sigmoid'], default: 'rbf', label: 'Kernel' }
    ],
    'Random Forest Regressor': [
        { name: 'n_estimators', type: 'number', default: 100, label: 'Num Estimators' },
        { name: 'max_depth', type: 'number', default: null, label: 'Max Depth' }
    ],
    'Random Forest Classifier': [
        { name: 'n_estimators', type: 'number', default: 100, label: 'Num Estimators' },
        { name: 'max_depth', type: 'number', default: null, label: 'Max Depth' }
    ],
    'Decision Tree Classifier': [{ name: 'max_depth', type: 'number', default: null, label: 'Max Depth' }],
    'K-Nearest Neighbors': [{ name: 'n_neighbors', type: 'number', default: 5, label: 'K (Neighbors)' }],
    'Support Vector Machine': [
        { name: 'C', type: 'number', default: 1.0, label: 'C (Regularization)' },
        { name: 'kernel', type: 'select', options: ['linear', 'poly', 'rbf', 'sigmoid'], default: 'rbf', label: 'Kernel' },
    ],
    'XGBoost Regressor': [
        { name: 'n_estimators', type: 'number', default: 100, label: 'Num Estimators' },
        { name: 'learning_rate', type: 'number', default: 0.1, label: 'Learning Rate' },
        { name: 'max_depth', type: 'number', default: 3, label: 'Max Depth' }
    ],
    'LightGBM Regressor': [
        { name: 'n_estimators', type: 'number', default: 100, label: 'Num Estimators' },
        { name: 'learning_rate', type: 'number', default: 0.1, label: 'Learning Rate' },
        { name: 'max_depth', type: 'number', default: -1, label: 'Max Depth' }
    ],
};

export default function ModelTrainer({ columns, onTrainingStart, onTrainingComplete, onTrainingError, isLoading }) {
  const [modelType, setModelType] = useState('classification');
  const [targetColumn, setTargetColumn] = useState(null);
  const [featureColumns, setFeatureColumns] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [hyperparameters, setHyperparameters] = useState({});

  const columnOptions = columns.map(c => ({ value: c, label: c }));

  useEffect(() => {
    setTargetColumn(null);
    setFeatureColumns([]);
    setSelectedModel(null);
    setHyperparameters({});
  }, [columns, modelType]);

  useEffect(() => {
    const fields = hyperparameterFields[selectedModel?.value] || [];
    const defaultParams = {};
    fields.forEach(field => {
      if (field.default !== null) defaultParams[field.name] = field.default;
    });
    setHyperparameters(defaultParams);
  }, [selectedModel]);

  const handleHyperparameterChange = (name, value) => {
    setHyperparameters(prev => ({ ...prev, [name]: value }));
  };

  const handleTrain = async () => {
    onTrainingStart();
    const trainingConfig = {
      feature_columns: featureColumns.map(f => f.value),
      target_column: targetColumn.value,
      model_type: modelType,
      model_name: selectedModel.value,
    };
    try {
      const parsedHyperparameters = { ...hyperparameters };
      const fields = hyperparameterFields[selectedModel.value] || [];
      fields.forEach(field => {
          if (field.type === 'number' && parsedHyperparameters[field.name]) {
              const numVal = parseFloat(parsedHyperparameters[field.name]);
              if (!isNaN(numVal)) parsedHyperparameters[field.name] = numVal;
          }
      });

      const response = await axios.post(`${API_URL}/train`, {
        ...trainingConfig,
        hyperparameters: parsedHyperparameters,
      });
      onTrainingComplete(response.data, trainingConfig);
    } catch (err) {
      onTrainingError(err.response?.data?.detail || 'An unexpected error occurred.');
    }
  };
  
  const renderHyperparameterFields = () => {
      if (!selectedModel || !hyperparameterFields[selectedModel.value]) return null;
      return (
          <motion.div initial={{ opacity: 0}} animate={{opacity: 1}} className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {hyperparameterFields[selectedModel.value].map(field => (
                  <div key={field.name}>
                      <label className="block text-sm font-medium text-brand-text-light mb-1">{field.label}</label>
                      {field.type === 'select' ? (
                        <select 
                            value={hyperparameters[field.name] || field.default} 
                            onChange={e => handleHyperparameterChange(field.name, e.target.value)}
                            className="w-full bg-brand-bg border border-brand-border rounded-md px-3 py-2 text-brand-text focus:ring-brand-primary focus:border-brand-primary"
                        >
                            {field.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      ) : (
                          <input
                              type={field.type}
                              placeholder={field.default}
                              value={hyperparameters[field.name] ?? ''}
                              onChange={e => handleHyperparameterChange(field.name, e.target.value)}
                              className="w-full bg-brand-bg border border-brand-border rounded-md px-3 py-2 text-brand-text focus:ring-brand-primary focus:border-brand-primary"
                          />
                      )}
                  </div>
              ))}
          </motion.div>
      )
  };

  return (
    <Card title="2. Configure & Train Model" icon={BrainCircuit}>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-brand-text-light mb-1">Model Type</label>
          <div className="flex space-x-2 bg-brand-bg p-1 rounded-md">
            <button onClick={() => setModelType('classification')} className={`w-full py-2 text-sm rounded transition-colors ${modelType === 'classification' ? 'bg-brand-primary text-white font-semibold' : 'hover:bg-brand-border'}`}>Classification</button>
            <button onClick={() => setModelType('regression')} className={`w-full py-2 text-sm rounded transition-colors ${modelType === 'regression' ? 'bg-brand-primary text-white font-semibold' : 'hover:bg-brand-border'}`}>Regression</button>
          </div>
        </div>
        
        <ModalSelect label="Target Column (Y)" options={columnOptions} selected={targetColumn} onChange={setTargetColumn} placeholder="Select target..." />
        
        <ModalSelect label="Feature Columns (X)" options={columnOptions.filter(o => o.value !== targetColumn?.value)} selected={featureColumns} onChange={setFeatureColumns} isMulti placeholder="Select features..." />

        <ModalSelect label="Select Model" options={modelOptions[modelType]} selected={selectedModel} onChange={setSelectedModel} placeholder="Select model..." />

        {renderHyperparameterFields()}

        <button
          onClick={handleTrain}
          disabled={!targetColumn || featureColumns.length === 0 || !selectedModel || isLoading}
          className="w-full mt-4 bg-brand-secondary text-white font-semibold py-2 px-4 rounded-lg transition-all duration-300 ease-in-out hover:bg-brand-primary disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 focus:ring-offset-brand-bg flex items-center justify-center space-x-2"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              <span>Training...</span>
            </>
          ) : (
            <><Play className="h-5 w-5" /><span>Train Model</span></>
          )}
        </button>
      </div>
    </Card>
  );
}