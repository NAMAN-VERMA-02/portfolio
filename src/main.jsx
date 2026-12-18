import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/base.css';
import './styles/shell.css';
import './styles/home.css';
import './styles/pages.css';
import App from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
