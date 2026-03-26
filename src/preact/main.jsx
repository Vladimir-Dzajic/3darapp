import { render } from 'preact';
import App from './App.jsx';
import '../css/styles.css';
import '../js/shoelace.js';

window.__ARAPP_PREACT__ = true;

render(<App />, document.getElementById('app'));
