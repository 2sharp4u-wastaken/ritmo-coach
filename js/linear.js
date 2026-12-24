// Menus for the 16th-note games; their data and settings are in lineardata.js.
import { gameState, gameMenu, gameStars } from './beats.js';
import { LINEAR_GAME, POSITION_GAME, GROOVE16_GAME, ADVANCED_GAME } from './lineardata.js';
export * from './lineardata.js';

export const linearMenu = (p, onExit, log) => gameMenu(LINEAR_GAME, p, onExit, log);
export const linearStars = p => gameStars(LINEAR_GAME, p);
export const positionsMenu = (p, onExit, log) => gameMenu(POSITION_GAME, p, onExit, log);
export const positionStars = p => gameStars(POSITION_GAME, p);
export const linearState = (p, id) => gameState(LINEAR_GAME, p, id);
export const grooves16Menu = (p, onExit, log) => gameMenu(GROOVE16_GAME, p, onExit, log);
export const groove16Stars = p => gameStars(GROOVE16_GAME, p);
export const advancedMenu = (p, onExit, log) => gameMenu(ADVANCED_GAME, p, onExit, log);
export const advancedStars = p => gameStars(ADVANCED_GAME, p);
