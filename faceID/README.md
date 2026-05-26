# FaceID – 2FA Sistem z Zaznavo Obraza

Modul za dvofaktorsko avtentikacijo (2FA) na osnovi prepoznave obraza.  
Uporablja se kot dodatni varnostni korak pri prijavi v mobilno aplikacijo.

---

## Struktura map

```
FaceID/
├── data/
│   ├── raw/           # Surove slike, zajete s kamere (ni na Gitu)
│   ├── processed/     # Predobdelane slike (ni na Gitu)
│   ├── augmented/     # Augmentirane slike (ni na Gitu)
│   ├── train/         # Učne slike (ni na Gitu)
│   ├── val/           # Validacijske slike (ni na Gitu)
│   ├── test/          # Testne slike (ni na Gitu)
│   └── labels.csv     # Seznam vseh slik z labeli (ni na Gitu)
├── scripts/
│   ├── capture.py          # Zajem slik z webcama
│   ├── preprocessing.py    # Predobdelava slik
│   ├── augmentation.py     # Augmentacija podatkov
│   ├── split_dataset.py    # Razdelitev na train/val/test
│   ├── deploy.prototxt           # DNN model config (ni na Gitu)
│   └── res10_300x300_ssd_iter_140000.caffemodel  # DNN model (ni na Gitu)
├── models/            # Shranjeni modeli (ni na Gitu)
├── .gitignore
└── README.md
```

---

## Namestitev

```bash
py -m pip install opencv-python numpy albumentations
```

> ⚠️ Prepričaj se da imaš `opencv-python` in **ne** `opencv-python-headless`, sicer webcam okno ne bo delovalo.

---

## DNN model fajli

Prenesi oba fajla in ju daj v `scripts/` mapo:

```bash
py -c "import urllib.request; urllib.request.urlretrieve('https://raw.githubusercontent.com/opencv/opencv/master/samples/dnn/face_detector/deploy.prototxt', 'scripts/deploy.prototxt')"
```

```bash
py -c "import urllib.request; urllib.request.urlretrieve('https://github.com/opencv/opencv_3rdparty/raw/dnn_samples_face_detector_20170830/res10_300x300_ssd_iter_140000.caffemodel', 'scripts/res10_300x300_ssd_iter_140000.caffemodel')"
```

---

## Zajem slik

Zaženi webcam skripto z imenom uporabnika:

```bash
py scripts/capture.py --user ime_uporabnika
```

Primer:
```bash
py scripts/capture.py --user gasper
```

**Kontrole:**
- `PRESLEDNICA` = shrani sliko (samo ko je obraz zaznan)
- `Q` = zapri

Slike se shranijo v `data/raw/<ime_uporabnika>/`.  
Priporočeno: **vsaj 20 slik** na osebo, različni koti in osvetlitev.

---

## Predobdelava slik

```bash
py scripts/preprocessing.py
```

Za vsako sliko izvede:
1. Zaznavo in izrez obraza (DNN)
2. Resize na 160×160 px
3. Pretvorba BGR → RGB
4. Linearizacija kontrasta (CLAHE)
5. Normalizacija 0-255 → 0.0-1.0

Rezultati se shranijo v `data/processed/`.

---

## Augmentacija podatkov

```bash
py scripts/augmentation.py
```

Iz vsake slike ustvari **8 augmentiranih različic** z:
- horizontalnim flipom
- rotacijo ±15°
- spremembo svetlosti/kontrasta
- Gaussian blurom
- šumom
- random cropom

Rezultati se shranijo v `data/augmented/`.

---

## Razdelitev podatkov

```bash
py scripts/split_dataset.py
```

Razdeli podatke v razmerju **70% train / 15% val / 15% test**.  
Ustvari tudi `data/labels.csv` za Člana 2.

---

## Celoten pipeline (po vrstnem redu)

```bash
py scripts/capture.py --user ime_uporabnika
py scripts/preprocessing.py
py scripts/augmentation.py
py scripts/split_dataset.py
```

---

## Avtor

**Član 1** – zajem, predobdelava in augmentacija podatkov