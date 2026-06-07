import pytest
import cv2
import numpy as np
from pathlib import Path
import sys
 
sys.path.append(str(Path(__file__).resolve().parents[1] / "scripts"))
 
from preprocessing import convert_color_space
from augmentation import get_augmentation_pipeline, augment_image
from split_dataset import split_list

@pytest.fixture
def dummy_image():
    return np.random.randint(0, 255, (160, 160, 3), dtype=np.uint8)
 
@pytest.fixture
def dummy_augmented_dir(tmp_path):
    user_dir = tmp_path / "data" / "augmented" / "test_user"
    user_dir.mkdir(parents=True)
    for i in range(10):
        img = np.random.randint(0, 255, (160, 160, 3), dtype=np.uint8)
        cv2.imwrite(str(user_dir / f"img_{i:03d}.png"), img)
    return tmp_path

# for preprocessing.py
def test_convert_color_space_shape(dummy_image):
    rgb = convert_color_space(dummy_image)
    assert rgb.shape == dummy_image.shape

# for augmentation
def test_augment_image_count(dummy_image):
    pipeline = get_augmentation_pipeline()
    augmented = augment_image(dummy_image, pipeline, num=8)
    assert len(augmented) == 8

def test_augment_image_shape(dummy_image):
    pipeline = get_augmentation_pipeline()
    augmented = augment_image(dummy_image, pipeline, num=3)
    for img in augmented:
        assert img.shape == (160, 160, 3)

# for split dataset
def test_split_list_count():
    items = list(range(100))
    train, val, test = split_list(items, 0.70, 0.15)
    assert len(train) + len(val) + len(test) == 100