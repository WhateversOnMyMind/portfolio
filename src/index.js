import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

const data = document.getElementById("initial-data");
const initial = data ? JSON.parse(data.textContent) : {};
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App path={window.location.pathname} {...initial} />
  </React.StrictMode>
);
reportWebVitals();
