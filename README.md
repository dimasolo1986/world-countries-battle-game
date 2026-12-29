[![Stand With Ukraine](https://raw.githubusercontent.com/vshymanskyy/StandWithUkraine/main/banner-direct-single.svg)](https://stand-with-ukraine.pp.ua)

# 🌍 Countries Guesser Game

**Play online: [countriesguesser.com](https://www.countriesguesser.com)**

A geographic online strategy game ("Geographic Battleship") that helps you learn the countries of the world, their
neighbours, flags and regions while you play.

Choose eight alliances of countries on the map and four trap countries for your opponent. The computer or your friend
(depending on the game mode) does the same. Players take turns guessing each other's countries. Whoever guesses an
opponent's country gets an extra try. The first to guess all of the opponent's alliances wins.

|                            Game start                             |                            Game play                            |
| :---------------------------------------------------------------: | :-------------------------------------------------------------: |
| ![Game start](assets/img/country-alliance-guesser-game-start.png) | ![Game play](assets/img/country-alliance-guesser-game-play.png) |

## 📝 Game Rules

### Choose your countries

| Pick | What                                |
| :--: | ----------------------------------- |
| × 2  | Alliances of **four** countries     |
| × 2  | Alliances of **three** countries    |
| × 2  | Alliances of **two** countries      |
| × 2  | Alliances of **one** country        |
| × 4  | **Trap** countries for the opponent |

Buttons on the selection map:

| Button  | Action                                   |
| :-----: | ---------------------------------------- |
|   🎲    | Select alliances of countries randomly   |
|   ↩️    | Clear the last selected country alliance |
|   🗑️    | Clear all selected country alliances     |
| 🔊 / 🔇 | Turn sound effects on / off              |

### ℹ️ Important!

- Countries in the same alliance must be united by borders.
- Alliances must be separated from each other by at least one country's borders.
- An island country can only be used as an alliance of one country or as a trap country.
- Trap countries may border your alliances, but must be separated from each other by at least one country.
- If a player does not make an attempt to guess the opponent's country within one minute (can be changed), the turn
  passes to the opponent.

### 🎁 Bonus countries

The computer also randomly selects ten bonus countries (can be changed). When hit, the player gets an extra attempt to
guess the opponent's country and 10 extra points. Some of these bonus countries have an extra nice secret surprise.

### ⚠️ Trap countries and clues

When a player enters an opponent's trap country, the opponent receives one of eight clues about the location of one of
that player's countries:

| Text clues                                         | Visual clues                    |
| -------------------------------------------------- | ------------------------------- |
| 1. Name of the country                             | 5. Coat of arms image           |
| 2. Capital of the country                          | 6. Flag image                   |
| 3. Region (Europe, America, Asia, Africa, Oceania) | 7. Country's outline on the map |
| 4. Subregion (Central Europe, North America, etc.) | 8. Photo from the country       |

You can configure the game to give only text clues, only visual clues, or choose the hints yourself during the game.

**Hint bonus:** if you guess your opponent's country on the very first attempt after receiving a hint, you get extra
points depending on the hint:

| Hint   | Photo | Region | Coat of arms | Subregion | Outline | Capital | Flag | Country name |
| ------ | :---: | :----: | :----------: | :-------: | :-----: | :-----: | :--: | :----------: |
| Points |  50   |   50   |      30      |    30     |   20    |   20    |  10  |      10      |

### 💡 Tips

After guessing your opponent's country, continue guessing neighbouring countries until you guess the entire alliance.

## 🏅 Score

| Guessed alliance of | Points |
| ------------------- | :----: |
| Four countries      |   15   |
| Three countries     |   25   |
| Two countries       |   35   |
| One country         |   50   |

| Falling into a trap country | Points |
| --------------------------- | :----: |
| First time                  |  −10   |
| Second time                 |  −20   |
| Third time                  |  −30   |
| Fourth time                 |  −50   |

At the end of the game, the player gets an additional 10 points for each alliance that was not guessed by the opponent.

## 🧓 Play With A Friend Mode

1. Select the game mode with a friend on the main page.
2. Create a game room and a link to the game.
3. Send the link to your friend.

Follow your friend's connection status at the top of the screen after starting the game. You can also chat with your
friend at the bottom of the screen: greet them, wish them a good game or give hints about your countries and alliances.
The chat may be hidden by the bottom browser bar, so open the game full screen or hide this bar.

## 🏆 Leaderboard

The leaderboard shows the best players of the game on four boards:

- **Today** starts over every day at midnight UTC.
- **This week** starts over every Monday, so everyone gets a fresh chance to reach the top.
- **All time** keeps the best score of every player.
- **Challenge** holds the results of the Daily challenge, one result per player per day.

To post your result, finish a game and click "Post Result" in the Game Result window: enter a nickname and choose your
country, and your flag will appear next to your score. Your best score is kept, so a weaker game never lowers it. Open
the leaderboard at any time with the trophy button.

## 📅 Daily Challenge

The Daily challenge is one special game per day against the computer. Every player gets the same countries: the
computer's alliances and traps, your own alliances and traps and the bonus countries are the same for everyone, so the
results can be compared fairly.

The settings are fixed:

| Setting         | Value                 |
| --------------- | --------------------- |
| Countries       | Independent countries |
| Time per guess  | 60 seconds            |
| Hints           | All hints             |
| Bonus countries | 10                    |
| Difficulty      | Normal                |

To play, start a game against the computer and click "Daily challenge" in the Countries Selection window. You have one
attempt per day: it is used when you press Play, and a new challenge appears every day at midnight UTC. Post your result
to see your place on the separate **Challenge** board of the leaderboard.

## 📊 Stats

The Stats window keeps your personal statistics on this device: games played, win rate against the computer and against
a friend, average and best score, and the countries you miss most often. After every game you also get a fun fact about
one of the countries. Open Stats with the 📊 button on the main page or in the header, or from the Game Result window.
Statistics are stored only in this browser and can be reset at any time.

## 🧠 Play With An AI

Download the [AI skills folder](assets/ai/countries-guesser-player.zip) and add it to an AI tool that supports skills
and Playwright MCP (for example Claude Code or Cursor). Create a game room in friend mode, send the room link to the AI
and play against it.

---

Do you like Geography and Countries of the World? Visit [World Countries And Quizzes](https://www.worldcountriesquiz.com)
