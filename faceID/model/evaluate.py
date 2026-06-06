import argparse
import numpy as np
import matplotlib.pyplot as plt
from pathlib import Path
from sklearn.metrics import confusion_matrix, ConfusionMatrixDisplay
from embeddings import get_embedding

MODEL_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = MODEL_DIR.parent
RESULTS_DIR = PROJECT_ROOT / "results"
THRESHOLD_PATH = RESULTS_DIR / "threshold.txt"

def load_test_set(test_dir):
    image_paths, labels = [], []
    for person_dir in sorted(Path(test_dir).iterdir()):
        if not person_dir.is_dir():
            continue
        for img_path in person_dir.glob("*"):
            if img_path.suffix.lower() in (".jpg", ".jpeg", ".png"):
                image_paths.append(str(img_path))
                labels.append(person_dir.name)
    return image_paths, labels

def build_test_embeddings(image_paths, labels):
    X, y = [], []
    for path, label in zip(image_paths, labels):
        emb = get_embedding(path)
        if emb is not None:
            X.append(emb)
            y.append(label)
    return np.array(X), np.array(y)


def load_registered(registered_dir):
    registered = {}
    for npy in Path(registered_dir).glob("*.npy"):
        registered[npy.stem] = np.load(npy)
    return registered

def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))

def predict(X_test, y_test, registered, threshold):
    y_true, y_pred = [], []
    for emb, true_label in zip(X_test, y_test):
        best_user, best_sim = None, -1.0
        for username, ref_emb in registered.items():
            sim = cosine_similarity(emb, ref_emb)
            if sim > best_sim:
                best_sim = sim
                best_user = username
        y_true.append(true_label)
        y_pred.append(best_user if best_sim >= threshold else "unknown")
    return y_true, y_pred

def compute_far_frr(y_true, y_pred, registered_names):
    fa, fr, genuine, impostor = 0, 0, 0, 0
    for true, pred in zip(y_true, y_pred):
        if true in registered_names:
            genuine += 1
            if pred != true:
                fr += 1
        else:
            impostor += 1
            if pred != "unknown":
                fa += 1
    far = fa / impostor if impostor > 0 else 0.0
    frr = fr / genuine if genuine > 0 else 0.0
    return far, frr

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--test_dir", default="data/test")
    parser.add_argument("--val_dir", default="data/val")
    parser.add_argument("--registered_dir", default="registered_users")
    args = parser.parse_args()

    registered = load_registered(args.registered_dir)
    print(f"Registrirani uporabniki: {list(registered.keys())}\n")
    registered_names = set(registered.keys())

    val_paths, val_labels = load_test_set(args.val_dir)
    print(f"Validacijskih slik: {len(val_paths)}")
    X_val, y_val = build_test_embeddings(val_paths, val_labels)

    thresholds = np.arange(0.3, 0.95, 0.05)
    best_threshold = 0.7
    best_score = float("inf")
    far_list, frr_list = [], []

    print(f"{'Threshold':>12} {'FAR':>8} {'FRR':>8} {'FAR+FRR':>10}")
    print("-" * 42)

    for t in thresholds:
        y_true, y_pred = predict(X_val, y_val, registered, t)
        far, frr = compute_far_frr(y_true, y_pred, registered_names)
        score = far + frr

        far_list.append(far)
        frr_list.append(frr)

        print(f"{t:>12.2f} {far:>8.4f} {frr:>8.4f} {score:>10.4f}")

        if score < best_score:
            best_score = score
            best_threshold = t

    print(f"\nOptimalen threshold (validacija): {best_threshold:.2f} | FAR+FRR: {best_score:.4f}")

    RESULTS_DIR.mkdir(exist_ok=True)

    plt.figure()
    plt.plot(far_list, frr_list, marker="o")
    for i, t in enumerate(thresholds):
        plt.annotate(f"{t:.2f}", (far_list[i], frr_list[i]), textcoords="offset points", xytext=(4, 4), fontsize=7)
    eer_idx = np.argmin(np.abs(np.array(far_list) - np.array(frr_list)))
    plt.plot(far_list[eer_idx], frr_list[eer_idx], "r*", markersize=12, label=f"EER ≈ {(far_list[eer_idx]+frr_list[eer_idx])/2:.4f}")
    plt.xlabel("FAR")
    plt.ylabel("FRR")
    plt.title("DET krivulja")
    plt.legend()
    plt.tight_layout()
    plt.savefig(str(RESULTS_DIR / "det_curve.png"))
    plt.show()

    image_paths, labels = load_test_set(args.test_dir)
    print(f"\nTestnih slik: {len(image_paths)}")
    X_test, y_test = build_test_embeddings(image_paths, labels)

    y_true, y_pred = predict(X_test, y_test, registered, best_threshold)
    far_test, frr_test = compute_far_frr(y_true, y_pred, registered_names)
    print(f"Testna množica → FAR: {far_test:.4f} | FRR: {frr_test:.4f} | FAR+FRR: {far_test+frr_test:.4f}")

    all_labels = sorted(set(y_true + y_pred))
    cm = confusion_matrix(y_true, y_pred, labels=all_labels)
    ConfusionMatrixDisplay(cm, display_labels=all_labels).plot(colorbar=False, cmap="Blues")
    plt.title("Konfuzijska matrika")
    plt.xticks(rotation=45)
    plt.tight_layout()
    plt.savefig(str(RESULTS_DIR / "confusion_matrix.png"))
    plt.show()

    with open(THRESHOLD_PATH, "w") as f:
        f.write(str(round(best_threshold, 2)))
    print(f"Threshold shranjen → {THRESHOLD_PATH}")