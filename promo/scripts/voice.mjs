import {ensureVenv, runPython} from './ensure-venv.mjs';

ensureVenv();
runPython('voice/synthesize.py');
