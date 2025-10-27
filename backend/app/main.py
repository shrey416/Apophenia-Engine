# backend/app/main.py
import pandas as pd
import io
import uuid
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional

from . import models, services

app = FastAPI(
    title="Interactive ML API",
    description="API for training ML models interactively from a web UI.",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SESSIONS = {}
def get_session_id():
    session_id = "user_session_01"
    if session_id not in SESSIONS: SESSIONS[session_id] = {}
    return session_id

@app.post("/upload", response_model=models.ColumnInfo)
async def upload_dataset(file: UploadFile = File(...), session_id: str = Depends(get_session_id)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Invalid file type. Please upload a CSV.")
    try:
        contents = await file.read()
        df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
        df = df.dropna()
        dtypes = {col: str(dtype) for col, dtype in df.dtypes.items()}
        services.DATA_STORAGE[session_id] = df
        return {"columns": df.columns.tolist(), "dtypes": dtypes}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing file: {e}")

@app.post("/train", response_model=models.TrainResponse)
async def train_model(request: models.TrainRequest, session_id: str = Depends(get_session_id)):
    try:
        model_id, metrics, f_importance, tree_plot, params = services.train_model_service(
            session_id=session_id,
            features=request.feature_columns,
            target=request.target_column,
            model_type=request.model_type,
            model_name=request.model_name,
            hyperparameters=request.hyperparameters
        )
        return models.TrainResponse(model_id=model_id, metrics=metrics, feature_importance=f_importance, tree_plot=tree_plot, model_params=params)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"An unexpected error occurred: {e}")

@app.post("/predict", response_model=models.PredictionResponse)
async def predict(request: models.PredictionRequest):
    try:
        sanitized_features = {}
        for key, value in request.features.items():
            try: sanitized_features[key] = float(value)
            except (ValueError, TypeError): sanitized_features[key] = value
        prediction = services.predict_service(model_id=request.model_id, features=sanitized_features)
        return models.PredictionResponse(prediction=prediction)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")

@app.get("/plots/correlation")
async def get_correlation_plot(target: Optional[str] = Query(None), session_id: str = Depends(get_session_id)):
    """Provides data for correlation plots."""
    try:
        data = services.get_correlation_service(session_id, target)
        return data
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def read_root():
    return {"message": "Welcome to the Interactive ML API v1.1"}