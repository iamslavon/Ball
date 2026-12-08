/** Entry point: the game with the built-in tracks. Wiring lives in startGame (composition root). */
import { LEVELS } from '@shared/levels/levels';
import { startGame } from './startGame';

startGame(LEVELS);
