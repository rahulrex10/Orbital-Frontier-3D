// A small external module catches bundle fetch/evaluation failures, including WebGL constructor throws.
import {runStartup} from './startup-panel.mjs';
void runStartup({loadModule:()=>import('./bundle.js')});
