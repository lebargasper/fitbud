import cv2
import os
import numpy as np
from pathlib import Path

RAW_DIR       = Path("data/raw")
PROCESSED_DIR = Path("data/processed")
OUTPUT_SIZE   = (160, 160)   # širina × višina v pikslih
 
# za zaznavo obraza od cv2
CASCADE_PATH = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"

def load_face_detector() -> cv2.CascadeClassifier:
    detector = cv2.CascadeClassifier(CASCADE_PATH)
    if detector.empty():
        raise RuntimeError(f"Ne morem naložiti kaskade: {CASCADE_PATH}")
    return detector

def detect_and_crop_face(image: np.ndarray,
                          detector: cv2.CascadeClassifier,
                          padding: float = 0.2) -> np.ndarray | None:
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
 
    faces = detector.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(60, 60)
    )
 
    if len(faces) == 0:
        return None
 
    # vzamemo najvecji zaznani obraz
    x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
 
    # dodamo rob (padding)
    h_img, w_img = image.shape[:2]
    pad_w = int(w * padding)
    pad_h = int(h * padding)
 
    x1 = max(0, x - pad_w)
    y1 = max(0, y - pad_h)
    x2 = min(w_img, x + w + pad_w)
    y2 = min(h_img, y + h + pad_h)
 
    return image[y1:y2, x1:x2]