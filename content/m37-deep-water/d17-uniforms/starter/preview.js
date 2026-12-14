import { watch } from './reef.js';
import * as compile from './src/compile.js';
import * as uniforms from './src/uniforms.js';
import * as water from './src/water.js';

watch(17, { compile, uniforms, water });
