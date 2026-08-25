import {Platform} from 'react-native';

/** Max content width on iPad — keeps phone-like reading width while centered. */
export const CONTENT_MAX_WIDTH = 680;

export function isTabletDevice(): boolean {
  return Platform.OS === 'ios' && Platform.isPad;
}

export function modalPresentationStyle(): 'fullScreen' | 'pageSheet' {
  return isTabletDevice() ? 'pageSheet' : 'fullScreen';
}
