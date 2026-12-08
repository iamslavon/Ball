import { LEVELS } from '@shared/levels/levels';
import { TrackList } from './ui/TrackList';

// Composition root
const root = document.getElementById('tracks');
if (!root) throw new Error('#tracks element missing');

new TrackList(root).show(LEVELS);
