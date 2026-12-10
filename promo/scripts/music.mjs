import {ensureVenv, runPython} from './ensure-venv.mjs';

ensureVenv();
runPython('music/generate.py', process.argv.slice(2));
