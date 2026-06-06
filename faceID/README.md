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
├── model/
│   ├── embeddings.py         # FaceNet logika
│   ├── evaluate.py           # Evalvacija modela
│   └── identify.py           # Registracija in identifikacija uporabnika
├── results/
│   ├── threshold.txt         # Optimiziran prag zaupanja (privzeto: 0.7)
│   ├── confusion_matrix.png  # Konfuzijska matrika
├── registered_users/         # .npy FaceNet embeddingi registriranih uporabnikov
├── scripts/
│   ├── capture.py                               # Zajem slik z webcama
│   ├── preprocessing.py                         # Predobdelava slik
│   ├── augmentation.py                          # Augmentacija podatkov
│   ├── split_dataset.py                         # Razdelitev na train/val/test
│   ├── run_pipeline.py                          # Zažene celoten pipeline naenkrat
│   ├── deploy.prototxt                          # DNN model config
│   └── res10_300x300_ssd_iter_140000.caffemodel # DNN model
├── requirements.txt
├── .gitignore
└── README.md
```

---

## Namestitev

```bash
pip install -r requirements.txt
```

Prepričaj se da imaš `opencv-python` in **ne** `opencv-python-headless`, sicer webcam okno ne bo delovalo.  
Skripte zahtevajo **Python 3.12**.

---

## DNN model datoteke

Prenesi oba fajla, če nista v `scripts/`:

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
Priporočeno: **vsaj 40 slik** na osebo, različni koti in osvetlitev.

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

1. **preprocessing.py** – izrez obraza, resize na 160×160, normalizacija → `data/processed/`
2. **augmentation.py** – 8 različic na sliko → `data/augmented/`
3. **split_dataset.py** – 70/15/15 razdelitev → `data/train/`, `data/val/`, `data/test/` + `labels.csv`

---

## Evalvacija modela

Pred evalvacijo se registriraj (glej spodaj) in dodaj tujce v `data/test/unknown/` za smiseln FAR izračun.

### Windows

```bash
py model/evaluate.py
py model/evaluate.py --test_dir data/test --registered_dir registered_users
```

### macOS / Linux

```bash
python3 model/evaluate.py
python3 model/evaluate.py --test_dir data/test --registered_dir registered_users
```

Evalvacija preizkusi thresholde od `0.30` do `0.95` in izbere optimalnega glede na minimalen `FAR + FRR`.

Shranjeni izhodi:

- `results/threshold.txt` – optimiziran prag, ki ga `identify.py` avtomatsko prebere

---

## Registracija in identifikacija uporabnika

Skripti `identify.py` se zaganja iz korenskega direktorija projekta (`FaceID/`).

### Registracija novega uporabnika

Shrani FaceNet embedding obraza v `registered_users/`. Argument `--user` je obvezen. Podaj **surovo (raw) sliko** — skripta sama zazna in izreže obraz.

#### Windows

```bash
py model/identify.py --mode register --user ime_uporabnika --image pot/do/slike.jpg
```

#### macOS / Linux

```bash
python3 model/identify.py --mode register --user ime_uporabnika --image pot/do/slike.jpg
```

### Identifikacija uporabnika

Model sam ugotovi kdo je na sliki — `--user` ni potreben.

#### Windows

```bash
py model/identify.py --mode identify --image pot/do/slike.jpg
```

#### macOS / Linux

```bash
python3 model/identify.py --mode identify --image pot/do/slike.jpg
```

**Primer izpisa — uspešna identifikacija:**

```
[Identify] gasper | similarity=0.9312
{'authenticated': True, 'user': 'gasper', 'similarity': 0.9312}
```

**Primer izpisa — neznan obraz:**

```
[Identify] UNKNOWN | similarity=0.4201
{'authenticated': False, 'user': None, 'similarity': 0.4201}
```

**Prag zaupanja** je privzeto `0.7`. Po evalvaciji se avtomatsko posodobi v `results/threshold.txt`.

---

## Avtor

**Gašper Lebar - član 1** – zajem, predobdelava in augmentacija podatkov
**Jernej Rogač - član 2** – izbira pristopa, priprava modela, učenje in hiperparametri
