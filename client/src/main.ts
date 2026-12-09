/**
 * Entry point: loads the published tracks from the backend and starts the game (startGame),
 * plus Google sign-in and best times when configured (startAccount).
 */
import { GameConfig as cfg } from './config/GameConfig';
import { OnlineTracks } from './online/OnlineTracks';
import { PublishedTracksApi } from './online/PublishedTracksApi';
import { startAccount } from './startAccount';
import { startGame } from './startGame';
import { MessageOverlay } from './ui/MessageOverlay';

// Set in client/.env.local (see .env.example). In development the backend is reached through the dev server's /api proxy.
const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : null);
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const tracks = apiUrl === null ? null : await new OnlineTracks(new PublishedTracksApi(apiUrl, cfg.online.timeoutMs)).load();

if (apiUrl === null || !tracks?.length) {
  // Nothing to play: the tracks live on the backend
  new MessageOverlay(document.getElementById('overlay')!).show(
    tracks ? 'No tracks yet' : 'Server unavailable',
    tracks ? 'Publish a track in the editor first' : 'Try again later (reload the page)',
  );
} else {
  const game = startGame(tracks.map((t) => t.level));
  if (googleClientId) startAccount({ apiUrl, googleClientId, game, trackIdAt: (index) => tracks[index].id });
}
