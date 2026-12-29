window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const game = new Game(canvas);
  game.render();

  const homeScreen = document.getElementById("home-screen");
  const aboutScreen = document.getElementById("about-screen");
  const settingsScreen = document.getElementById("settings-screen");
  const ingameControls = document.getElementById("ingame-controls");

  const btnStart = document.getElementById("btn-start");
  const btnAbout = document.getElementById("btn-about");
  const btnSettings = document.getElementById("btn-settings");
  const btnAboutBack = document.getElementById("btn-about-back");
  const btnSettingsBack = document.getElementById("btn-settings-back");
  const btnSoundToggle = document.getElementById("btn-sound-toggle");
  const btnPause = document.getElementById("btn-pause");
  const btnRestart = document.getElementById("btn-restart");

  btnStart.addEventListener("click", () => {
    homeScreen.classList.add("hidden");
    ingameControls.classList.remove("hidden");
    game.sound.unlock();
    game.start();
  });

  btnAbout.addEventListener("click", () => {
    homeScreen.classList.add("hidden");
    aboutScreen.classList.remove("hidden");
  });

  btnAboutBack.addEventListener("click", () => {
    aboutScreen.classList.add("hidden");
    homeScreen.classList.remove("hidden");
  });

  btnSettings.addEventListener("click", () => {
    homeScreen.classList.add("hidden");
    settingsScreen.classList.remove("hidden");
  });

  btnSettingsBack.addEventListener("click", () => {
    settingsScreen.classList.add("hidden");
    homeScreen.classList.remove("hidden");
  });

  btnSoundToggle.addEventListener("click", () => {
    game.sound.muted = !game.sound.muted;
    const isOn = !game.sound.muted;
    btnSoundToggle.textContent = isOn ? "ON" : "OFF";
    btnSoundToggle.classList.toggle("on", isOn);
    btnSoundToggle.classList.toggle("off", !isOn);
  });

  btnPause.addEventListener("click", () => {
    if (game.state === GAME_STATES.PLAYING) {
      game.state = GAME_STATES.PAUSED;
      btnPause.textContent = "RESUME";
    } else if (game.state === GAME_STATES.PAUSED) {
      game.state = GAME_STATES.PLAYING;
      btnPause.textContent = "PAUSE";
    }
  });

  btnRestart.addEventListener("click", () => {
    game.sound.unlock();
    game.loadLevel(game.level);
    btnPause.textContent = "PAUSE";
  });
});
