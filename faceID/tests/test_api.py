import pytest
import sys
import os

current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
sys.path.append(parent_dir)

from api import app 

@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

def test_identify_missing_data(client):
    response = client.post('/identify', json={})
    assert response.status_code == 400
    json_data = response.get_json()
    assert json_data['authenticated'] is False
    assert 'Manjkajo podatki' in json_data['error']

def test_identify_missing_image(client):
    response = client.post('/identify', json={'username': 'test_user'})
    assert response.status_code == 400
    json_data = response.get_json()
    assert 'Manjkajo podatki' in json_data['error']