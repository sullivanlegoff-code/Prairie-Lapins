import {accountKnown} from './cloud/accountState';
import Phaser from 'phaser';
import {installImageTwins, installWebpTwins} from './display/webpTwins';
import {MeadowScene} from './display/MeadowScene';
import {mountArtStatus} from './display/artStatus';
import {GameController} from './application/GameController';
import {bindLifecycle} from './application/lifecycle';
import {browserStorage} from './persistence/browserStorage';
import {requestPersistentStorage} from './persistence/persistentStorage';
import {browserLifecycle} from './display/browserLifecycle';
import {bindAppViewport} from './display/appViewport';
import {requestMobileFullscreen} from './display/fullscreen';
import {mountSavePanel} from './display/SavePanel';
import {GameUI} from './ui/GameUI';
import {PreferenceStore} from './ui/preferences';
import {BUILD_REVISION, RELEASE_LABEL} from './config/release';
import {DECORATIONS_PREVIEW_BUILD, LABORATORY_BUILD, sessionPolicy} from './config/runtime';
import './display/styles.css';
import './display/meadow-navigation.css';
import './display/breeding.css';
import './display/onboarding.css';
import './display/menus.css';
import './display/legendary-card.css';
import './display/ultimate-card.css';
import './display/jump-rope.css';
import './display/sky-gifts.css';
import './display/benny-flight.css';
import {FULLSCREEN_ACTIVITY_EVENT, ISLAND_COVER_EVENT, type IslandCover} from './config/bennyFlightGameArt';
import {DADI_SONG_EVENT, type DadiSongDetail} from './config/dadiStageArt';
import './display/christmas-market.css';
import './display/benny-reveal.css';
import './display/yetiti-reveal.css';
import './display/benny-caress.css';
import './display/update-news.css';
import './display/reception.css';
import './display/loading-screen.css';
import './display/ui-kit.css';
import {bindAppInteractions} from './display/appInteractions';
import {AudioEngine} from './audio/audioEngine';
import {mountSoundSettings, channelSettings} from './ui/soundSettings';
import {MusicPlayer} from './audio/musicPlayer';
import {MusicDirector} from './audio/musicDirector';
import {KITCHEN_TRACKS, MEADOW_TRACKS, RABBIT_THEMES} from './config/music';
import {LoadingTracker, renderLoading, startLoadingMessages} from './display/loadingScreen';
import {slowWhenIdle} from './display/idleFrameRate';

async function boot(): Promise<() => void> {
  document.getElementById('loading-screen')!.dataset.booted = 'true';
  window.dispatchEvent(new Event('prairie-booted'));
  // Loading screen first: the game receives no interaction until « Jouer ».
  const loadingRoot = document.getElementById('loading-screen')!, app = document.getElementById('app')!;
  app.inert = true;
  const loading = new LoadingTracker(), unrender = loading.subscribe(view => renderLoading(loadingRoot, view));
  const stopMessages = startLoadingMessages(loadingRoot);
  const disposeInteractions = bindAppInteractions(document);
  document.getElementById('game-version')!.textContent = `Version : ${RELEASE_LABEL} · build ${BUILD_REVISION.slice(0, 7)}`;
  const base = browserStorage();
  let storage = base, clock = Date.now, preferenceKey = 'prairie-lapins.ui.v1';
  let mountDev: ((controller: GameController) => () => void) | undefined;
  /** Laboratory: after a scenario or a tool replaces the test game, frame the new island. */
  let recenterAfterLab: (() => void) | undefined;
  const testMode = DECORATIONS_PREVIEW_BUILD || LABORATORY_BUILD || (import.meta.env.DEV && new URLSearchParams(location.search).get('dev') === '1');
  const policy = sessionPolicy(testMode);
  const environmentLink = document.getElementById('environment-link') as HTMLAnchorElement;
  environmentLink.href = import.meta.env.BASE_URL + (DECORATIONS_PREVIEW_BUILD ? '../../' : LABORATORY_BUILD ? '../' : import.meta.env.DEV ? (testMode ? '' : '?dev=1') : 'dev/');
  environmentLink.textContent = testMode ? 'Retour au jeu normal' : 'Ouvrir le laboratoire de test';
  if (DECORATIONS_PREVIEW_BUILD || LABORATORY_BUILD || (import.meta.env.DEV && new URLSearchParams(location.search).get('dev') === '1')) {
    const {developmentEnvironment} = await import('./dev/tools');
    const dev = developmentEnvironment(base, {decorationPreview: DECORATIONS_PREVIEW_BUILD}); storage = dev.storage; clock = dev.clock; preferenceKey = dev.preferenceKey; mountDev = controller => dev.mount(controller, fresh => { ui?.onReplacement(fresh); recenterAfterLab?.(); });
  }
  if (policy.kind === 'laboratory') document.title = 'MODE TEST — Prairie de lapins';
  let fresh = false;
  try { fresh = storage.getItem('prairie-lapins.save.v1') === null; } catch { /* Never impose guidance on an unreadable save. */ }
  const preferences = new PreferenceStore(preferenceKey); preferences.initializeGuidance(fresh);
  // Partie: the save is read synchronously by the controller.
  const controller = new GameController(storage, clock);
  // Ask the browser to keep the save (Safari may otherwise clear it after a week without a visit). Not in test builds.
  if (!testMode) void requestPersistentStorage();
  // The published game keeps its pictures with a service worker (plan 5.5, scripts/service-worker.js). Never in the laboratory,
  // the decorations preview or the development server; a build without sw.js (a local preview) simply has none.
  if (!testMode && import.meta.env.PROD && 'serviceWorker' in navigator) {
    const register = () => { navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {}); };
    if (document.readyState === 'complete') register(); else window.addEventListener('load', register, {once: true});
  }
  const status = controller.getSnapshot().status;
  // A game started again because the old save predates the catalogue boundary is a new start: it gets the new-game guidance.
  if (controller.getSnapshot().catalogReset) preferences.initializeGuidance(true);
  if (status === 'saved') loading.done('save');
  else loading.warn('save', status === 'invalid-save' || status === 'read-error' ? 'Sauvegarde illisible : la récupération s’ouvrira après « Jouer ».' : 'Sauvegarde non enregistrée : vérifie l’espace du navigateur après « Jouer ».');
  const fonts = (document as Document & {fonts?: FontFaceSet}).fonts;
  if (fonts) void fonts.ready.then(() => loading.done('fonts'), () => loading.warn('fonts', '')); else loading.done('fonts');
  let ui: GameUI | null = null;
  const artStatus = mountArtStatus(app);
  const scene = new MeadowScene(controller, selection => ui?.select(selection), () =>
    !!document.querySelector('#game-panel.shop-fullscreen:not([hidden])') || !!document.querySelector('dialog[open]:not(#paille-dialogue)') || getComputedStyle(document.getElementById('portrait-notice')!).display !== 'none',
    // Images are done only when the scene is created: Phaser reports 100 % before a late file error.
    {progress: fraction => loading.progress('textures', fraction),
      error: () => loading.fail('textures', 'Une image du jeu n’a pas pu être chargée.'),
      runtime: (status, retry) => artStatus.update(status, retry),
      ready: () => { loading.done('textures'); loading.done('scene'); }});
  recenterAfterLab = () => scene.recenter();
  // The meadow's pictures come as their light WebP twins (src/display/webpTwins.ts).
  installWebpTwins(Phaser.Loader.LoaderPlugin.prototype); installImageTwins(HTMLImageElement.prototype);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', backgroundColor: '#fffdf5', transparent: true,
    scale: {mode: Phaser.Scale.RESIZE, width: '100%', height: '100%'}, scene: [scene],
    render: {antialias: true}, input: {activePointers: 3},
    // A frame limit, so that the loop can draw at 30 images a second while nothing is touched (plan 5.3, `slowWhenIdle`).
    fps: {limit: 60},
  });
  const wakeFrameRate = slowWhenIdle(game.loop as unknown as {_limitRate: number}, window);
  // A full-screen activity (« Le vol de Benny ») hides the island: its loop sleeps meanwhile, so the game keeps the phone's power.
  // The island sleeps while a full-screen activity or an opaque screen (shop, Christmas market, Cuisine) hides it.
  const covers = new Set<string>();
  const coverIsland = (source: string, covered: boolean) => {
    const before = covers.size > 0; if (covered) covers.add(source); else covers.delete(source);
    if (!game.isBooted || before === covers.size > 0) return;
    if (covers.size) game.loop.sleep(); else { game.loop.wake(); wakeFrameRate(); }
  };
  window.addEventListener(FULLSCREEN_ACTIVITY_EVENT, event => coverIsland('activity', !!(event as CustomEvent<boolean>).detail));
  window.addEventListener(ISLAND_COVER_EVENT, event => { const {source, covered} = (event as CustomEvent<IslandCover>).detail; coverIsland(source, covered); });
  const disposeViewport = bindAppViewport(() => {
    // RESIZE reads parentSize, so measure it before refreshing the canvas/bounds.
    if (game.isBooted) { game.scale.getParentBounds(); game.scale.refresh(); }
  });
  const audio = new AudioEngine();
  for (const channel of ['music', 'effects'] as const) audio.configure(channel, channelSettings(preferences, channel));
  // Musique: one of the seven Christmas tracks, drawn at random, is probed now; nothing sounds before « Jouer ». The kitchen has its own.
  const musicBase = import.meta.env.VITE_SHARED_MUSIC_BASE ?? import.meta.env.BASE_URL;
  const musicUrls = (files: readonly string[]) => files.map(file => musicBase + 'assets/audio/music/' + file);
  const themes: Record<string, MusicPlayer> = {};
  const music = new MusicDirector(new MusicPlayer({tracks: musicUrls(MEADOW_TRACKS), engine: audio}),
    new MusicPlayer({tracks: musicUrls(KITCHEN_TRACKS), engine: audio}), themes);
  for (const [species, file] of Object.entries(RABBIT_THEMES)) {
    const theme: MusicPlayer = new MusicPlayer({tracks: musicUrls([file]), engine: audio, once: true, onFinished: () => music.themeFinished(theme)});
    themes[species] = theme;
  }
  // The evolved Dadi sings at his microphone while his song plays (src/display/dadiStageView.ts).
  music.onThemeChange = (name, audible) => window.dispatchEvent(new CustomEvent<DadiSongDetail>(DADI_SONG_EVENT, {detail: {singing: name === 'dadi', audible}}));
  // Dadi welcomed or put in the nest: his music, inside the same gesture.
  const stopThemes = controller.onConfirmedCommand(command => {
    const state = controller.getSnapshot().state, ids = command.type === 'welcome' ? [command.birthId] : command.type === 'breed' ? command.parents : [];
    const species = ids.map(id => state?.rabbits.find(r => r.id === id)?.species).find(s => s && s in RABBIT_THEMES);
    if (species) music.playTheme(species);
  });
  music.setEnabled(channelSettings(preferences, 'music').enabled);
  void music.prepare().then(ok => ok ? loading.done('music') : loading.warn('music', 'Musique indisponible : le jeu reste jouable sans elle.'));
  const lifecycle = bindLifecycle(controller, browserLifecycle()); lifecycle.start();
  const background = () => { if (document.hidden) music.pauseForBackground(); else music.resumeFromBackground(); };
  const hidden = () => music.pauseForBackground(), shown = () => { if (!document.hidden) music.resumeFromBackground(); };
  // iOS may refuse to resume without a new gesture: the next touch retries, never a second track.
  const retryMusic = () => music.retryAfterGesture();
  document.addEventListener('visibilitychange', background); window.addEventListener('pagehide', hidden); window.addEventListener('pageshow', shown);
  document.addEventListener('pointerdown', retryMusic, {capture: true});
  let entered: (() => void) | null = null;
  // « Jouer »: inside the gesture, unlock audio and start music, then reveal and mount the interface.
  const play = () => {
    if (!loading.view().ready || entered) return;
    music.start();
    requestMobileFullscreen();
    loadingRoot.hidden = true; app.inert = false; loading.dispose(); unrender(); stopMessages();
    ui = new GameUI(controller, scene, clock, preferences, audio, {onlineServicesAllowed: policy.onlineServicesAllowed && !LABORATORY_BUILD && !DECORATIONS_PREVIEW_BUILD, accountKnown: () => accountKnown(storage),
      onCuisineActive: active => { music.setPlace(active ? 'kitchen' : 'meadow'); window.dispatchEvent(new CustomEvent<IslandCover>(ISLAND_COVER_EVENT, {detail: {source: 'cuisine', covered: active}})); }, onRabbitSheet: species => music.playTheme(species)});
    ui.welcomeNews();
    const soundSettings = mountSoundSettings(document, preferences, {onChange: (channel, enabled, volume) => {
      audio.configure(channel, {enabled, volume});
      if (channel === 'music') { music.setEnabled(enabled); music.refreshVolume(); }
    }});
    const disposePanel = mountSavePanel(controller, fresh => ui?.onReplacement(fresh), {test: testMode, decorationPreview: DECORATIONS_PREVIEW_BUILD, preferenceKey});
    const disposeDev = mountDev?.(controller);
    let disposeAccount: (() => void) | undefined, accountAlive = true;
    if (!LABORATORY_BUILD && !DECORATIONS_PREVIEW_BUILD && policy.onlineServicesAllowed && controller.storageScope !== 'laboratory' && new URLSearchParams(location.search).get('dev') !== '1') {
      const root = document.getElementById('account-content')!;
      void import('./cloud/config').then(async ({cloudConfig, UNAVAILABLE}) => {
        if (!accountAlive) return;
        const config = cloudConfig();
        if (config) {
          const {mountAccountPanel} = await import('./cloud/accountPanel');
          if (!accountAlive) return;
          const dispose = await mountAccountPanel(root, controller, storage, {config, policy, onReplacement: () => ui?.onReplacement()});
          if (accountAlive) disposeAccount = dispose; else dispose();
        } else {
          root.hidden = false;
          const heading = document.createElement('h3'), message = document.createElement('p');
          heading.textContent = 'Sauvegarde en ligne'; message.textContent = UNAVAILABLE; root.append(heading, message);
        }
      }).catch(() => { if (accountAlive) { root.hidden = false; root.textContent = 'Le service est indisponible. Exporte ta partie pour en garder une copie.'; } });
    }
    entered = () => { accountAlive = false; disposeAccount?.(); ui?.dispose(); soundSettings.dispose(); disposePanel(); disposeDev?.(); };
  };
  // Restart all loaders safely, both after a real error and while a slow request is pending.
  const retry = () => location.reload();
  const playButton = document.getElementById('loading-play')!, retryButton = document.getElementById('loading-retry')!;
  playButton.addEventListener('click', play); retryButton.addEventListener('click', retry);
  const dismissPortrait = () => document.body.classList.add('portrait-dismissed');
  document.getElementById('continue-portrait')!.addEventListener('click', dismissPortrait);
  return () => {
    entered?.(); loading.dispose(); stopThemes(); music.dispose(); audio.dispose(); disposeViewport(); disposeInteractions(); lifecycle.stop(); controller.dispose(); game.destroy(true); artStatus.dispose();
    document.removeEventListener('visibilitychange', background); window.removeEventListener('pagehide', hidden); window.removeEventListener('pageshow', shown);
    document.removeEventListener('pointerdown', retryMusic, {capture: true}); playButton.removeEventListener('click', play); retryButton.removeEventListener('click', retry);
    document.getElementById('continue-portrait')!.removeEventListener('click', dismissPortrait);
  };
}
const ready = boot().catch(() => {
  const root = document.getElementById('loading-screen')!;
  root.hidden = false; root.dataset.state = 'failed';
  document.getElementById('app')!.inert = true;
  document.getElementById('loading-message')!.textContent = 'Le démarrage a échoué. Réessaie ; si le problème persiste, conserve tes données et contacte le propriétaire.';
  const play = document.getElementById('loading-play') as HTMLButtonElement;
  play.disabled = true; play.hidden = true;
  const retry = document.getElementById('loading-retry')!;
  retry.hidden = false; retry.addEventListener('click', () => location.reload(), {once: true});
  return () => {};
});
if (import.meta.hot) import.meta.hot.dispose(() => { void ready.then(dispose => dispose()); });
