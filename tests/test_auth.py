import pytest
import json

def test_auth_flow(test_client, temp_data_dir):
    # 1. Register
    payload = {
        "name": "Test User",
        "email": "test@example.com",
        "password": "password123"
    }
    resp = test_client.post('/api/auth/register', 
                            data=json.dumps(payload),
                            content_type='application/json')
    assert resp.status_code == 201
    data = json.loads(resp.data)
    assert 'token' in data
    assert data['user']['email'] == "test@example.com"
    token = data['token']

    # 2. Login
    login_payload = {
        "email": "test@example.com",
        "password": "password123"
    }
    resp = test_client.post('/api/auth/login',
                           data=json.dumps(login_payload),
                           content_type='application/json')
    assert resp.status_code == 200
    assert 'token' in json.loads(resp.data)

    # 3. Invalid Login
    invalid_payload = {
        "email": "test@example.com",
        "password": "wrongpassword"
    }
    resp = test_client.post('/api/auth/login',
                           data=json.dumps(invalid_payload),
                           content_type='application/json')
    assert resp.status_code == 401

    # 4. Access Protected Endpoint
    resp = test_client.post('/api/reviews',
                           headers={'Authorization': f'Bearer {token}'},
                           data=json.dumps({"movie_id": "m1", "rating": 5.0, "text": "Good"}),
                           content_type='application/json')
    # Should fail because m1 doesn't exist in temp, but auth should pass
    # Since we are testing auth coverage, getting past 401 is success here
    assert resp.status_code != 401 
