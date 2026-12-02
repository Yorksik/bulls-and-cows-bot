export type Lang = "ru" | "en" | "nl" | "fr";
export const LANGS: Lang[] = ["ru", "en", "nl", "fr"];

const dict = {
  title: { ru: "Быки и Коровы", en: "Bulls & Cows", nl: "Stieren & Koeien", fr: "Taureaux & Vaches" },
  play: { ru: "Играть", en: "Play", nl: "Spelen", fr: "Jouer" },
  hello: { ru: "Привет,", en: "Hi,", nl: "Hoi,", fr: "Salut," },
  player: { ru: "Игрок", en: "Player", nl: "Speler", fr: "Joueur" },
  moves: { ru: "Ходов", en: "Moves", nl: "Zetten", fr: "Coups" },
  newGame: { ru: "Новая игра", en: "New game", nl: "Nieuw spel", fr: "Nouvelle partie" },
  giveUp: { ru: "Сдаться", en: "Give up", nl: "Opgeven", fr: "Abandonner" },
  navGame: { ru: "Игра", en: "Game", nl: "Spel", fr: "Jeu" },
  navFriends: { ru: "Друзья", en: "Friends", nl: "Vrienden", fr: "Amis" },
  navStats: { ru: "Статистика", en: "Stats", nl: "Statistiek", fr: "Stats" },
  navChat: { ru: "Чат", en: "Chat", nl: "Chat", fr: "Chat" },
  won: { ru: "Победа!", en: "You won!", nl: "Gewonnen!", fr: "Gagné !" },
  over: { ru: "Игра окончена", en: "Game over", nl: "Spel voorbij", fr: "Partie finie" },
  answer: { ru: "Ответ", en: "Answer", nl: "Antwoord", fr: "Réponse" },
  inMoves: { ru: "ходов", en: "moves", nl: "zetten", fr: "coups" },
  rules: { ru: "Правила", en: "Rules", nl: "Regels", fr: "Règles" },
  rulesText: {
    ru: "Я загадал 4 разные цифры (может начинаться с 0). Угадай число. Бык — цифра на своём месте, корова — цифра есть, но не там. Перетаскивай цифры в клетки или нажми на клетку. Зажми цифру — появится круг отметок.",
    en: "I picked 4 different digits (may start with 0). Guess it. Bull — right digit, right place; cow — right digit, wrong place. Drag digits into cells or tap a cell. Hold a digit to open the marks wheel.",
    nl: "Ik koos 4 verschillende cijfers (mag met 0 beginnen). Raad ze. Stier — goed cijfer, goede plek; koe — goed cijfer, verkeerde plek. Sleep cijfers of tik op een vak. Houd een cijfer vast voor markeringen.",
    fr: "J'ai choisi 4 chiffres différents (peut commencer par 0). Devine. Taureau — bon chiffre, bonne place ; vache — bon chiffre, mauvaise place. Glisse les chiffres ou touche une case. Maintiens un chiffre pour les marques.",
  },
  friendSheet: { ru: "Лист друга", en: "Friend's sheet", nl: "Blad van vriend", fr: "Feuille de l'ami" },
  demoFriend: { ru: "Пробная игра с другом", en: "Demo game vs friend", nl: "Demospel met vriend", fr: "Partie démo avec un ami" },
  yourNumber: { ru: "Твоё число", en: "Your number", nl: "Jouw getal", fr: "Ton nombre" },
  friendName: { ru: "Друг", en: "Friend", nl: "Vriend", fr: "Ami" },
  close: { ru: "Понятно", en: "Got it", nl: "Begrepen", fr: "Compris" },
  totalGames: { ru: "Всего игр", en: "Total games", nl: "Totaal", fr: "Parties" },
  wins: { ru: "Победы", en: "Wins", nl: "Winst", fr: "Victoires" },
  gaveUp: { ru: "Сдался", en: "Gave up", nl: "Opgegeven", fr: "Abandons" },
  avg: { ru: "Средний ход (по победам)", en: "Average moves (wins)", nl: "Gem. zetten (winst)", fr: "Coups moyens (victoires)" },
  shortest: { ru: "Самая короткая партия", en: "Shortest game", nl: "Kortste spel", fr: "Partie la plus courte" },
  longest: { ru: "Самая длинная партия", en: "Longest game", nl: "Langste spel", fr: "Partie la plus longue" },
  statsNote: {
    ru: "Средний ход, самая короткая и самая длинная партии считаются по победам",
    en: "Average, shortest and longest count wins only",
    nl: "Gemiddelde, kortste en langste tellen alleen winst",
    fr: "Moyenne, plus courte et plus longue : victoires seulement",
  },
  playFirst: { ru: "Сыграйте первую игру!", en: "Play your first game!", nl: "Speel je eerste spel!", fr: "Joue ta première partie !" },
  chartTitle: { ru: "Победы по числу ходов", en: "Wins by number of moves", nl: "Overwinningen per aantal zetten", fr: "Victoires par nombre de coups" },
  chartGames: { ru: "партии", en: "games", nl: "spellen", fr: "parties" },
  chartMoves: { ru: "ходы", en: "moves", nl: "zetten", fr: "coups" },
  soon: { ru: "Скоро здесь будет", en: "Coming soon", nl: "Binnenkort", fr: "Bientôt" },
  friendsSoon: {
    ru: "Друзья появятся, когда подключим бота в Телеграме",
    en: "Friends arrive once the Telegram bot is connected",
    nl: "Vrienden komen zodra de Telegram-bot gekoppeld is",
    fr: "Les amis arriveront avec le bot Telegram",
  },
  chatSoon: {
    ru: "Чат с друзьями появится вместе с друзьями",
    en: "Chat arrives together with friends",
    nl: "Chat komt samen met vrienden",
    fr: "Le chat arrive avec les amis",
  },
  theme: { ru: "Тема", en: "Theme", nl: "Thema", fr: "Thème" },
} as const;

export type Key = keyof typeof dict;
export function translate(lang: Lang, key: Key): string {
  return dict[key][lang];
}
