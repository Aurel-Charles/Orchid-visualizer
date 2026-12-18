// Starts the app: puts <App /> in the page's <div id="root">.
// (No React StrictMode: in development it starts every effect twice, which would start the
//  screen's animation loop and the MIDI connection twice.)
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/fonts.css';
import './styles/base.css';

createRoot(document.getElementById('root')).render(<App />);
