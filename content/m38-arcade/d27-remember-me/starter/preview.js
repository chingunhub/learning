import { cabinet } from './cabinet.js';
import * as directory from './src/directory.js';
import * as navigation from './src/navigation.js';
import * as sight from './src/sight.js';
import * as bindings from './src/bindings.js';
import * as preferences from './src/preferences.js';

import { customise } from './options.js';

cabinet({ customise, directory, navigation, sight, bindings, preferences });
