import cv2
import numpy as np
import albumentations as A
from pathlib import Path
 
PROCESSED_DIR = Path("data/processed")
AUGMENTED_DIR = Path("data/augmented")

# stevilo augmentiranih slik na originalno sliko
NUM_AUGMENTATIONS = 8

# augmentation pipeline
def get_augmentation_pipeline() -> A.Compose:
    return A.Compose([
        # horizontalni flip – 50% verjetnost
        A.HorizontalFlip(p=0.5),
 
        # rahla rotacija +/- 15 stopinj
        A.Rotate(limit=15, p=0.7),
 
        # sprememba svetlosti in kontrasta
        A.RandomBrightnessContrast(
            brightness_limit=0.3,
            contrast_limit=0.3,
            p=0.7
        ),
 
        # gaussian blur
        A.GaussianBlur(blur_limit=(3, 7), p=0.3),
 
        # gaussian šum
        A.GaussNoise(noise_scale_factor=0.05, p=0.2),
 
        # rahel crop in resize nazaj na originalno velikost
        A.RandomResizedCrop(
            size=(160, 160),
            scale=(0.85, 1.0),
            p=0.5
        ),
 
        # sprememba barvnega tona in nasičenosti
        A.HueSaturationValue(
            hue_shift_limit=10,
            sat_shift_limit=20,
            val_shift_limit=10,
            p=0.4
        ),
    ])

# iz ene slike ustvari num augmentiranih različic
def augment_image(image: np.ndarray,
                  pipeline: A.Compose,
                  num: int) -> list[np.ndarray]:
    # albumentations dela z RGB
    image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
 
    augmented_images = []
    for _ in range(num):
        result = pipeline(image=image_rgb)
        aug_bgr = cv2.cvtColor(result["image"], cv2.COLOR_RGB2BGR)
        augmented_images.append(aug_bgr)
 
    return augmented_images

# za vsako proccesed sliko augmentira in jih shrani v augmented
def augment_all_users():
    if not PROCESSED_DIR.exists():
        raise FileNotFoundError(
            f"Mapa s predobdelanimi slikami ne obstaja: {PROCESSED_DIR}\n"
            "Najprej zaženi preprocessing.py!"
        )
 
    pipeline = get_augmentation_pipeline()
    AUGMENTED_DIR.mkdir(parents=True, exist_ok=True)
 
    user_folders = [f for f in PROCESSED_DIR.iterdir() if f.is_dir()]
 
    if not user_folders:
        print("Ni najdenih map z uporabniki v data/processed/")
        return
 
    total_original  = 0
    total_augmented = 0
 
    for user_folder in sorted(user_folders):
        user_name  = user_folder.name
        out_folder = AUGMENTED_DIR / user_name
        out_folder.mkdir(parents=True, exist_ok=True)
 
        image_files = sorted(
            p for p in user_folder.iterdir()
            if p.suffix.lower() in {".jpg", ".jpeg", ".png"}
        )
 
        print(f"\nAugmentiram uporabnika: {user_name} ({len(image_files)} slik)")
 
        for img_path in image_files:
            image = cv2.imread(str(img_path))
            if image is None:
                print(f"  [OPOZORILO] Ne morem prebrati: {img_path.name}")
                continue
 
            # shrani originalno sliko tudi v augmented/
            orig_out = out_folder / img_path.name
            cv2.imwrite(str(orig_out), image)
            total_original += 1
 
            # ustvari augmentirane različice
            augmented = augment_image(image, pipeline, NUM_AUGMENTATIONS)
 
            for idx, aug_img in enumerate(augmented, start=1):
                aug_name = f"{img_path.stem}_aug{idx:02d}{img_path.suffix}"
                cv2.imwrite(str(out_folder / aug_name), aug_img)
                total_augmented += 1
 
        user_total = total_original + total_augmented
        print(f"  Skupaj slik za {user_name}: ~{len(image_files) * (NUM_AUGMENTATIONS + 1)}")
 
    print(f"\n── Zaključeno ──────────────────────────────────────")
    print(f"  Originalnih slik  : {total_original}")
    print(f"  Augmentiranih slik: {total_augmented}")
    print(f"  SKUPAJ            : {total_original + total_augmented}")
    print(f"  Rezultati shranjeni v: {AUGMENTED_DIR}/")

if __name__ == "__main__":
    augment_all_users()