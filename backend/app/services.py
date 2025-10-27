# backend/app/services.py
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score, confusion_matrix, classification_report,
    mean_absolute_error, mean_squared_error, r2_score
)
from sklearn.tree import plot_tree
import matplotlib.pyplot as plt
import io
import base64
import uuid
from typing import Dict, Any, List, Tuple

# Model Imports
from sklearn.linear_model import LinearRegression, Lasso, Ridge, LogisticRegression
from sklearn.preprocessing import PolynomialFeatures
from sklearn.svm import SVR, SVC
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.naive_bayes import GaussianNB
from xgboost import XGBRegressor
from lightgbm import LGBMRegressor

# In-memory storage for models and dataframes
DATA_STORAGE: Dict[str, pd.DataFrame] = {}
MODEL_STORAGE: Dict[str, Any] = {}

def get_model(model_name: str, model_type: str, hyperparameters: Dict[str, Any]):
    """Instantiates a model with given hyperparameters."""
    # Special case for Polynomial Regression which is a pipeline
    if model_name == 'Polynomial Regression':
        degree = int(hyperparameters.get('degree', 2))
        return Pipeline([
            ('poly', PolynomialFeatures(degree=degree, include_bias=False)),
            ('linear', LinearRegression())
        ])

    models = {
        'regression': {
            'Multiple Linear Regression': LinearRegression,
            'Lasso': Lasso,
            'Ridge': Ridge,
            'SVR': SVR,
            'Random Forest Regressor': RandomForestRegressor,
            'XGBoost Regressor': XGBRegressor,
            'LightGBM Regressor': LGBMRegressor,
        },
        'classification': {
            'Logistic Regression': LogisticRegression,
            'Random Forest Classifier': RandomForestClassifier,
            'Decision Tree Classifier': DecisionTreeClassifier,
            'K-Nearest Neighbors': KNeighborsClassifier,
            'Support Vector Machine': SVC,
            'Gaussian Naive Bayes': GaussianNB,
        }
    }
    try:
        model_class = models[model_type][model_name]
        return model_class(**hyperparameters)
    except KeyError:
        raise ValueError(f"Unsupported model '{model_name}' for type '{model_type}'")
    except TypeError as e:
        raise ValueError(f"Invalid hyperparameter for {model_name}: {e}")

def train_model_service(
    session_id: str,
    features: List[str],
    target: str,
    model_type: str,
    model_name: str,
    hyperparameters: Dict[str, Any]
) -> Tuple[str, Dict[str, Any], Dict[str, float], Any, Dict[str, Any]]:
    """Trains a model, evaluates it, and returns results."""
    if session_id not in DATA_STORAGE:
        raise ValueError("Dataset not found for this session.")
    
    df = DATA_STORAGE[session_id].copy()
    
    X = df[features]
    y = df[target]

    numeric_features = X.select_dtypes(include=np.number).columns.tolist()
    categorical_features = X.select_dtypes(exclude=np.number).columns.tolist()

    preprocessor = ColumnTransformer(
        transformers=[
            ('num', StandardScaler(), numeric_features),
            ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), categorical_features)
        ],
        remainder='passthrough'
    )
    
    model = get_model(model_name, model_type, hyperparameters)
    
    pipeline = Pipeline(steps=[('preprocessor', preprocessor), ('model', model)])
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)
    
    metrics = {}
    if model_type == 'regression':
        metrics['r2_score'] = r2_score(y_test, y_pred)
        metrics['mae'] = mean_absolute_error(y_test, y_pred)
        metrics['mse'] = mean_squared_error(y_test, y_pred)
        metrics['rmse'] = np.sqrt(metrics['mse'])
    else:
        metrics['accuracy'] = accuracy_score(y_test, y_pred)
        metrics['classification_report'] = classification_report(y_test, y_pred, output_dict=True, zero_division=0)
        cm = confusion_matrix(y_test, y_pred)
        metrics['confusion_matrix'] = cm.tolist()
        metrics['labels'] = sorted([str(l) for l in y.unique()])
    
    feature_importance, tree_plot_svg = {}, None
    model_step = pipeline.steps[-1][1]
    
    # Extract feature names after preprocessing
    try:
        cat_encoder = pipeline.named_steps['preprocessor'].named_transformers_['cat']
        cat_feature_names = list(cat_encoder.get_feature_names_out(categorical_features))
        all_feature_names = numeric_features + cat_feature_names
    except Exception:
        all_feature_names = features

    # Feature Importance for tree-based models and coefficients for linear models
    if hasattr(model_step, 'feature_importances_'):
        importances = model_step.feature_importances_
        feature_importance = dict(zip(all_feature_names, importances))
    elif hasattr(model_step, 'coef_'):
        coefs = model_step.coef_.flatten()
        if len(coefs) == len(all_feature_names):
            feature_importance = dict(zip(all_feature_names, coefs))

    if isinstance(model_step, DecisionTreeClassifier):
        try:
            fig, ax = plt.subplots(figsize=(25, 15))
            plot_tree(model_step, filled=True, feature_names=all_feature_names,
                      class_names=[str(c) for c in model_step.classes_], ax=ax, fontsize=10)
            buf = io.BytesIO()
            fig.savefig(buf, format='svg', bbox_inches='tight')
            tree_plot_svg = base64.b64encode(buf.getvalue()).decode('utf-8')
            plt.close(fig)
        except Exception as e:
            print(f"Could not generate tree plot: {e}")
            
    model_id = str(uuid.uuid4())
    MODEL_STORAGE[model_id] = pipeline
    
    return model_id, metrics, feature_importance, tree_plot_svg, model_step.get_params()

def predict_service(model_id: str, features: Dict[str, Any]) -> Any:
    """Makes a prediction using a stored model."""
    if model_id not in MODEL_STORAGE:
        raise ValueError("Model not found.")
    pipeline = MODEL_STORAGE[model_id]
    input_df = pd.DataFrame([features])
    prediction = pipeline.predict(input_df)
    return prediction[0].tolist()

def get_correlation_service(session_id: str, target: str = None) -> Dict[str, Any]:
    """Calculates correlation matrix or feature correlation with target."""
    if session_id not in DATA_STORAGE:
        raise ValueError("Dataset not found.")
    df = DATA_STORAGE[session_id]
    numeric_df = df.select_dtypes(include=np.number)
    
    if target:
        if target not in numeric_df.columns:
            raise ValueError(f"Target column '{target}' not found or is not numeric.")
        correlations = numeric_df.corrwith(numeric_df[target]).drop(target).to_dict()
        return {"type": "bar", "data": correlations}
    else:
        corr_matrix = numeric_df.corr()
        return {
            "type": "matrix",
            "columns": corr_matrix.columns.tolist(),
            "data": corr_matrix.values.tolist()
        }