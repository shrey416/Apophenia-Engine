// frontend/src/components/PlottingTab.jsx
import { useState, useEffect } from 'react';
import axios from 'axios';
import Plot from 'react-plotly.js';
import { BarChart2 } from 'lucide-react';
import Card from './Card';

const API_URL = 'http://localhost:8000';

const plotOptions = [
    { value: 'correlation_matrix', label: 'Correlation Matrix' },
    { value: 'feature_correlation', label: 'Feature Correlation with Target' },
];

export default function PlottingTab({ datasetInfo, trainingConfig }) {
    const [plotType, setPlotType] = useState(plotOptions[0]);
    const [plotData, setPlotData] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchPlotData = async () => {
            if (!datasetInfo) return;
            setLoading(true);
            setError(null);
            
            let url = `${API_URL}/plots/correlation`;
            if (plotType.value === 'feature_correlation') {
                if (!trainingConfig?.target_column) {
                    setError('Train a model first to select a target for correlation.');
                    setLoading(false);
                    setPlotData(null);
                    return;
                }
                url += `?target=${trainingConfig.target_column}`;
            }

            try {
                const response = await axios.get(url);
                setPlotData(response.data);
            } catch (err) {
                setError(err.response?.data?.detail || 'Failed to fetch plot data.');
                setPlotData(null);
            } finally {
                setLoading(false);
            }
        };

        fetchPlotData();
    }, [plotType, datasetInfo, trainingConfig]);

    const renderPlot = () => {
        if (loading) return <div className="h-96 flex items-center justify-center text-brand-text-light">Loading Plot...</div>;
        if (error) return <div className="h-96 flex items-center justify-center text-brand-error">{error}</div>;
        if (!plotData) return <div className="h-96 flex items-center justify-center text-brand-text-light">Select a plot type to visualize.</div>;

        const commonLayout = {
            paper_bgcolor: 'transparent',
            plot_bgcolor: 'transparent',
            font: { color: '#C9D1D9' },
            autosize: true,
        };

        if (plotData.type === 'matrix') {
            return <Plot
                data={[{ z: plotData.data, x: plotData.columns, y: plotData.columns, type: 'heatmap', colorscale: 'Viridis' }]}
                layout={{ ...commonLayout, title: 'Correlation Matrix' }}
                config={{ responsive: true }}
                className="w-full h-96"
            />
        }

        if (plotData.type === 'bar') {
            const sortedData = Object.entries(plotData.data).sort(([, a], [, b]) => b - a);
            return <Plot
                data={[{
                    x: sortedData.map(([label]) => label),
                    y: sortedData.map(([, value]) => value),
                    type: 'bar',
                    marker: { color: sortedData.map(([, value]) => value > 0 ? '#58A6FF' : '#F85149') }
                }]}
                layout={{ ...commonLayout, title: `Correlation with Target (${trainingConfig.target_column})`, yaxis: { title: 'Correlation Coefficient' } }}
                config={{ responsive: true }}
                className="w-full h-96"
            />
        }

        return null;
    };

    return (
        <Card title="Data Visualization" icon={BarChart2}>
            <div className="flex items-center space-x-2 bg-brand-bg p-1 rounded-md mb-4">
                {plotOptions.map(opt => (
                    <button
                        key={opt.value}
                        onClick={() => setPlotType(opt)}
                        className={`w-full py-2 text-sm rounded transition-colors ${plotType.value === opt.value ? 'bg-brand-primary text-white font-semibold' : 'hover:bg-brand-border'}`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>
            {renderPlot()}
        </Card>
    );
}