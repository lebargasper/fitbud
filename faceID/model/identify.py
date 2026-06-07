import os
import argparse
import numpy as np
import cv2
import sys
from pathlib import Path
from embeddings import get_embedding
sys.path.append(str(Path(__file__).resolve().parents[1]))
from scripts.preprocessing import preprocess_image

MODEL_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = MODEL_DIR.parent
SCRIPTS_DIR = PROJECT_ROOT / "scripts"

EMBEDDINGS_DIR = PROJECT_ROOT / "registered_users"
THRESHOLD_PATH = PROJECT_ROOT / "results" / "threshold.txt"

DEFAULT_THRESHOLD = 0.7
DNN_CONFIDENCE = 0.7

PROTOTXT = SCRIPTS_DIR / "deploy.prototxt"
CAFFEMODEL = SCRIPTS_DIR / "res10_300x300_ssd_iter_140000.caffemodel"

os.makedirs(EMBEDDINGS_DIR, exist_ok=True)
net = cv2.dnn.readNetFromCaffe(str(PROTOTXT), str(CAFFEMODEL))

def load_threshold():
    if THRESHOLD_PATH.exists():
        with open(THRESHOLD_PATH) as f:
            return float(f.read().strip())
    return DEFAULT_THRESHOLD

def get_registered_users():
    users = {}
    for path in EMBEDDINGS_DIR.glob("*.npy"):
        users[path.stem] = np.load(path)
    return users

def register_user(username: str, image_path: str):
    processed = preprocess_image(image_path, net)
    emb = get_embedding(processed)
    if emb is None:
        return {"username": username, "status": "error", "error": "Embedding ni uspel."}
    save_path = EMBEDDINGS_DIR / f"{username}.npy"
    np.save(save_path, emb)
    print(f"[Register] {username} registriran")
    return {"username": username, "status": "registered"}

def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))

def identify_user(image_path: str):
    registered = get_registered_users()

    if not registered:
        return {
            "authenticated": False,
            "error": "Ni registriranih uporabnikov."
        }

    threshold = load_threshold()

    try:
        processed = preprocess_image(image_path, net)
        emb = get_embedding(processed)
    except ValueError as e:
        return {"authenticated": False, "error": str(e)}

    if emb is None:
        return {"authenticated": False, "error": "Embedding ni uspel."}

    best_user = None
    best_sim = -1.0

    for username, ref_emb in registered.items():
        sim = cosine_similarity(emb, ref_emb)
        if sim > best_sim:
            best_sim = sim
            best_user = username

    if best_sim < threshold:
        print(f"[Identify] UNKNOWN | similarity={best_sim:.4f}")
        return {
            "authenticated": False,
            "user": None,
            "similarity": round(best_sim, 4)
        }

    print(f"[Identify] {best_user} | similarity={best_sim:.4f}")
    return {
        "authenticated": True,
        "user": best_user,
        "similarity": round(best_sim, 4)
    }

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["register", "identify"], required=True)
    parser.add_argument("--image", required=True)
    parser.add_argument("--user", required=False)
    args = parser.parse_args()

    if args.mode == "register":
        if not args.user:
            raise ValueError("--user je obvezen za register")
        result = register_user(args.user, args.image)
    else:
        result = identify_user(args.image)

    print(result)