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
│   └── augmented/     # Augmentirane slike za učenje (ni na Gitu)
├── scripts/
│   ├── preprocessing.py    # Predobdelava slik (resize, crop obraza)
│   ├── augmentation.py     # Augmentacija podatkov
│   └── split_dataset.py    # Razdelitev na train/val/test
├── models/            # Shranjeni modeli (ni na Gitu)
├── .gitignore
└── README.md
```

---

## Zahteve

```bash
pip install opencv-python numpy Pillow
py -m pip install opencv-python numpy Pillow
```

---

## Zajem podatkov

Slike se zajemajo prek mobilne kamere v mobilni aplikaciji.  
Za vsakega uporabnika je treba zajeti **vsaj 20–50 slik** v različnih pogojih:

- različni koti glave (levo, desno, ravno)
- različna osvetlitev (dnevna, umetna)
- z očali in brez (če je relevantno)

Slike se shranjujejo v mapo `data/raw/<ime_uporabnika>/`.

---

## Predobdelava

Skripta `scripts/preprocessing.py` za vsako sliko:

1. Zazna obraz z OpenCV
2. Izreže samo obraz (crop)
3. Pomanjša na 160×160 px
4. Shrani v `data/processed/<ime_uporabnika>/`

Zagon:
```bash
python scripts/preprocessing.py
```

---

## Augmentacija

Skripta `scripts/augmentation.py` iz vsake slike ustvari 5–10 različic z:

- horizontalnim flipom
- rahlo rotacijo (±15°)
- spremembo svetlosti/kontrasta
- Gaussian blurom

Zagon:
```bash
python scripts/augmentation.py
```

---

## Razdelitev podatkov

Skripta `scripts/split_dataset.py` razdeli podatke v razmerju **70 / 15 / 15**:

```
data/
├── train/
├── val/
└── test/
```

Zagon:
```bash
python scripts/split_dataset.py
```

---

## Avtor

**Član 1** – zajem, predobdelava in augmentacija podatkov