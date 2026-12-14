import { cabinet } from './cabinet.js';
import * as directory from './src/directory.js';
import * as navigation from './src/navigation.js';
import * as sight from './src/sight.js';
import * as bindings from './src/bindings.js';
import * as preferences from './src/preferences.js';
import * as lifetime from './src/lifetime.js';

import { customise } from './options.js';
import { probe } from './probe.js';

cabinet({ customise, probe, directory, navigation, sight, bindings, preferences, lifetime });
