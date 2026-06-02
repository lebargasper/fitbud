import os
import argparse
import numpy as np
import matplotlib.pyplot as plt
import joblib
import json

from PIL import Image
from sklearn.decomposition import PCA
from sklearn.svm import SVC
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split, GridSearchCV, StratifiedKFold
from sklearn.metrics import classification_report, accuracy_score, ConfusionMatrixDisplay, confusion_matrix
from sklearn.pipeline import Pipeline

RESULTS_DIR = "results"
os.makedirs(RESULTS_DIR, exist_ok=True)

def load_images(data_dir: str):
    X, y = [], []

    for person in sorted(os.listdir(data_dir)):
        person_dir = os.path.join(data_dir, person)
        if not os.path.isdir(person_dir):
            continue
        for fname in os.listdir(person_dir):
            if not fname.lower().endswith((".jpg", ".jpeg", ".png")):
                continue
            path = os.path.join(person_dir, fname)
            img = Image.open(path).convert("L")
            arr = np.array(img, dtype=np.float32) / 255.0
            X.append(arr.flatten())
            y.append(person)

    X = np.array(X)
    y = np.array(y)
    print(f"[Load] {X.shape[0]} slik | dimenzija vektorja: {X.shape[1]}")
    print(f"[Load] Osebe: {list(np.unique(y))}\n")
    return X, y

def optimize(X_train, y_train):
    pipeline = Pipeline([
        ("pca", PCA(whiten=True, random_state=42)),
        ("svm", SVC(kernel="rbf", probability=True)),
    ])

    param_grid = {
        "pca__n_components": [10, 50, 100],
        "svm__C": [0.1, 1.0, 10.0, 100.0],
        "svm__gamma": ["scale", "auto"],
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    grid = GridSearchCV(pipeline, param_grid, cv=cv,
                        scoring="accuracy", n_jobs=-1, verbose=1)

    print("Optimizacija: n_components x C x gamma ...\n")
    grid.fit(X_train, y_train)

    print(f"\nNajboljši parametri: {grid.best_params_}")
    print(f"Najboljša KV accuracy: {grid.best_score_:.4f}\n")
    return grid

def plot_eigenfaces(pca, image_size=(160, 160), n_show=10):
    fig, axes = plt.subplots(2, 5, figsize=(12, 5))
    for i, ax in enumerate(axes.flat):
        if i >= min(n_show, pca.n_components_):
            ax.axis("off")
            continue
        eigenface = pca.components_[i].reshape(image_size)
        ax.imshow(eigenface, cmap="gray")
        ax.set_title(f"Eigenface {i+1}", fontsize=9)
        ax.axis("off")
    plt.suptitle("Prvih 10 eigenfaces (PCA komponente)")
    plt.show()

def plot_results(y_test, y_pred, le):
    cm = confusion_matrix(y_test, y_pred)

    ConfusionMatrixDisplay(cm, display_labels=le.classes_).plot(
        colorbar=False,
        cmap="Blues"
    )

    plt.title("Konfuzijska matrika (testna množica)")
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.show()

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data_dir", default="data/train")
    args = parser.parse_args()
    data_dir = args.data_dir

    X, y = load_images(data_dir)

    le    = LabelEncoder()
    y_enc = le.fit_transform(y)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y_enc, test_size=0.2, stratify=y_enc, random_state=42
    )
    print(f"Split Train: {len(X_train)} | Test: {len(X_test)}\n")

    grid = optimize(X_train, y_train)
    best_model = grid.best_estimator_

    y_pred   = best_model.predict(X_test)
    test_acc = accuracy_score(y_test, y_pred)

    print("  REZULTATI NA TESTNI MNOŽICI")
    print(f"  Accuracy: {test_acc:.4f}\n")
    print(classification_report(y_test, y_pred, target_names=le.classes_))

    pca = best_model.named_steps["pca"]
    plot_eigenfaces(pca)
    plot_results(y_test, y_pred, le)

    joblib.dump(best_model, os.path.join(RESULTS_DIR, "eigenfaces_model.pkl"))
    joblib.dump(le, os.path.join(RESULTS_DIR, "label_encoder.pkl"))

    report_dict = classification_report(
        y_test, y_pred, target_names=le.classes_, output_dict=True
    )
    summary = {
        "model": "PCA (Eigenfaces) + SVC",
        "best_hyperparams": grid.best_params_,
        "cv_accuracy": round(grid.best_score_, 4),
        "test_accuracy": round(test_acc, 4),
        "per_class": report_dict,
    }

    print(f"\nSaved Model → {RESULTS_DIR}/eigenfaces_model.pkl")