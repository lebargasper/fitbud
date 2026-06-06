from flask import Flask, request, jsonify
import base64
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from model.identify import identify_face

app = Flask(__name__)

@app.route('/identify', methods=['POST'])
def identify():
    data = request.json
    if not data or 'image' not in data or 'username' not in data:
        return jsonify({'authenticated': False, 'error': 'Manjkajo podatki'}), 400

    username = data['username']
    base64_image = data['image'].split(",")[1] if "," in data['image'] else data['image']
    
    temp_path = f"temp_flask_{username}.jpg"
    
    try:
        with open(temp_path, "wb") as fh:
            fh.write(base64.b64decode(base64_image))
        
        result = identify_face(image_path=temp_path, target_user=username)
        
        if os.path.exists(temp_path):
            os.remove(temp_path)
            
        return jsonify(result)
        
    except Exception as e:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        return jsonify({'authenticated': False, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)