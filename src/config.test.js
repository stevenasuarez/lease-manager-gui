// La dirección del backend sale de src/config.js.

afterEach(() => {
  delete process.env.REACT_APP_API_URL;
  jest.resetModules();
});

test('por defecto el backend es http://localhost:8080', () => {
  delete process.env.REACT_APP_API_URL;
  const { API_URL } = require('./config');
  expect(API_URL).toBe('http://localhost:8080');
});

test('REACT_APP_API_URL cambia la dirección del backend', () => {
  process.env.REACT_APP_API_URL = 'http://192.168.0.10:9090';
  const { API_URL } = require('./config');
  expect(API_URL).toBe('http://192.168.0.10:9090');
});
