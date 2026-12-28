import type { ComponentType } from 'react';
import { ProductPage } from '@kinora/ui/templates/product-page';
import { SalesDashboard } from '@kinora/ui/templates/sales-dashboard';
import { SignUp } from '@kinora/ui/templates/sign-up';
import { TravelOnboarding } from '@kinora/ui/templates/travel-onboarding';
import { WalletHome } from '@kinora/ui/templates/wallet-home';
import { WeatherToday } from '@kinora/ui/templates/weather-today';
import { MusicPlayer } from '@kinora/ui/templates/music-player';
import { ChatThread } from '@kinora/ui/templates/chat-thread';
import { HealthRings } from '@kinora/ui/templates/health-rings';
import { RecipeCard } from '@kinora/ui/templates/recipe-card';
import { FocusTimer } from '@kinora/ui/templates/focus-timer';
import { HabitGarden } from '@kinora/ui/templates/habit-garden';
import type { Demo } from './types';

function screen(slug: string, name: string, Component: ComponentType, ink?: Demo['ink']): Demo {
  return { slug, frame: 'fill', ink, render: () => <Component />, usage: `import { ${name} } from './kinora/templates/${slug}';\n\nexport default function Screen() {\n  return <${name} />;\n}` };
}

export const templates: Demo[] = [
  screen('travel-onboarding', 'TravelOnboarding', TravelOnboarding, 'light'),
  screen('sign-up', 'SignUp', SignUp),
  screen('wallet-home', 'WalletHome', WalletHome),
  screen('sales-dashboard', 'SalesDashboard', SalesDashboard),
  screen('product-page', 'ProductPage', ProductPage),
  screen('weather-today', 'WeatherToday', WeatherToday, 'light'),
  screen('music-player', 'MusicPlayer', MusicPlayer),
  screen('chat-thread', 'ChatThread', ChatThread),
  screen('health-rings', 'HealthRings', HealthRings),
  screen('recipe-card', 'RecipeCard', RecipeCard, 'dark'),
  screen('focus-timer', 'FocusTimer', FocusTimer),
  screen('habit-garden', 'HabitGarden', HabitGarden),
];
