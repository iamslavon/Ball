/** Test-drive page: plays the track handed over by the editor, with the game's own code. */
import { startGame } from '@game/startGame';
import type { LevelDef } from '@shared/levels/LevelDef';
import { PLAY_TRACK_KEY } from './ui/PlayOverlay';

const json = sessionStorage.getItem(PLAY_TRACK_KEY);
if (json) startGame([JSON.parse(json) as LevelDef]);
else document.body.textContent = 'No track to drive: start the test drive with the Play button in the editor.';
