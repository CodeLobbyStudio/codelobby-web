import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { askForWhatThePageNeeds } from './openedOn';
import { dissolveHistory } from './pageTransition';
import { editorFontFace } from '../features/workspace/editorFont';
import '@fontsource-variable/space-grotesk/wght.css';
import './styles.css';

// The home page's first film is made of code, but it comes only after the page's first picture: its
// font is asked for now, so that it is there with it.
if (window.location.pathname === '/')
  document.fonts?.load(editorFontFace).catch(() => undefined);

askForWhatThePageNeeds(window.location.pathname);
dissolveHistory();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
