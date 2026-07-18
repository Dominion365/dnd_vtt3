/**
 * Wall Detection Module
 * Exports OpenCV.js based wall detection utilities
 */

export {
  loadOpenCV,
  isOpenCVReady,
  detectWalls,
  detectRooflessBattlemapWalls,
  getEdgePreview
} from './WallDetector';

export { default as WallDetector } from './WallDetector';
