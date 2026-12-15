import { createContext } from 'react';

/**
 * Whether the page was come to by the browser's back or forward. App reads it above its <Routes>:
 * below a <Routes> that is given its location (App's is, for „Wylogować się?” over a page) the
 * router calls every change of page such a move.
 */
export const HistoryMove = createContext(false);
