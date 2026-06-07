from flask import Flask, request, jsonify
import base64
import os
import sys

current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.append(current_dir)
sys.path.append(os.path.join(current_dir, "model"))

from model.identify import identify_user, register_user

app = Flask(__name__)

@app.route('/register', methods=['POST'])
def register():
    data = request.json
    if not data or 'image' not in data or 'username' not in data:
        return jsonify({'success': False, 'error': 'Manjkajo podatki'}), 400
 
    username = data['username']
    base64_image = data['image'].split(",")[1] if "," in data['image'] else data['image']
    temp_path = f"temp_register_{username}.jpg"
 
    try:
        with open(temp_path, "wb") as fh:
            fh.write(base64.b64decode(base64_image))
 
        result = register_user(image_path=temp_path, username=username)
 
        if os.path.exists(temp_path):
            os.remove(temp_path)
 
        if result.get('status') == 'registered':
            return jsonify({'success': True, 'message': f'Uporabnik {username} uspešno registriran'})
        else:
            return jsonify({'success': False, 'error': result.get('error', 'Registracija ni uspela')}), 500
 
    except Exception as e:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        return jsonify({'success': False, 'error': str(e)}), 500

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
        
        result = identify_user(image_path=temp_path)
        
        if os.path.exists(temp_path):
            os.remove(temp_path)
            
        if isinstance(result, dict) and result.get('authenticated'):
            recognized_user = result.get('user')
            
            if recognized_user == username:
                return jsonify(result)
                
        return jsonify({'authenticated': False, 'error': 'Obraz ne ustreza prijavljenemu uporabniku.'})
        
    except Exception as e:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        return jsonify({'authenticated': False, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)