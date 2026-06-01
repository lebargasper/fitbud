import cv2
import numpy as np
import argparse
from pathlib import Path

RAW_DIR    = Path("data/raw")
SCRIPT_DIR = Path(__file__).parent
PROTOTXT   = SCRIPT_DIR / "deploy.prototxt"
CAFFEMODEL = SCRIPT_DIR / "res10_300x300_ssd_iter_140000.caffemodel"

CONFIDENCE_THRESHOLD = 0.6
OUTPUT_SIZE = (160, 160)

# nalozi DNN detektor obrazov
def load_detector() -> cv2.dnn_Net:
    if not PROTOTXT.exists() or not CAFFEMODEL.exists():
        raise FileNotFoundError(
            "DNN model fajli niso najdeni v scripts/ mapi!"
        )
    return cv2.dnn.readNetFromCaffe(str(PROTOTXT), str(CAFFEMODEL))

# Zazna obraz in vrne koordinateobraza
def detect_face(image: np.ndarray,
                net: cv2.dnn_Net):
    h, w = image.shape[:2]

    blob = cv2.dnn.blobFromImage(
        cv2.resize(image, (300, 300)),
        scalefactor=1.0,
        size=(300, 300),
        mean=(104.0, 177.0, 123.0)
    )
    net.setInput(blob)
    detections = net.forward()

    best_face       = None
    best_confidence = 0.0

    for i in range(detections.shape[2]):
        confidence = detections[0, 0, i, 2]
        if confidence < CONFIDENCE_THRESHOLD:
            continue

        box = detections[0, 0, i, 3:7] * np.array([w, h, w, h])
        x1, y1, x2, y2 = box.astype(int)

        if confidence > best_confidence:
            best_confidence = confidence
            best_face = (x1, y1, x2, y2)

    return best_face

# Odpre webcam in zajema slike za uporabnika.
#   SPACE = shrani sliko
#   Q     = zapri
def capture(user_name: str):
    out_dir = RAW_DIR / user_name
    out_dir.mkdir(parents=True, exist_ok=True)

    # stejemo od kje naprej shranjevati
    existing = list(out_dir.glob("*.jpg"))
    counter  = len(existing) + 1

    net = load_detector()
    cap = cv2.VideoCapture(0)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
    cap.set(cv2.CAP_PROP_AUTOFOCUS, 1)
    cap.set(cv2.CAP_PROP_AUTO_EXPOSURE, 1)

    if not cap.isOpened():
        raise RuntimeError("Ne morem odpreti webcama!")

    print(f"\nZajem slik za uporabnika: {user_name}")
    print(f"Slike se shranjujejo v: {out_dir}")
    print(f"PRESLEDNICA = shrani sliko | Q = zapri\n")

    while True:
        ret, frame = cap.read()
        if not ret:
            print("Napaka pri branju slike z webcama.")
            break

        display = frame.copy()
        face    = detect_face(frame, net)

        if face is not None:
            x1, y1, x2, y2 = face
            # narise zeleni pravokotnik okoli obraza
            cv2.rectangle(display, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(display, "Obraz zaznan", (x1, y1 - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
        else:
            cv2.putText(display, "Obraz ni zaznan", (20, 40),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)

        # info na sliki
        cv2.putText(display, f"Shranjenih: {counter - 1} slik", (20, display.shape[0] - 20),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
        cv2.putText(display, "PRESLEDNICA = shrani | Q = zapri",
                    (20, display.shape[0] - 45),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)

        cv2.imshow(f"Zajem slik – {user_name}", display)

        key = cv2.waitKey(1) & 0xFF

        # PRESLEDNICA – shrani sliko
        if key == ord(" "):
            if face is not None:
                img_name = f"img_{counter:03d}.jpg"
                cv2.imwrite(str(out_dir / img_name), frame)
                print(f"  Shranjeno: {img_name}")
                counter += 1
            else:
                print("  [OPOZORILO] Obraz ni zaznan, slika ni shranjena!")

        # Q – zapri
        elif key == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()

    print(f"\n── Zaključeno ──────────────────────────────")
    print(f"  Skupaj shranjenih slik: {counter - 1}")
    print(f"  Shranjeno v: {out_dir}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Zajem slik z webcama za FaceID")
    parser.add_argument(
        "--user",
        type=str,
        required=True,
        help="Ime uporabnika (npr. --user gasper)"
    )
    args = parser.parse_args()
    capture(args.user)