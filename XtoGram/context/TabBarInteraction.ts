import { createContext } from 'react';

// The tab bar lives outside Home, so its touch lock belongs to the navigator.
export const SetTabBarLocked = createContext<(locked: boolean) => void>(() => {});
