import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/global.css';
import { supabase } from '@/lib/supabase'

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
