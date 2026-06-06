# FaceID – 2FA Sistem z Zaznavo Obraza

Modul za dvofaktorsko avtentikacijo (2FA) na osnovi prepoznave obraza.  
Uporablja se kot dodatni varnostni korak pri prijavi v mobilno aplikacijo.

---

## Struktura map

```
FaceID/
├── data/
│   ├── raw/           # Surove slike, zajete s kamere
│   ├── processed/     # Predobdelane slike
│   ├── augmented/     # Augmentirane slike
│   ├── train/         # Učne slike
│   ├── val/           # Validacijske slike
│   ├── test/          # Testne slike
│   └── labels.csv     # Seznam vseh slik z labeli
├── scripts/
│   ├── capture.py          # Zajem slik z webcama
│   ├── preprocessing.py    # Predobdelava slik
│   ├── augmentation.py     # Augmentacija podatkov
│   ├── split_dataset.py    # Razdelitev na train/val/test
│   ├── run_pipeline.py     # Zažene celoten pipeline naenkrat
│   ├── deploy.prototxt           # DNN model config
│   └── res10_300x300_ssd_iter_140000.caffemodel  # DNN model
├── .gitignore
└── README.md
```

---

## Namestitev

### Windows
```bash
py -m pip install opencv-python numpy albumentations
```

### macOS / Linux
```bash
pip3 install opencv-python numpy albumentations
```

Prepričaj se da imaš `opencv-python` in **ne** `opencv-python-headless`, sicer webcam okno ne bo delovalo.

Skripte zahtevajo **Python 3.9 ali novejši**.

---

## DNN model fajli

Prenesi oba fajla, če nista v scripts in ju daj v `scripts/` mapo:

### Windows
```bash
py -c "import urllib.request; urllib.request.urlretrieve('https://raw.githubusercontent.com/opencv/opencv/master/samples/dnn/face_detector/deploy.prototxt', 'scripts/deploy.prototxt')"
py -c "import urllib.request; urllib.request.urlretrieve('https://github.com/opencv/opencv_3rdparty/raw/dnn_samples_face_detector_20170830/res10_300x300_ssd_iter_140000.caffemodel', 'scripts/res10_300x300_ssd_iter_140000.caffemodel')"
```

### macOS / Linux
```bash
python3 -c "import urllib.request; urllib.request.urlretrieve('https://raw.githubusercontent.com/opencv/opencv/master/samples/dnn/face_detector/deploy.prototxt', 'scripts/deploy.prototxt')"
python3 -c "import urllib.request; urllib.request.urlretrieve('https://github.com/opencv/opencv_3rdparty/raw/dnn_samples_face_detector_20170830/res10_300x300_ssd_iter_140000.caffemodel', 'scripts/res10_300x300_ssd_iter_140000.caffemodel')"
```

---

## Zajem slik

Zaženi webcam skripto z imenom uporabnika:

### Windows
```bash
py scripts/capture.py --user ime_uporabnika
```

### macOS / Linux
```bash
python3 scripts/capture.py --user ime_uporabnika
```

**Kontrole:**
- `PRESLEDNICA` = shrani sliko (samo ko je obraz zaznan)
- `Q` = zapri

Slike se shranijo v `data/raw/<ime_uporabnika>/`.  
Priporočeno: **vsaj 20 slik** na osebo, različni koti in osvetlitev.

---

## Celoten pipeline (po vrstnem redu)

### Možnost 1 – vse naenkrat (priporočeno)

#### Windows
```bash
py scripts/run_pipeline.py
```

#### macOS / Linux
```bash
python3 scripts/run_pipeline.py
```

### Možnost 2 – korak za korakom

#### Windows
```bash
py scripts/preprocessing.py
py scripts/augmentation.py
py scripts/split_dataset.py
```

#### macOS / Linux
```bash
python3 scripts/preprocessing.py
python3 scripts/augmentation.py
python3 scripts/split_dataset.py
```

Pipeline izvede:
1. **preprocessing.py** – izrez obraza, resize, normalizacija → `data/processed/`
2. **augmentation.py** – 8 različic na sliko → `data/augmented/`
3. **split_dataset.py** – 70/15/15 razdelitev → `data/train/`, `data/val/`, `data/test/` + `labels.csv`

---

## Avtor

**Gašper Lebar - član 1** – zajem, predobdelava in augmentacija podatkov