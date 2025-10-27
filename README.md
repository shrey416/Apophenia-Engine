# Apophenia Engine 
### *Finding Relations in Randomness*

This is a full-stack web app that allows users to upload a CSV dataset, interactively select features and a target, choose a machine learning model and its hyperparameters, train it, and view the results including metrics, plots, and a live prediction form.

**Tech Stack:**
- **Backend:** FastAPI, scikit-learn, pandas, XGBoost, LightGBM
- **Frontend:** React, Vite, Tailwind CSS, Framer Motion, Plotly.js

## Features

- **CSV Dataset Upload:** Simply drag and drop or select a CSV file.
- **Interactive Model Selection:**
    - Choose between Classification and Regression tasks.
    - Select from a variety of `scikit-learn` models.
    - Tune common hyperparameters directly from the UI.
- **Rich Results Visualization:**
    - View key metrics (Accuracy, R², MAE, MSE, etc.).
    - Interactive confusion matrix for classification tasks.
    - Feature importance/coefficients plot.
    - Decision Tree visualization.
- **Live Prediction:** Use the trained model to make predictions on new data points via a simple form.
- **Modern & Animated UI:** Built with Tailwind CSS and Framer Motion for a smooth, responsive, and professional user experience.
