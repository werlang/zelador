import type React from 'react';
import {WindowStill} from './WindowStill';

/**
 * Composição principal. A duração provisória (300 frames a 30 fps) será
 * substituída pela duração do áudio na rodada 3.
 */
export const Tutorial: React.FC = () => <WindowStill />;
