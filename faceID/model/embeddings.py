import os
import numpy as np
import pandas as pd
from PIL import Image
import torch
from facenet_pytorch import InceptionResnetV1
from torchvision import transforms

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
facenet = InceptionResnetV1(pretrained="vggface2").eval().to(device)

preprocess = transforms.Compose([
    transforms.Resize((160, 160)),
    transforms.ToTensor(),
])

def get_embedding(image_input):
    try:
        if isinstance(image_input, str):
            img = Image.open(image_input).convert("RGB")
        elif isinstance(image_input, np.ndarray):
            img = image_input

            if img.dtype != np.uint8:
                img = np.clip(img * 255, 0, 255).astype(np.uint8)

            img = Image.fromarray(img).convert("RGB")

        face_tensor = preprocess(img).unsqueeze(0).to(device)

        with torch.no_grad():
            emb = facenet(face_tensor)

        emb = emb.cpu().numpy().squeeze()
        emb = emb / np.linalg.norm(emb)

        return emb

    except Exception as e:
        print(f"Embedding error: {e}")
        return None

def build_embeddings(csv_path: str):
    df = pd.read_csv(csv_path)
    X, y = [], []
    for _, row in df.iterrows():
        emb = get_embedding(row["pot"])
        if emb is None:
            continue
        X.append(emb)
        y.append(row["uporabnik"])
    return np.array(X), np.array(y)

if __name__ == "__main__":
    X, y = build_embeddings("data/labels.csv")

    os.makedirs("results", exist_ok=True)
    np.savez("results/embeddings.npz", embeddings=X, labels=y)
    print(f"Uspesno shranjenih {X.shape[0]} vgradnih vektorjev oblikovanosti {X.shape[1]}.")