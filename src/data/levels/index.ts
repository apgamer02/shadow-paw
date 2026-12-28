import { ch1LostKitten } from './ch1-m1-lost-kitten';
import { ch1Brutus } from './ch1-m2-brutus';
import { ch1Squeaks } from './ch1-m3-squeaks';
import { ch2CheeseTwins } from './ch2-m1-cheese-twins';
import { ch2BigCheese } from './ch2-m2-big-cheese';
import { ch2LanternFestival } from './ch2-m3-lantern-festival';
import { ch3CaptainGull } from './ch3-m1-captain-gull';
import { ch3RatShip } from './ch3-m2-rat-ship';
import { ch3RiverRun } from './ch3-m3-river-run';
import type { Mission } from './types';

/** All missions in story order. Add new missions to this list. */
export const MISSIONS: Mission[] = [ch1LostKitten, ch1Brutus, ch1Squeaks, ch2CheeseTwins, ch2BigCheese, ch2LanternFestival, ch3CaptainGull, ch3RatShip, ch3RiverRun];
