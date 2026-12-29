import { localization } from "./localization/ua.js";
import { playSfx } from "./sfx.js";
import { loadMain, resetFinishedGame } from "./controller.js";
import {
  showGameResultWindow,
  showGameRulesWindow,
  hideModalWindow,
  getRandomInt,
} from "./helpers.js";
import * as model from "./model.js";
import { setPendingResult } from "./leaderboard.js";
import { getAchievementProgress, recordGame } from "./stats.js";
import { pickFact } from "./funFacts.js";
import { playResultEffect } from "./resultEffects.js";
import { setResultCardData } from "./resultCard.js";
import { achievementName, showAchievementToasts } from "./achievements.js";
import { setRandomSeed, shuffle } from "./rng.js";
import { markDailyFinished, markDailyStarted } from "./dailyChallenge.js";
export class Game {
  finished = false;
  started = false;
  isOpponentPlayerReady = true;
  isPlayerReady = true;
  bonusCountries;
  superBonusCountry;
  secondSuperBonusCountry;
  thirdSuperBonusCountry;
  fourthSuperBonusCountry;
  fifthSuperBonusCountry;
  gameModalResultLabel = document.getElementById("gameModalResultLabel");
  gameModalRulesLabel = document.getElementById("gameModalRulesLabel");
  gameModalRulesContent = document.getElementById("gameRulesContent");
  gameModalRulesCloseButton = document.getElementById("gameRulesCloseButton");
  gameModalPlayAgainButton = document.getElementById("gameResultPlayButton");
  guessCountriesMessageField;
  gameModalHeading = document.getElementById("gameResultHeading");
  gameResultScore = document.getElementById("gameResultScore");
  gameModalHeadingGuessed = document.getElementById(
    "gameResultHeadingGuesedCountries",
  );
  gameModalResultGuessedCountries =
    document.getElementById("gameResultGuessing");
  gameModalResultCloseButton = document.getElementById("gameResultCloseButton");
  gameModalResultShareButton = document.getElementById("shareGameResults");
  gameModalResultLeaderboardHint = document.getElementById(
    "gameResultLeaderboardHint",
  );
  gameModalResultLeaderboardLink = document.getElementById(
    "gameResultLeaderboardLink",
  );
  gameModalResultFunFact = document.getElementById("gameResultFunFact");
  gameModalResultStatsLink = document.getElementById("gameResultStatsLink");
  resultRecorded = false;
  unlockedAchievements = [];
  constructor(playerOne, playerTwo, playMap, firebase, gameConfiguration) {
    this.guessCountriesMessageField = document.querySelector(
      "#countries-battle-game-message",
    );
    this.bonusCountries = [];
    this.superBonusCountry = null;
    this.secondSuperBonusCountry = null;
    this.thirdSuperBonusCountry = null;
    this.fourthSuperBonusCountry = null;
    this.fifthSuperBonusCountry = null;
    this.playerOne = playerOne;
    this.playerTwo = playerTwo;
    this.playMap = playMap;
    this.firebase = firebase;
    this.gameConfiguration = gameConfiguration;
  }

  getRandomBonusCountries(
    allCountries,
    excludedSet,
    count = this.gameConfiguration.bonusCountries,
  ) {
    if (count === 0) return [];
    const bonusCountries = [];
    for (const code of allCountries) {
      if (!excludedSet.has(code) && code !== "RU") {
        bonusCountries.push(code);
      }
    }
    bonusCountries.sort();
    shuffle(bonusCountries, "setup");
    this.bonusCountries = bonusCountries.slice(0, count);
    this.superBonusCountry = this.bonusCountries[0];
    this.secondSuperBonusCountry = this.bonusCountries[1];
    this.thirdSuperBonusCountry = this.bonusCountries[2];
    if (count > 5 && !this.gameConfiguration.onlyIndependentCountries)
      this.fourthSuperBonusCountry = this.bonusCountries[3];
    if (count > 10 && !this.gameConfiguration.onlyIndependentCountries)
      this.fifthSuperBonusCountry = this.bonusCountries[4];
  }

  showGameRules() {
    this.gameModalRulesLabel.textContent =
      localization[model.worldCountries.language]["Game Rules"];
    this.gameModalRulesCloseButton.textContent =
      localization[model.worldCountries.language]["Close"];
    document.getElementById("gameRulesLeaderboard").title =
      localization[model.worldCountries.language]["Leaderboard"];
    document.getElementById("gameRulesStats").title =
      localization[model.worldCountries.language]["Stats"];
    this.gameModalRulesContent.innerHTML = document.getElementById(
      "game-rules-project-container",
    ).innerHTML;
    const rawParams = window.location.search;
    const cleanedParams = rawParams.replace(/[\u200B-\u200D\uFEFF]/g, "");
    const urlParams = new URLSearchParams(cleanedParams);
    const gameRoomId = urlParams.get("gameRoom");
    if (this.gameConfiguration.gameMode === "user" && !gameRoomId) {
      document.getElementById("game-rules-friend-link-label").textContent =
        localization[model.worldCountries.language]["Game Link For Friend"] +
        ":";
      document.getElementById("game-rules-friend-link-input").value =
        document.getElementById("roomIdInput").value;
      document
        .getElementById("game-rules-friend-link")
        .classList.remove("not-displayed");
    } else {
      document
        .getElementById("game-rules-friend-link")
        .classList.add("not-displayed");
    }
    showGameRulesWindow();
  }

  recordResult(playerOneWon) {
    const opponentCodes = Array.from(this.playerTwo.selectedCountryCodes);
    const missedCodes = playerOneWon
      ? []
      : opponentCodes.filter(
          (code) => !this.playerTwo.alreadyGuessedCountryCodes.includes(code),
        );
    if (!this.resultRecorded) {
      this.resultRecorded = true;
      const unlocked = recordGame({
        score: this.playerOne.score,
        mode:
          this.gameConfiguration.gameMode === "user" ? "friend" : "computer",
        won: playerOneWon,
        missedCodes,
        trapsHit: this.playerTwo.trapCountryHitted,
        hintsUsed: this.playerOne.usedHintsCount,
      });
      this.unlockedAchievements = unlocked;
      if (this.gameConfiguration.daily)
        markDailyFinished(
          this.gameConfiguration.daily,
          this.playerOne.score,
          playerOneWon,
        );
      showAchievementToasts(unlocked);
    }
    const guessedCodes = opponentCodes.filter(
      (code) => !missedCodes.includes(code),
    );
    setResultCardData({
      won: playerOneWon,
      score: this.playerOne.score,
      mode: this.gameConfiguration.gameMode === "user" ? "friend" : "computer",
      guessed: guessedCodes.length,
      total: opponentCodes.length,
      daily: this.gameConfiguration.daily,
      trapsHit: this.playerTwo.trapCountryHitted || 0,
      hintsUsed: this.playerOne.usedHintsCount || 0,
      flagUrls: guessedCodes
        .map((code) => this.playerTwo.countries[code]?.countryFlag)
        .filter(Boolean),
      newAchievements: this.unlockedAchievements.map((achievement) => ({
        icon: achievement.icon,
        name: achievementName(achievement),
      })),
      achievements: getAchievementProgress(),
    });
    document.getElementById("gameResultShareCardButton").textContent =
      "📤 " + localization[model.worldCountries.language]["Share"];
    this.gameModalResultFunFact.replaceChildren(
      pickFact(missedCodes.length ? missedCodes : opponentCodes),
    );
  }

  showGameResult(playerOneWon, deleteGameRoom = false) {
    setPendingResult({
      score: this.playerOne.score,
      mode: this.gameConfiguration.gameMode === "user" ? "friend" : "computer",
      challengeDay: this.gameConfiguration.daily,
    });
    this.recordResult(playerOneWon);
    playSfx(playerOneWon ? "win" : "lose", 0.4);
    this.playerOne.hideHotColdHint();
    this.gameModalResultGuessedCountries.innerHTML = "";
    this.playerOne.enableMapInteraction();
    this.gameModalResultLabel.textContent =
      "📝 " + localization[model.worldCountries.language]["Game Result"];
    this.gameModalResultCloseButton.textContent =
      localization[model.worldCountries.language]["Close"];
    this.gameModalPlayAgainButton.textContent =
      localization[model.worldCountries.language]["Play Again"];
    const postResultLabel =
      localization[model.worldCountries.language]["Post Results"];
    this.gameModalResultShareButton.textContent = "🏆 " + postResultLabel;
    this.gameModalResultLeaderboardHint.textContent =
      "🥇 " +
      localization[model.worldCountries.language][
        "To post your game results to the leaderboard, click {button}."
      ].replace("{button}", postResultLabel);
    this.gameModalResultLeaderboardLink.textContent =
      "🏆 " + localization[model.worldCountries.language]["View leaderboard"];
    this.gameModalResultStatsLink.textContent =
      "📊 " + localization[model.worldCountries.language]["Stats"];
    if (playerOneWon) {
      this.guessCountriesMessageField.textContent =
        "👏 " +
        localization[model.worldCountries.language][
          "Congratulations! You won the game!"
        ];
      this.gameResultScore.textContent =
        "🏅 " +
        localization[model.worldCountries.language]["Score"] +
        ": " +
        this.playerOne.score +
        " " +
        localization[model.worldCountries.language]["Points"];
      this.gameModalHeading.textContent =
        "👏 " +
        localization[model.worldCountries.language][
          "Congratulations! You won the game!"
        ];
      this.gameResultScore.style.color = "#10b981";
      this.gameModalHeading.style.color = "#10b981";
      this.gameModalHeadingGuessed.textContent =
        localization[model.worldCountries.language][
          "You guessed all the opponent's countries:"
        ];
      const index =
        Math.floor(this.playerTwo.selectedCountryCodes.size / 2) +
        (this.playerTwo.selectedCountryCodes.size % 2);
      let countryIndex = 0;
      const userCountriesContainer = document.createElement("table");
      userCountriesContainer.style.border = "none";
      userCountriesContainer.style.tableLayout = "fixed";
      userCountriesContainer.style.width = "100%";
      const selectedCountryCodesArray = Array.from(
        this.playerTwo.selectedCountryCodes,
      );
      for (let i = 0; i < index; i++) {
        const countriesTemplate =
          this.playerTwo.selectedCountryCodes.size !== countryIndex + 1
            ? `<tr style="display: table-row;"><td style="border:none; display:table-cell;"><div style="display:flex;"><img src="${
                this.playerTwo.countries[
                  selectedCountryCodesArray[countryIndex]
                ].countryFlag
              }" alt="${
                localization[model.worldCountries.language]["countries"][
                  this.playerTwo.countries[
                    selectedCountryCodesArray[countryIndex]
                  ].countryName
                ]
              }" title="${
                localization[model.worldCountries.language]["countries"][
                  this.playerTwo.countries[
                    selectedCountryCodesArray[countryIndex]
                  ].countryName
                ]
              }" style="height:15px; width:20px; border-radius:2px; box-shadow: 0 1px 1px #00000080,
                              inset 0 1px 1px #0000001f; vertical-align:baseline;"/>
                              ${
                                this.playerTwo.countries[
                                  selectedCountryCodesArray[countryIndex]
                                ].countryCoatOfArms
                                  ? `<img src="${
                                      this.playerTwo.countries[
                                        selectedCountryCodesArray[countryIndex]
                                      ].countryCoatOfArms
                                    }" style="margin-left: 5px; width:15px; height:15px; vertical-align: baseline;">`
                                  : `<span style="vertical-align: text-bottom;">🛡️</span>`
                              }
                              </div></td> <td style="border:none;display:table-cell;"><span style="margin-right: 10px; vertical-align: sub;">${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerTwo.countries[
                                    selectedCountryCodesArray[countryIndex]
                                  ].countryName
                                ]
                              }</span></td><td style="border:none;display:table-cell;"><div style="display:flex;"><img src="${
                                this.playerTwo.countries[
                                  selectedCountryCodesArray[countryIndex + 1]
                                ].countryFlag
                              }" alt="${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerTwo.countries[
                                    selectedCountryCodesArray[countryIndex + 1]
                                  ].countryName
                                ]
                              }" title="${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerTwo.countries[
                                    selectedCountryCodesArray[countryIndex + 1]
                                  ].countryName
                                ]
                              }" style="height:15px; width:20px; border-radius:2px; box-shadow: 0 1px 1px #00000080,
                              inset 0 1px 1px #0000001f; vertical-align:baseline;"/>
                               ${
                                 this.playerTwo.countries[
                                   selectedCountryCodesArray[countryIndex + 1]
                                 ].countryCoatOfArms
                                   ? `<img src="${
                                       this.playerTwo.countries[
                                         selectedCountryCodesArray[
                                           countryIndex + 1
                                         ]
                                       ].countryCoatOfArms
                                     }" style="margin-left: 5px; width:15px; height:15px; vertical-align: baseline;">`
                                   : `<span style="vertical-align: text-bottom;">🛡️</span>`
                               }
                              </div></td> <td style="border:none;display:table-cell;"><span style="vertical-align: sub;">${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerTwo.countries[
                                    selectedCountryCodesArray[countryIndex + 1]
                                  ].countryName
                                ]
                              }</span></td></tr>`
            : `<tr style="display: table-row;"><td style="border:none;display:table-cell;"><div style="display:flex;"><img src="${
                this.playerTwo.countries[
                  selectedCountryCodesArray[countryIndex]
                ].countryFlag
              }" alt="${
                localization[model.worldCountries.language]["countries"][
                  this.playerTwo.countries[
                    selectedCountryCodesArray[countryIndex]
                  ].countryName
                ]
              }" title="${
                localization[model.worldCountries.language]["countries"][
                  this.playerTwo.countries[
                    selectedCountryCodesArray[countryIndex]
                  ].countryName
                ]
              }" style="height:15px; width:20px; border-radius:2px; box-shadow: 0 1px 1px #00000080,
                              inset 0 1px 1px #0000001f; vertical-align:baseline;"/>
                               ${
                                 this.playerTwo.countries[
                                   selectedCountryCodesArray[countryIndex]
                                 ].countryCoatOfArms
                                   ? `<img src="${
                                       this.playerTwo.countries[
                                         selectedCountryCodesArray[countryIndex]
                                       ].countryCoatOfArms
                                     }" style="margin-left: 5px; width:15px; height:15px; vertical-align: baseline;">`
                                   : `<span style="vertical-align: text-bottom;">🛡️</span>`
                               }
                              </div></td><td style="border:none;display:table-cell;"> <span style="vertical-align: sub;">${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerTwo.countries[
                                    selectedCountryCodesArray[countryIndex]
                                  ].countryName
                                ]
                              }</span></td></tr>`;
        userCountriesContainer.insertAdjacentHTML(
          "beforeend",
          countriesTemplate,
        );
        countryIndex = countryIndex + 2;
      }
      this.gameModalResultGuessedCountries.appendChild(userCountriesContainer);
    } else {
      this.guessCountriesMessageField.textContent =
        "💔 " +
        localization[model.worldCountries.language][
          "Sorry, You lost the game..."
        ];
      this.gameResultScore.textContent =
        "🏅 " +
        localization[model.worldCountries.language]["Score"] +
        ": " +
        this.playerOne.score +
        " " +
        localization[model.worldCountries.language]["Points"];
      if (this.playerOne.score < 0) {
        this.gameResultScore.style.color = "red";
      } else {
        this.gameResultScore.style.color = "#10b981";
      }
      this.gameModalHeading.textContent =
        "💔 " +
        localization[model.worldCountries.language][
          "Sorry, You lost the game..."
        ];
      this.gameModalHeading.style.color = "red";
      if (this.playerTwo.playerType === "friendPlayer") {
        this.gameModalHeadingGuessed.textContent =
          localization[model.worldCountries.language][
            "Opponent guessed all your countries:"
          ];
      } else {
        this.gameModalHeadingGuessed.textContent =
          localization[model.worldCountries.language][
            "Computer guessed all your countries:"
          ];
      }
      const index =
        Math.floor(this.playerOne.selectedCountryCodes.size / 2) +
        (this.playerOne.selectedCountryCodes.size % 2);
      let countryIndex = 0;
      const userCountriesContainer = document.createElement("table");
      userCountriesContainer.style.border = "none";
      const selectedCountryCodesArray = Array.from(
        this.playerOne.selectedCountryCodes,
      );
      for (let i = 0; i < index; i++) {
        const countriesTemplate =
          this.playerOne.selectedCountryCodes.size !== countryIndex + 1
            ? `<tr style="display: table-row;"><td style="border:none;display:table-cell;"><div style="display:flex;"><img src="${
                this.playerOne.countries[
                  selectedCountryCodesArray[countryIndex]
                ].countryFlag
              }" alt="${
                localization[model.worldCountries.language]["countries"][
                  this.playerOne.countries[
                    selectedCountryCodesArray[countryIndex]
                  ].countryName
                ]
              }" title="${
                localization[model.worldCountries.language]["countries"][
                  this.playerOne.countries[
                    selectedCountryCodesArray[countryIndex]
                  ].countryName
                ]
              }" style="height:15px; width:20px; border-radius:2px; box-shadow: 0 1px 1px #00000080,
                              inset 0 1px 1px #0000001f; vertical-align:baseline;"/> 
                               ${
                                 this.playerOne.countries[
                                   selectedCountryCodesArray[countryIndex]
                                 ].countryCoatOfArms
                                   ? `<img src="${
                                       this.playerOne.countries[
                                         selectedCountryCodesArray[countryIndex]
                                       ].countryCoatOfArms
                                     }" style="margin-left: 5px; width:15px; height:15px; vertical-align: baseline;">`
                                   : `<span style="vertical-align: text-bottom;">🛡️</span>`
                               }
                              </div></td><td style="border:none;display:table-cell;"><span style="margin-right: 10px; vertical-align: sub;">${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerOne.countries[
                                    selectedCountryCodesArray[countryIndex]
                                  ].countryName
                                ]
                              }</span></td><td style="border:none;display:table-cell;"><div style="display:flex;"><img src="${
                                this.playerOne.countries[
                                  selectedCountryCodesArray[countryIndex + 1]
                                ].countryFlag
                              }" alt="${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerOne.countries[
                                    selectedCountryCodesArray[countryIndex + 1]
                                  ].countryName
                                ]
                              }" title="${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerOne.countries[
                                    selectedCountryCodesArray[countryIndex + 1]
                                  ].countryName
                                ]
                              }" style="height:15px; width:20px; border-radius:2px; box-shadow: 0 1px 1px #00000080,
                              inset 0 1px 1px #0000001f; vertical-align:baseline;"/>
                               ${
                                 this.playerOne.countries[
                                   selectedCountryCodesArray[countryIndex + 1]
                                 ].countryCoatOfArms
                                   ? `<img src="${
                                       this.playerOne.countries[
                                         selectedCountryCodesArray[
                                           countryIndex + 1
                                         ]
                                       ].countryCoatOfArms
                                     }" style="margin-left: 5px; width:15px; height:15px; vertical-align: baseline;">`
                                   : `<span style="vertical-align: text-bottom;">🛡️</span>`
                               }
                              </div></td> <td style="border:none;display:table-cell;"><span style="vertical-align: sub;">${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerOne.countries[
                                    selectedCountryCodesArray[countryIndex + 1]
                                  ].countryName
                                ]
                              }</span></td></tr>`
            : `<tr style="display: table-row;"><td style="border:none;display:table-cell;"><div style="display:flex;"><img src="${
                this.playerOne.countries[
                  selectedCountryCodesArray[countryIndex]
                ].countryFlag
              }" alt="${
                localization[model.worldCountries.language]["countries"][
                  this.playerOne.countries[
                    selectedCountryCodesArray[countryIndex]
                  ].countryName
                ]
              }" title="${
                localization[model.worldCountries.language]["countries"][
                  this.playerOne.countries[
                    selectedCountryCodesArray[countryIndex]
                  ].countryName
                ]
              }" style="height:15px; width:20px; border-radius:2px; box-shadow: 0 1px 1px #00000080,
                              inset 0 1px 1px #0000001f; vertical-align:baseline;"/>
                               ${
                                 this.playerOne.countries[
                                   selectedCountryCodesArray[countryIndex]
                                 ].countryCoatOfArms
                                   ? `<img src="${
                                       this.playerOne.countries[
                                         selectedCountryCodesArray[countryIndex]
                                       ].countryCoatOfArms
                                     }" style="margin-left: 5px; width:15px; height:15px; vertical-align: baseline;">`
                                   : `<span style="vertical-align: text-bottom;">🛡️</span>`
                               }
                              </div></td> <td style="border:none;display:table-cell;"> <span style="vertical-align: sub;">${
                                localization[model.worldCountries.language][
                                  "countries"
                                ][
                                  this.playerOne.countries[
                                    selectedCountryCodesArray[countryIndex]
                                  ].countryName
                                ]
                              }</span></td></tr>`;
        userCountriesContainer.insertAdjacentHTML(
          "beforeend",
          countriesTemplate,
        );
        countryIndex = countryIndex + 2;
      }
      this.gameModalResultGuessedCountries.appendChild(userCountriesContainer);
    }
    this.playMap.exitFullScreen();
    showGameResultWindow();
    playResultEffect(playerOneWon);
    this.playMap.finishGameHandler(false, deleteGameRoom);
  }

  finishGame(deleteGameRoom) {
    if (this.playMap) this.playMap.exitFullScreen();
    hideModalWindow("flagModal");
    hideModalWindow("coatOfArmsModal");
    hideModalWindow("countryOutlineModal");
    hideModalWindow("countryPhotoModal");
    if (this.gameConfiguration.gameMode === "user" && this.finished) {
      this.playerOne.sendFinishGameToOpponent();
      if (window.gtag) gtag("event", "game_friend_end");
    } else if (this.gameConfiguration.gameMode === "user" && !this.finished) {
      this.playerOne.sendFinishGameToOpponent();
    } else if (
      this.gameConfiguration.gameMode === "computer" &&
      this.finished
    ) {
      if (window.gtag) gtag("event", "game_computer_end");
    }
    this.playerOne.cleanPlayerResources(deleteGameRoom);
    this.playerTwo.cleanPlayerResources(deleteGameRoom);
    if (this.playMap) this.playMap.destroyMap();
    setRandomSeed(null);
    this.playerOne = null;
    this.playerTwo = null;
    this.playMap = null;
    this.finished = true;
    this.started = false;
    this.firebase = null;
    this.gameConfiguration = null;
    this.bonusCountries = null;
    this.superBonusCountry = null;
    this.secondSuperBonusCountry = null;
    this.thirdSuperBonusCountry = null;
    this.fourthSuperBonusCountry = null;
    this.fifthSuperBonusCountry = null;
    hideModalWindow("gameCountryAllianceInitialSelectionModal");
    loadMain();
    resetFinishedGame();
  }

  playHit(addCountryBoundariesAndMarkers = true) {
    if (
      this.gameConfiguration.gameMode === "user" &&
      (!this.isPlayerReady || !this.isOpponentPlayerReady)
    ) {
      return;
    }
    if (this.playerOne.playerAttemptToGuess) {
      this.playerOne.playerHit(addCountryBoundariesAndMarkers);
    } else {
      this.playerTwo.playerHit(addCountryBoundariesAndMarkers);
    }
  }

  startGame() {
    if (
      this.gameConfiguration.gameMode === "user" &&
      (this.firebase.opponentConnectionState === "disconnected" ||
        this.firebase.opponentConnectionState === "failed" ||
        this.firebase.opponentConnectionState === "connecting")
    ) {
      alert(
        localization[model.worldCountries.language][
          "Connection with your opponent has failed. Try your attempt later."
        ],
      );
      return;
    }
    if (
      this.gameConfiguration.gameMode === "user" &&
      this.playerOne.playerConfigured &&
      !this.playerTwo.playerConfigured
    ) {
      this.playerOne.gameMessageField.textContent =
        localization[model.worldCountries.language][
          "Opponent has not yet selected countries. Wait for the message to start the game."
        ];
      return;
    }
    this.playMap.initStartPlayMapView();
    this.playMap.cleanMap();
    this.playerOne.addAllCountryBoundariesAndMarkersInitial();
    this.playerTwo.addUserClickCountriesPlayHandler();
    this.started = true;
    if (this.gameConfiguration.daily) {
      markDailyStarted(this.gameConfiguration.daily);
      if (window.gtag) gtag("event", "game_daily_challenge_start");
    }
    if (window.gtag) {
      if (this.gameConfiguration.gameMode === "user") {
        gtag("event", "game_friend_start");
      } else {
        gtag("event", "game_computer_start");
      }
    }
    this.playerOne.sendStartGameToOpponent();
    if (
      this.gameConfiguration.gameMode === "user" &&
      this.firebase &&
      !this.firebase.isHost
    ) {
      this.playerTwo.playerHit();
      return;
    }
    this.playerOne.playerHit();
  }

  opponentConnectionHandler(connectionState) {
    if (this.playerOne)
      this.playerOne.opponentConnectionHandler(connectionState);
  }

  requestSelectedCountriesFromOpponent() {
    if (
      this.firebase &&
      this.firebase.opponentConnectionState === "connected"
    ) {
      const requestCountriesJson = JSON.stringify({
        type: "reqCountries",
      });
      this.firebase.sendMessage(requestCountriesJson);
    }
  }

  sendChatMessage(message) {
    if (
      this.firebase &&
      this.firebase.opponentConnectionState === "connected"
    ) {
      const chatMessageJson = JSON.stringify({
        type: "chat",
        value: message,
      });
      this.firebase.sendChatMessage(chatMessageJson);
      return true;
    } else {
      return false;
    }
  }

  opponentMessagesHandler(message) {
    if (this.playerOne) this.playerOne.opponentMessagesHandler(message);
  }
}
