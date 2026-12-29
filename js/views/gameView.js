import { GEOGRAPHICAL_CENTER } from "../config.js";
import { GameConfig } from "../gameConfig.js";
import { Game } from "../game.js";
import { Player } from "../player.js";
import { PlayMap } from "../playMap.js";
import { showModalWindow, hideModalWindow } from "../helpers.js";
import * as model from "../model.js";
import { localization } from "../localization/ua.js";
import { setRandomSeed } from "../rng.js";
import {
  DAILY_SETTINGS,
  dailyKey,
  getDailyAttempt,
} from "../dailyChallenge.js";
import { timeUntilDayReset } from "../leaderboard.js";
class gameView {
  _parentElement = document.querySelector("#countriesBattleGamePlay");
  _gameMessageField = document.querySelector(".countries-battle-game-message");
  _gameModalCountriesSelectionHeader = document.getElementById(
    "gameCountryAllianceInitialSelectionLabel",
  );
  _gameModalCountriesSelectionContent = document.getElementById(
    "gameCountryAllianceInitialSelectionCountries",
  );
  _gameModalCountriesSelectionContentTips = document.getElementById(
    "gameCountryAllianceInitialSelectionTips",
  );
  _gameModalCountriesSelectionRandomButton = document.getElementById(
    "gameCountryAllianceInitialSelectionRandomButton",
  );
  _gameModalCountriesSelectionRandomButtonText = document.getElementById(
    "gameCountryAllianceInitialSelectionRandomButtonText",
  );
  _gameModalCountriesSelectionUserButton = document.getElementById(
    "gameCountryAllianceInitialSelectionUserButton",
  );
  _gameCountryAllianceInitialSelectionTutorialButton = document.getElementById(
    "gameCountryAllianceInitialSelectionTutorialButton",
  );
  _gameCountryAllianceInitialSelectionRulesButton = document.getElementById(
    "gameCountryAllianceInitialSelectionRulesButton",
  );
  _gameCountryAllianceInitialSelectionBackButton = document.getElementById(
    "gameCountryAllianceInitialSelectionBack",
  );
  _gameCountryAllianceInitialSelectionLeaderboardButton =
    document.getElementById("gameCountryAllianceInitialSelectionLeaderboard");
  _gameCountryAllianceInitialSelectionLeaderboardHint = document.getElementById(
    "gameCountryAllianceInitialSelectionLeaderboardHint",
  );
  _videoTutorialButtonListenerAdded = false;
  _gameRulesListenerAdded = false;
  _backButtonListenerAdded = false;
  _randomButtonListenerAdded = false;
  _dailyButtonListenerAdded = false;
  _gameConfiguration;
  _playMap;
  _playerOne;
  _playerTwo;
  _game;
  _firebase;

  initGameView(firebase) {
    setRandomSeed(null);
    this._gameConfiguration = new GameConfig("default");
    this._playMap = new PlayMap(
      "playMap",
      this._gameConfiguration,
      "player-one-selected-countries-container",
      "player-one-countries-number",
      "player-two-selected-countries-container",
      "player-two-countries-number",
      "Your Map",
      GEOGRAPHICAL_CENTER,
    );
    this._playerOne = new Player(
      this._playMap,
      "player-one-selected-countries-container",
      "player-one-countries-number",
      this._gameConfiguration,
      "userPlayer",
    );
    this._playerTwo = new Player(
      this._playMap,
      "player-two-selected-countries-container",
      "player-two-countries-number",
      this._gameConfiguration,
      this._gameConfiguration.gameMode === "computer"
        ? "computerPlayer"
        : "friendPlayer",
    );
    this._playerOne.setOpponentPlayer(this._playerTwo);
    this._playerTwo.setOpponentPlayer(this._playerOne);
    this._game = new Game(
      this._playerOne,
      this._playerTwo,
      this._playMap,
      this._gameConfiguration.gameMode === "computer" ? undefined : firebase,
      this._gameConfiguration,
    );
    this._firebase = firebase;
    firebase.setGame(this._game);
    this._playMap.setGame(this._game);
    this._playMap.setPlayerOne(this._playerOne);
    this._playMap.setPlayerTwo(this._playerTwo);
    this._playerOne.setGame(this._game);
    this._playerTwo.setGame(this._game);
    this._playerOne.initData();
    this._playerTwo.initData();
    this._playerOne.requestSelectedCountriesFromOpponent();
  }

  showGame() {
    this._parentElement.classList.remove("not-displayed");
    this.showInitialCountriesSelectionWindow();
    this._playMap.map.invalidateSize();
  }

  showInitialCountriesSelectionWindow() {
    this._gameModalCountriesSelectionHeader.textContent =
      localization[model.worldCountries.language]["Countries Selection"];
    this._gameModalCountriesSelectionContent.textContent =
      localization[model.worldCountries.language][
        "To play the game, choose eight different alliances of countries on the map and four trap-countries for your opponent. Follow the instructions at the top of the screen. To read the rules of the game, click the Rules button. We wish you a great game and a victory!"
      ] + " 🏆";
    this._gameModalCountriesSelectionContentTips.textContent =
      localization[model.worldCountries.language][
        "Tips: after guessing your opponent's country, continue guessing neighboring countries until you guess the entire alliance of countries."
      ];
    this._gameModalCountriesSelectionUserButton.textContent =
      "🗺️ " +
      localization[model.worldCountries.language]["Choose Countries On Map"];
    this._gameModalCountriesSelectionRandomButtonText.textContent =
      localization[model.worldCountries.language]["Random Countries Selection"];
    this._gameCountryAllianceInitialSelectionTutorialButton.textContent =
      "🎓 " +
      localization[model.worldCountries.language][
        "Country Alliances Selection — Video Tutorial"
      ];
    this._gameCountryAllianceInitialSelectionBackButton.title =
      localization[model.worldCountries.language]["BACK TO MAIN PAGE"];
    this._gameCountryAllianceInitialSelectionLeaderboardButton.title =
      localization[model.worldCountries.language]["Leaderboard"];
    this._gameCountryAllianceInitialSelectionLeaderboardHint.textContent =
      localization[model.worldCountries.language][
        "Post your game results to the leaderboard and become the Countries Guesser leader!"
      ];
    this._gameCountryAllianceInitialSelectionRulesButton.textContent =
      "📝 " + localization[model.worldCountries.language]["Rules"];
    const videoTutorial = document.getElementById(
      "countryAllianceSelectionVideoTutorial",
    );
    videoTutorial.classList.add("not-displayed");
    const modal = document.getElementById(
      "gameCountryAllianceInitialSelectionModal",
    );
    modal.addEventListener(
      "hidden.bs.modal",
      () => {
        const video = document.getElementById("countryAllianceSelectionVideo");
        video.pause();
        video.currentTime = 0;
      },
      { once: true },
    );
    const difficultyContainer = document.getElementById(
      "gameCountryAllianceInitialSelectionDifficultyContainer",
    );
    const difficultySelect = document.getElementById(
      "gameCountryAllianceInitialSelectionDifficulty",
    );
    difficultyContainer.classList.toggle(
      "not-displayed",
      this._gameConfiguration.gameMode !== "computer",
    );
    const dictionary = localization[model.worldCountries.language];
    difficultySelect.title = dictionary["Difficulty"];
    difficultySelect.setAttribute("aria-label", dictionary["Difficulty"]);
    for (const option of difficultySelect.options) {
      let emoji = "";
      switch (option.dataset.label) {
        case "Easy":
          emoji = "🟢";
          break;
        case "Normal":
          emoji = "🟡";
          break;
        case "Hard":
          emoji = "🔴";
          break;
      }
      option.textContent = `${emoji} ${dictionary["Difficulty"]}: ${dictionary[option.dataset.label]}`;
    }
    const savedDifficulty = localStorage.getItem("difficulty");
    if (["easy", "normal", "hard"].includes(savedDifficulty))
      this._gameConfiguration.difficulty = savedDifficulty;
    difficultySelect.value = this._gameConfiguration.difficulty ?? "normal";
    difficultySelect.onchange = () => {
      this._gameConfiguration.difficulty = difficultySelect.value;
      localStorage.setItem("difficulty", difficultySelect.value);
    };
    if (!this._backButtonListenerAdded) {
      this._gameCountryAllianceInitialSelectionBackButton.addEventListener(
        "click",
        function () {
          this._game.finishGame(false);
        }.bind(this),
      );
      this._backButtonListenerAdded = true;
    }
    if (!this._gameRulesListenerAdded) {
      this._gameCountryAllianceInitialSelectionRulesButton.addEventListener(
        "click",
        function () {
          const video = document.getElementById(
            "countryAllianceSelectionVideo",
          );
          video.pause();
          video.currentTime = 0;
          videoTutorial.classList.add("not-displayed");
          this._game.showGameRules();
          if (window.gtag) gtag("event", "game_rules_view");
        }.bind(this),
      );
      this._gameRulesListenerAdded = true;
    }
    if (!this._videoTutorialButtonListenerAdded) {
      this._gameCountryAllianceInitialSelectionTutorialButton.addEventListener(
        "click",
        function () {
          videoTutorial.classList.toggle("not-displayed");
          if (window.gtag)
            gtag("event", "game_countries_selection_video_tutorial");
        }.bind(this),
      );
      this._videoTutorialButtonListenerAdded = true;
    }

    if (!this._randomButtonListenerAdded) {
      this._gameModalCountriesSelectionRandomButton.addEventListener(
        "click",
        async function () {
          const spinner = document.getElementById(
            "randomCountrySelectionLoaderSpinner",
          );
          document
            .getElementById("gameCountryAllianceInitialSelectionRandomEmoji")
            .classList.add("not-displayed");
          spinner.style.display = "inline-block";
          this._playMap.reandomCountriesSelection();
          await new Promise((resolve) => setTimeout(resolve, 300));
          spinner.style.display = "none";
          hideModalWindow("gameCountryAllianceInitialSelectionModal");
          document
            .getElementById("gameCountryAllianceInitialSelectionRandomEmoji")
            .classList.remove("not-displayed");
        }.bind(this),
      );
      this._randomButtonListenerAdded = true;
    }
    this.renderDailyChallenge();
    if (!this._dailyButtonListenerAdded) {
      document
        .getElementById("gameCountryAllianceInitialSelectionDailyButton")
        .addEventListener(
          "click",
          async function () {
            if (getDailyAttempt()) {
              this.renderDailyChallenge();
              return;
            }
            this.startDailyChallenge();
            await new Promise((resolve) => setTimeout(resolve, 300));
            hideModalWindow("gameCountryAllianceInitialSelectionModal");
          }.bind(this),
        );
      this._dailyButtonListenerAdded = true;
    }
    showModalWindow("gameCountryAllianceInitialSelectionModal");
  }

  renderDailyChallenge() {
    const dictionary = localization[model.worldCountries.language];
    const container = document.getElementById(
      "gameCountryAllianceInitialSelectionDailyContainer",
    );
    const hint = document.getElementById(
      "gameCountryAllianceInitialSelectionDailyHint",
    );
    const button = document.getElementById(
      "gameCountryAllianceInitialSelectionDailyButton",
    );
    const available = this._gameConfiguration.gameMode === "computer";
    container.classList.toggle("not-displayed", !available);
    button.classList.toggle("not-displayed", !available);
    if (!available) return;
    const attempt = getDailyAttempt();
    button.disabled = !!attempt;
    button.textContent = "📅 " + dictionary["Daily challenge"];
    if (!attempt) {
      hint.textContent =
        dictionary[
          "Daily challenge: the same countries for every player, standard settings, one attempt per day and a separate leaderboard."
        ];
      return;
    }
    const result = attempt.finished
      ? ` ${dictionary["Score"]}: ${attempt.score}.`
      : "";
    hint.textContent = `${dictionary["You have already played today's Daily challenge."]}${result} ${dictionary["Next challenge in"]} ${timeUntilDayReset()}.`;
  }

  startDailyChallenge() {
    const day = dailyKey();
    Object.assign(this._gameConfiguration, DAILY_SETTINGS, { daily: day });
    this._playMap.countriesNumber = model.worldCountries.countries.filter(
      (country) => country.independent,
    ).length;
    setRandomSeed(day);
    this._playerTwo.initData();
    this._playMap.reandomCountriesSelection();
    document.getElementById("clean-user-countries-selection").style.display =
      "none";
    document.getElementById("undo-user-countries-selection").style.display =
      "none";
    this._playerOne.gameMessageField.textContent = `📅 ${
      localization[model.worldCountries.language]["Daily challenge"]
    }. ${
      localization[model.worldCountries.language]["Press 'Play' to start game!"]
    }`;
  }

  hideGame() {
    this._parentElement.classList.add("not-displayed");
  }

  disposeGame() {
    this._firebase.cleanGame();
    this._firebase = null;
    this._gameConfiguration = null;
    this._game = null;
    this._playMap = null;
    this._playerOne = null;
    this._playerTwo = null;
  }
}

export default new gameView();
