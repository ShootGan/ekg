import type { ComponentType } from 'react';
import { MenuPage } from './pages/MenuPage';
import { QuizPage } from './pages/QuizPage';
import { GaleriaPage } from './pages/GaleriaPage';

export interface NavItem {
  path: string;
  label: string;
  page: ComponentType;
}

export const NAV: NavItem[] = [
  { path: '/', label: 'Menu', page: MenuPage },
  { path: '/quiz', label: 'Quiz', page: QuizPage },
];

const GALERIA: NavItem = { path: '/galeria', label: 'Galeria', page: GaleriaPage };

export function matchRoute(path: string): NavItem {
  if (path === '/galeria') return GALERIA;
  return path === '/quiz' || path.startsWith('/quiz/') ? NAV[1] : NAV[0];
}
