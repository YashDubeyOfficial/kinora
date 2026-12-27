import { useEffect } from 'react';
import { Platform, type ViewStyle } from 'react-native';

export const isWeb = Platform.OS === 'web';

/** Styles that only exist in the browser, typed so React Native accepts them. */
export const webStyle = (style: Record<string, unknown>): ViewStyle => (isWeb ? (style as ViewStyle) : {});

export function useTitle(title: string) {
  useEffect(() => {
    if (isWeb) document.title = title;
  }, [title]);
}
