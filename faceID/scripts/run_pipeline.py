import subprocess
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).parent

def run_script(script_name: str):
    # zazene skripto in izpise rezultat
    script_path = SCRIPT_DIR / script_name
    print(f"\n{'='*50}")
    print(f"  Zaganjam: {script_name}")
    print(f"{'='*50}")

    result = subprocess.run(
        [sys.executable, str(script_path)],
        capture_output=False
    )

    if result.returncode != 0:
        print(f"\n[NAPAKA] {script_name} se je končal z napako!")
        sys.exit(1)
    else:
        print(f"\n[OK] {script_name} uspešno zaključen!")

if __name__ == "__main__":
    print("\nFaceID Data Pipeline")
    print("Zaganjam vse korake po vrstnem redu...\n")

    run_script("preprocessing.py")
    run_script("augmentation.py")
    run_script("split_dataset.py")

    print(f"\n{'='*50}")
    print("Celoten pipeline uspešno zaključen!")
    print(f"{'='*50}\n")