"""
split_dataset.py
----------------
Član 1 – FaceID 2FA projekt
Razdelitev podatkov na train/val/test množice

Skripta prebere augmentirane slike iz data/augmented/,
jih razdeli v razmerju 70/15/15,
ter shrani v data/train/, data/val/, data/test/.

Poleg tega ustvari labels.csv z informacijami o vseh slikah.
"""

import cv2
import csv
import random
import shutil
import numpy as np
from pathlib import Path

AUGMENTED_DIR = Path("data/augmented")
TRAIN_DIR     = Path("data/train")
VAL_DIR       = Path("data/val")
TEST_DIR      = Path("data/test")
LABELS_CSV    = Path("data/labels.csv")

# razmerje razdelitve
TRAIN_RATIO = 0.70
VAL_RATIO   = 0.15
TEST_RATIO  = 0.15

# seed za ponovljivost
RANDOM_SEED = 42


# razdeli seznam v tri dele: train, val, test
def split_list(items: list, train_r: float, val_r: float) -> tuple:
    random.shuffle(items)
    n = len(items)
    train_end = int(n * train_r)
    val_end   = int(n * (train_r + val_r))

    return items[:train_end], items[train_end:val_end], items[val_end:]

# kopira slike v ciljno mapo pod podmapo uporabnika
def copy_images(image_paths: list[Path],
                dest_dir: Path,
                user_name: str):
    user_dir = dest_dir / user_name
    user_dir.mkdir(parents=True, exist_ok=True)

    for img_path in image_paths:
        shutil.copy2(img_path, user_dir / img_path.name)

# razdeli augmentirane slike na train/val/test in ustvari labels.csv.
def split_dataset():
    if not AUGMENTED_DIR.exists():
        raise FileNotFoundError(
            f"Mapa z augmentiranimi slikami ne obstaja: {AUGMENTED_DIR}\n"
            "Najprej zaženi augmentation.py!"
        )

    random.seed(RANDOM_SEED)

    # pocisti stare split mape
    for d in [TRAIN_DIR, VAL_DIR, TEST_DIR]:
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True, exist_ok=True)

    user_folders = [f for f in AUGMENTED_DIR.iterdir() if f.is_dir()]

    if not user_folders:
        print("Ni najdenih map z uporabniki v data/augmented/")
        return

    # za labels.csv
    csv_rows = []

    total_train = 0
    total_val   = 0
    total_test  = 0

    for user_folder in sorted(user_folders):
        user_name = user_folder.name

        image_files = [
            p for p in user_folder.iterdir()
            if p.suffix.lower() in {".jpg", ".jpeg", ".png"}
        ]

        if len(image_files) < 3:
            print(f"  [OPOZORILO] {user_name} ima premalo slik ({len(image_files)}), preskačem.")
            continue

        train_imgs, val_imgs, test_imgs = split_list(
            image_files, TRAIN_RATIO, VAL_RATIO
        )

        copy_images(train_imgs, TRAIN_DIR, user_name)
        copy_images(val_imgs,   VAL_DIR,   user_name)
        copy_images(test_imgs,  TEST_DIR,  user_name)

        # dodamo v CSV
        for img in train_imgs:
            csv_rows.append([str(TRAIN_DIR / user_name / img.name), user_name, "train"])
        for img in val_imgs:
            csv_rows.append([str(VAL_DIR / user_name / img.name), user_name, "val"])
        for img in test_imgs:
            csv_rows.append([str(TEST_DIR / user_name / img.name), user_name, "test"])

        print(f"\n{user_name}:")
        print(f"  train: {len(train_imgs)} | val: {len(val_imgs)} | test: {len(test_imgs)}")

        total_train += len(train_imgs)
        total_val   += len(val_imgs)
        total_test  += len(test_imgs)

    # Shrani labels.csv
    with open(LABELS_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["pot", "uporabnik", "split"])
        writer.writerows(csv_rows)

    print(f"\n── Zaključeno ──────────────────────────────────────")
    print(f"  Train : {total_train} slik")
    print(f"  Val   : {total_val} slik")
    print(f"  Test  : {total_test} slik")
    print(f"  SKUPAJ: {total_train + total_val + total_test} slik")
    print(f"  Labels CSV: {LABELS_CSV}")

if __name__ == "__main__":
    split_dataset()