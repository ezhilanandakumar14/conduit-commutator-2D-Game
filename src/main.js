window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const game = new Game(canvas);
  // Render initial substation background behind the home screen
  game.render();

  const homeScreen = document.getElementById("home-screen");
  const aboutScreen = document.getElementById("about-screen");
  const settingsScreen = document.getElementById("settings-screen");

  const btnStart = document.getElementById("btn-start");
  const btnAbout = document.getElementById("btn-about");
  const btnSettings = document.getElementById("btn-settings");
  const btnAboutBack = document.getElementById("btn-about-back");
  const btnSettingsBack = document.getElementById("btn-settings-back");
  const toggleSound = document.getElementById("toggle-sound");

  btnStart.addEventListener("click", () => {
    homeScreen.classList.add("hidden");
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

  toggleSound.addEventListener("change", (e) => {
    game.sound.muted = !e.target.checked;
  });
});
