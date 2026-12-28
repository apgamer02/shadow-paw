import { ch1LostKitten } from './ch1-m1-lost-kitten';
import { ch1Brutus } from './ch1-m2-brutus';
import { ch1Squeaks } from './ch1-m3-squeaks';
import { ch2CheeseTwins } from './ch2-m1-cheese-twins';
import type { Mission } from './types';

/** All missions in story order. Add new missions to this list. */
export const MISSIONS: Mission[] = [ch1LostKitten, ch1Brutus, ch1Squeaks, ch2CheeseTwins];
