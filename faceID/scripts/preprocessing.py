import cv2
import os
import numpy as np
from pathlib import Path

RAW_DIR       = Path("data/raw")
PROCESSED_DIR = Path("data/processed")
OUTPUT_SIZE   = (160, 160)   # širina × višina v pikslih
 
# za zaznavo obraza od cv2
CASCADE_PATH = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"

# nalozi face detecor haar cascade
def load_face_detector() -> cv2.CascadeClassifier:
    detector = cv2.CascadeClassifier(CASCADE_PATH)
    if detector.empty():
        raise RuntimeError(f"Ne morem naložiti kaskade: {CASCADE_PATH}")
    return detector

# zazna obraz na sliki in ga izreze ter doda padding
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
 
    # dodamo padding
    h_img, w_img = image.shape[:2]
    pad_w = int(w * padding)
    pad_h = int(h * padding)
 
    x1 = max(0, x - pad_w)
    y1 = max(0, y - pad_h)
    x2 = min(w_img, x + w + pad_w)
    y2 = min(h_img, y + h + pad_h)
 
    return image[y1:y2, x1:x2]

# dobi sliko in jo pomanjsa, ce obraz ni zazna vrne none
def preprocess_image(image_path: Path,
                     detector: cv2.CascadeClassifier) -> np.ndarray | None:
    image = cv2.imread(str(image_path))
    if image is None:
        print(f"  [OPOZORILO] Ne morem prebrati slike: {image_path.name}")
        return None
 
    face = detect_and_crop_face(image, detector)
    if face is None:
        print(f"  [OPOZORILO] Obraz ni zaznan: {image_path.name}")
        return None
 
    resized = cv2.resize(face, OUTPUT_SIZE, interpolation=cv2.INTER_AREA)
    return resized

# za vsako osebo, ki je v RAW_DIR predela slike in jih shrani v PROCESSED_DIR
def process_all_users():
    if not RAW_DIR.exists():
        raise FileNotFoundError(f"Mapa s surovimi slikami ne obstaja: {RAW_DIR}")
 
    detector = load_face_detector()
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
 
    user_folders = [f for f in RAW_DIR.iterdir() if f.is_dir()]
 
    if not user_folders:
        print("Ni najdenih map z uporabniki v data/raw/")
        return
 
    total_ok  = 0
    total_err = 0
 
    for user_folder in sorted(user_folders):
        user_name = user_folder.name
        out_folder = PROCESSED_DIR / user_name
        out_folder.mkdir(parents=True, exist_ok=True)
 
        image_files = sorted(
            p for p in user_folder.iterdir()
            if p.suffix.lower() in {".jpg", ".jpeg", ".png"}
        )
 
        print(f"\nObdelujem uporabnika: {user_name} ({len(image_files)} slik)")
 
        for img_path in image_files:
            processed = preprocess_image(img_path, detector)
 
            if processed is not None:
                out_path = out_folder / img_path.name
                cv2.imwrite(str(out_path), processed)
                total_ok += 1
            else:
                total_err += 1
 
    print(f"\n── Zaključeno ──────────────────────────────")
    print(f"  Uspešno obdelanih slik : {total_ok}")
    print(f"  Preskočenih (brez obraza): {total_err}")
    print(f"  Rezultati shranjeni v  : {PROCESSED_DIR}/")
 
  
if __name__ == "__main__":
    process_all_users()