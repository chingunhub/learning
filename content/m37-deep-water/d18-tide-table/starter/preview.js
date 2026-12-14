import { watch } from './reef.js';
import * as compile from './src/compile.js';
import * as uniforms from './src/uniforms.js';
import * as current from './src/current.js';
import * as water from './src/water.js';

watch(18, { compile, uniforms, current, water });
