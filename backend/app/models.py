# backend/app/models.py
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional, Union

class TrainRequest(BaseModel):
    feature_columns: List[str]
    target_column: str
    model_type: str # 'regression' or 'classification'
    model_name: str
    hyperparameters: Dict[str, Any] = Field(default_factory=dict)

class PredictionRequest(BaseModel):
    model_id: str
    features: Dict[str, Union[float, int, str]]

class PredictionResponse(BaseModel):
    prediction: Any

class TrainResponse(BaseModel):
    model_id: str
    metrics: Dict[str, Any]
    feature_importance: Optional[Dict[str, float]] = None
    tree_plot: Optional[str] = None # For decision trees, SVG string
    model_params: Dict[str, Any]

class ErrorResponse(BaseModel):
    detail: str

class ColumnInfo(BaseModel):
    columns: List[str]
    dtypes: Dict[str, str]