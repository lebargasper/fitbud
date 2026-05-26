import cv2
import os
import numpy as np
from pathlib import Path

RAW_DIR       = Path("data/raw")
PROCESSED_DIR = Path("data/processed")
OUTPUT_SIZE   = (160, 160)   # širina × višina v pikslih

# DNN model files
SCRIPT_DIR   = Path(__file__).parent
PROTOTXT     = SCRIPT_DIR / "deploy.prototxt"
CAFFEMODEL   = SCRIPT_DIR / "res10_300x300_ssd_iter_140000.caffemodel"
 
CONFIDENCE_THRESHOLD = 0.7

# nalozi DNN detektor obrazov.
def load_face_detector() -> cv2.dnn_Net:
    if not PROTOTXT.exists() or not CAFFEMODEL.exists():
        raise FileNotFoundError(
            "DNN model fajli niso najdeni!\n"
            f"  Pričakovano: {PROTOTXT}\n"
            f"  Pričakovano: {CAFFEMODEL}\n"
            "Prenesi ju in daj v scripts/ mapo."
        )
    net = cv2.dnn.readNetFromCaffe(str(PROTOTXT), str(CAFFEMODEL))
    print("DNN detektor uspešno naložen.")
    return net

# zazna obraz na sliki in ga izreze ter doda padding
def detect_and_crop_face(image: np.ndarray,
                          net: cv2.dnn_Net,
                          padding: float = 0.2) -> np.ndarray | None:
    h, w = image.shape[:2]
 
    # priprava vhoda za DNN
    blob = cv2.dnn.blobFromImage(
        cv2.resize(image, (300, 300)),
        scalefactor=1.0,
        size=(300, 300),
        mean=(104.0, 177.0, 123.0)
    )
    net.setInput(blob)
    detections = net.forward()
 
    best_face = None
    best_confidence = 0.0
 
    for i in range(detections.shape[2]):
        confidence = detections[0, 0, i, 2]
 
        if confidence < CONFIDENCE_THRESHOLD:
            continue
 
        # koordinate obraza (relativne 0.0–1.0)
        box = detections[0, 0, i, 3:7] * np.array([w, h, w, h])
        x1, y1, x2, y2 = box.astype(int)
 
        # vzamemo obraz z največjo zaupnostjo
        if confidence > best_confidence:
            best_confidence = confidence
            best_face = (x1, y1, x2, y2)
 
    if best_face is None:
        return None
 
    x1, y1, x2, y2 = best_face
    fw = x2 - x1
    fh = y2 - y1
 
    # dodamo padding
    pad_w = int(fw * padding)
    pad_h = int(fh * padding)
 
    x1 = max(0, x1 - pad_w)
    y1 = max(0, y1 - pad_h)
    x2 = min(w, x2 + pad_w)
    y2 = min(h, y2 + pad_h)
 
    return image[y1:y2, x1:x2]
  
def convert_color_space(image: np.ndarray) -> np.ndarray:
    return cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

# linearizacija sivinskih vrednosti z CLAH, izbojsa kontrast obraza, ce je slaba osvetlitev
def equalize_histogram(image: np.ndarray) -> np.ndarray:
    lab = cv2.cvtColor(image, cv2.COLOR_RGB2LAB)
    l, a, b = cv2.split(lab)
 
    # CLAHE adaptivni histogram equalization
    clahe = cv2.createCLAHE(clipLimit=1.0, tileGridSize=(8, 8))
    l_eq = clahe.apply(l)
 
    lab_eq = cv2.merge([l_eq, a, b])
    return cv2.cvtColor(lab_eq, cv2.COLOR_LAB2RGB)
 
 
def normalize_pixels(image: np.ndarray) -> np.ndarray:
    return (image.astype(np.float32) / 255.0)
 
# prebere sliko, zazna obraz, jo pomanjša na OUTPUT_SIZE.
def preprocess_image(image_path: Path, net: cv2.dnn_Net) -> np.ndarray | None:
    image = cv2.imread(str(image_path))
    if image is None:
        print(f"  [OPOZORILO] Ne morem prebrati slike: {image_path.name}")
        return None
 
    face = detect_and_crop_face(image, net)
    if face is None:
        print(f"  [OPOZORILO] Obraz ni zaznan: {image_path.name}")
        return None
    
    rgb = convert_color_space(face)
    equalized = equalize_histogram(rgb)
    resized = cv2.resize(equalized, OUTPUT_SIZE, interpolation=cv2.INTER_AREA)
    normalized = normalize_pixels(resized)

    return normalized
 
 
# za vsako osebo v RAW_DIR preobdela vse slike in jih shrani v PROCESSED_DIR.
def process_all_users():
    if not RAW_DIR.exists():
        raise FileNotFoundError(f"Mapa s surovimi slikami ne obstaja: {RAW_DIR}")
 
    net = load_face_detector()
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
            processed = preprocess_image(img_path, net)
 
            if processed is not None:
                save_img = (processed * 255.0).astype(np.uint8)
                save_bgr = cv2.cvtColor(save_img, cv2.COLOR_RGB2BGR)
 
                out_path = out_folder / (img_path.stem + ".png")
                cv2.imwrite(str(out_path), save_bgr)
                total_ok += 1
            else:
                total_err += 1
 
    print(f"\n── Zaključeno ──────────────────────────────")
    print(f"  Uspešno obdelanih slik : {total_ok}")
    print(f"  Preskočenih (brez obraza): {total_err}")
    print(f"  Rezultati shranjeni v  : {PROCESSED_DIR}/")
 
  
if __name__ == "__main__":
    process_all_users()