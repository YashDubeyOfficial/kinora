import type { ComponentType } from 'react';
import { ProductPage } from '@kinora/ui/templates/product-page';
import { SalesDashboard } from '@kinora/ui/templates/sales-dashboard';
import { SignUp } from '@kinora/ui/templates/sign-up';
import { TravelOnboarding } from '@kinora/ui/templates/travel-onboarding';
import { WalletHome } from '@kinora/ui/templates/wallet-home';
import { WeatherToday } from '@kinora/ui/templates/weather-today';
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
];
