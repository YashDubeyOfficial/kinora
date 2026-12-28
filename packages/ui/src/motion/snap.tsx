/** Snapping for the browser, where `snapToInterval` and `snapToOffsets` do nothing. */
import { Platform, type ViewStyle } from 'react-native';

const web = (style: object): ViewStyle => (Platform.OS === 'web' ? (style as ViewStyle) : {});

/** Style for the list. */
export const snapList = (axis: 'x' | 'y'): ViewStyle => web({ scrollSnapType: `${axis} mandatory` });

/** Style for each place the list may stop. Put it on a view that does not move by itself. */
export const snapStop = (align: 'start' | 'center'): ViewStyle => web({ scrollSnapAlign: align });
