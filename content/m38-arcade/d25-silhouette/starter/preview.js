import { cabinet } from './cabinet.js';
import * as directory from './src/directory.js';
import * as navigation from './src/navigation.js';
import * as sight from './src/sight.js';

import { customise } from './options.js';

cabinet({ customise, directory, navigation, sight });
