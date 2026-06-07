import pytest
import numpy as np
from pathlib import Path
from unittest.mock import patch
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "model"))

FAKE_EMB = np.zeros(512, dtype=np.float32)
FAKE_EMB[0] = 1.0

DIFFERENT_EMB = np.zeros(512, dtype=np.float32)
DIFFERENT_EMB[1] = 1.0

@pytest.fixture
def registered_dir(tmp_path):
    return tmp_path

@pytest.fixture
def registered_dir_with_user(tmp_path):
    np.save(str(tmp_path / "jernej.npy"), FAKE_EMB)
    return tmp_path

def test_load_threshold_iz_fajla(tmp_path):
    import identify
    threshold_path = tmp_path / "threshold.txt"
    threshold_path.write_text("0.85")
    with patch.object(identify, "THRESHOLD_PATH", threshold_path):
        result = identify.load_threshold()
    assert result == 0.85

def test_get_registered_users_z_uporabnikom(registered_dir_with_user):
    import identify
    with patch.object(identify, "EMBEDDINGS_DIR", registered_dir_with_user):
        result = identify.get_registered_users()
    assert "jernej" in result
    assert np.allclose(result["jernej"], FAKE_EMB)

def test_register_user_shrani_npy(registered_dir):
    import identify
    with patch("identify.preprocess_image", return_value=np.zeros((160, 160, 3), dtype=np.uint8)), \
         patch("identify.get_embedding", return_value=FAKE_EMB), \
         patch.object(identify, "EMBEDDINGS_DIR", registered_dir):
        result = identify.register_user("jernej", "slika.jpg")
    assert result["status"] == "registered"
    assert result["username"] == "jernej"
    assert (registered_dir / "jernej.npy").exists()

def test_identify_ni_registriranih(registered_dir):
    import identify
    with patch.object(identify, "EMBEDDINGS_DIR", registered_dir):
        result = identify.identify_user("slika.jpg")
    assert result["authenticated"] == False
    assert "error" in result

def test_identify_uspesno(registered_dir_with_user):
    import identify
    with patch("identify.preprocess_image", return_value=np.zeros((160, 160, 3), dtype=np.uint8)), \
         patch("identify.get_embedding", return_value=FAKE_EMB), \
         patch.object(identify, "EMBEDDINGS_DIR", registered_dir_with_user), \
         patch.object(identify, "load_threshold", return_value=0.5):
        result = identify.identify_user("slika.jpg")
    assert result["authenticated"] == True
    assert result["user"] == "jernej"
    assert "similarity" in result
    assert result["similarity"] > 0.5
