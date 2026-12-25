import { Engine } from './render/engine.js';
const engine = new Engine(document.getElementById('c')); window.__ready = true; window.__advance = () => engine.render();
