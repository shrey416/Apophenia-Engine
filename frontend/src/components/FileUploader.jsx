// frontend/src/components/FileUploader.jsx
import { useState, useCallback } from 'react';
import axios from 'axios';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileText, CheckCircle, XCircle } from 'lucide-react';
import Card from './Card';
import { motion, AnimatePresence } from 'framer-motion';

const API_URL = 'http://localhost:8000';

export default function FileUploader({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const onDrop = useCallback(acceptedFiles => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    multiple: false,
  });

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_URL}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onUploadSuccess(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'An error occurred during upload.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="1. Upload Dataset" icon={UploadCloud}>
      <div {...getRootProps()} className={`p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-200 ${isDragActive ? 'border-brand-primary bg-brand-primary/10' : 'border-brand-border hover:border-brand-primary'}`}>
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center text-center">
          <UploadCloud className="w-12 h-12 text-brand-text-light mb-2" />
          {isDragActive ?
            <p className="font-semibold text-brand-primary">Drop the CSV file here...</p> :
            <p className="text-brand-text-light">Drag & drop a CSV file here, or click to select</p>
          }
        </div>
      </div>
      <AnimatePresence>
        {file && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="mt-4 p-3 bg-brand-bg rounded-lg flex items-center justify-between"
          >
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-brand-primary" />
              <span className="text-sm">{file.name}</span>
            </div>
            <button onClick={() => setFile(null)} className="text-brand-text-light hover:text-brand-error transition-colors">
              <XCircle className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {error && <p className="mt-2 text-sm text-brand-error">{error}</p>}
      <button
        onClick={handleUpload}
        disabled={!file || loading}
        className="w-full mt-4 bg-brand-primary text-white font-semibold py-2 px-4 rounded-lg transition-all duration-300 ease-in-out hover:bg-brand-primary-hover disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 focus:ring-offset-brand-bg flex items-center justify-center"
      >
        {loading ? (
          <>
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Processing...
          </>
        ) : 'Upload & Process Dataset'}
      </button>
    </Card>
  );
}