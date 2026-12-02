/* Questions and app copy, KZ / RU / EN. Option "sub" is the Kazakh element name shown under the choice. */
export const QUESTIONS = [
  {
    key: 'core', type: 'choice',
    q: { kz: 'Сені алға не жетелейді?', ru: 'Что ведёт тебя вперёд?', en: 'What moves you forward?' },
    options: [
      { v: 'horn', motif: 'horn', t: { kz: 'Молшылық', ru: 'Изобилие', en: 'Abundance' } },
      { v: 'foot', motif: 'foot', t: { kz: 'Алыс жол', ru: 'Дальний путь', en: 'The long road' } },
      { v: 'tree', motif: 'tree', t: { kz: 'Отбасы', ru: 'Семья', en: 'Family' } },
      { v: 'amulet', motif: 'amulet', t: { kz: 'Қорған', ru: 'Защита', en: 'Protection' } },
    ],
  },
  {
    key: 'circle', type: 'choice',
    q: { kz: 'Сенің ортаң қаншалықты үлкен?', ru: 'Насколько большой твой круг?', en: 'How big is your circle?' },
    options: [
      { v: 4, count: 4, t: { kz: 'Ең жақындар', ru: 'Самые близкие', en: 'The closest few' } },
      { v: 6, count: 6, t: { kz: 'Достар тобы', ru: 'Компания друзей', en: 'A group of friends' } },
      { v: 8, count: 8, t: { kz: 'Үлкен әулет', ru: 'Большая семья', en: 'A big family' } },
    ],
  },
  {
    key: 'season', type: 'choice',
    q: { kz: 'Қай мезгіл сенікі?', ru: 'Какое время года твоё?', en: 'Which season is yours?' },
    options: [
      { v: 'spring', swatch: ['#F1E9DC', '#B4532A', '#1F2A44'], t: { kz: 'Көктем', ru: 'Весна', en: 'Spring' } },
      { v: 'summer', swatch: ['#B4532A', '#F1E9DC', '#C99A3B'], t: { kz: 'Жаз', ru: 'Лето', en: 'Summer' } },
      { v: 'autumn', swatch: ['#C99A3B', '#1F2A44', '#8E3A1E'], t: { kz: 'Күз', ru: 'Осень', en: 'Autumn' } },
      { v: 'winter', swatch: ['#1F2A44', '#F1E9DC', '#C99A3B'], t: { kz: 'Қыс', ru: 'Зима', en: 'Winter' } },
      { v: 'night', swatch: ['#141414', '#C99A3B', '#B4532A'], t: { kz: 'Түн', ru: 'Ночь', en: 'Night' } },
    ],
  },
  {
    key: 'value', type: 'choice',
    q: { kz: 'Не нәрсені бағалайсың?', ru: 'Что ты ценишь больше всего?', en: 'What do you value most?' },
    options: [
      { v: 'wave', motif: 'wave', t: { kz: 'Жол', ru: 'Путь', en: 'The journey' } },
      { v: 'circle', motif: 'circle', t: { kz: 'Жарық', ru: 'Свет', en: 'Light' } },
      { v: 'endless', motif: 'endless', t: { kz: 'Уақыт', ru: 'Время', en: 'Time' } },
      { v: 'horn', motif: 'horn', t: { kz: 'Береке', ru: 'Достаток', en: 'Plenty' } },
    ],
  },
  {
    key: 'heart', type: 'choice',
    q: { kz: 'Жүрегіңде не бар?', ru: 'Что у тебя в сердце?', en: 'What is in your heart?' },
    options: [
      { v: 'sun', motif: 'sun', t: { kz: 'Жылу', ru: 'Тепло', en: 'Warmth' } },
      { v: 'star', motif: 'star', t: { kz: 'Арман', ru: 'Мечта', en: 'A dream' } },
      { v: 'shanyrak', motif: 'shanyrak', t: { kz: 'Үй', ru: 'Дом', en: 'Home' } },
      { v: 'bud', motif: 'bud', t: { kz: 'Жаңа бастама', ru: 'Новое начало', en: 'A new start' } },
    ],
  },
  {
    key: 'rhythm', type: 'choice',
    q: { kz: 'Сенің ырғағың қандай?', ru: 'Какой у тебя ритм?', en: 'What is your rhythm?' },
    options: [
      { v: 'endless', motif: 'endless', t: { kz: 'Тынымсыз', ru: 'Неугомонный', en: 'Restless' } },
      { v: 'wave', motif: 'wave', t: { kz: 'Толқынды', ru: 'Волнами', en: 'In waves' } },
      { v: 'circle', motif: 'circle', t: { kz: 'Тыныш', ru: 'Спокойный', en: 'Calm' } },
    ],
  },
  {
    key: 'name', type: 'text',
    q: { kz: 'Атың кім?', ru: 'Как тебя зовут?', en: 'What is your name?' },
    hint: { kz: 'Атың да өрнекке әсер етеді. Ол ешқайда жіберілмейді.', ru: 'Имя тоже меняет узор. Оно никуда не отправляется.', en: 'Your name shapes the pattern too. It never leaves your device.' },
  },
];

export const UI = {
  kz: {
    title: 'ОЮ: оюыңды жаса', back: 'Артқа', show: 'Оюымды көру', label: 'Атың', err: 'Атыңды жаз, бір әріп те жетеді.',
    empty: 'Бірінші жауаптан кейін ою осында тігіле бастайды.', step: 'Сұрақ',
    result: '{name}, бұл сенің оюың.', decode: 'Оюыңның мағынасы', story: 'Сторис жүктеу', invite: 'Досыңды шақыр', shoe: 'Кроссовкаға басу', restart: 'Қайта бастау',
    copied: 'Сілтеме көшірілді', inviteText: 'Мен өз оюымды жасадым. Сен де жасап көр:', storyLine: 'Менің оюым.', storyAccent: 'Әлемде біреу ғана.',
    close: 'Жабу', shoeTitle: 'Оюың кроссовкада', shoeNote: 'Демо: нақты тапсырыс жоқ, бұл мектеп жобасы.', saving: 'Сурет дайындалып жатыр', home: 'Басты бет',
    roles: { main: 'Негізгі өрнек', secondary: 'Сыртқы шеңбер', center: 'Жүрек', frame: 'Жиек' }, picked: 'Сенің жауабың',
  },
  ru: {
    title: 'ОЮ: создай свой ою', back: 'Назад', show: 'Показать мой ою', label: 'Имя', err: 'Напиши имя, хватит и одной буквы.',
    empty: 'После первого ответа ою начнёт вышиваться здесь.', step: 'Вопрос',
    result: '{name}, это твой ою.', decode: 'Что значит твой ою', story: 'Скачать сторис', invite: 'Позвать друга', shoe: 'Нанести на кроссовки', restart: 'Начать заново',
    copied: 'Ссылка скопирована', inviteText: 'Я создал свой ою. Попробуй и ты:', storyLine: 'Мой ою.', storyAccent: 'Единственный в мире.',
    close: 'Закрыть', shoeTitle: 'Твой ою на кроссовках', shoeNote: 'Демо: настоящего заказа нет, это школьный проект.', saving: 'Готовлю картинку', home: 'Главная',
    roles: { main: 'Главный узор', secondary: 'Внешний круг', center: 'Сердце', frame: 'Кайма' }, picked: 'Твой ответ',
  },
  en: {
    title: 'OYU: make your oyu', back: 'Back', show: 'Show my oyu', label: 'Name', err: 'Type your name, even one letter will do.',
    empty: 'After your first answer the oyu starts to be stitched here.', step: 'Question',
    result: '{name}, this is your oyu.', decode: 'What your oyu means', story: 'Download story', invite: 'Invite a friend', shoe: 'Put it on sneakers', restart: 'Start over',
    copied: 'Link copied', inviteText: 'I made my own oyu. Try yours:', storyLine: 'My oyu.', storyAccent: 'The only one in the world.',
    close: 'Close', shoeTitle: 'Your oyu on sneakers', shoeNote: 'Demo: there is no real order, this is a school project.', saving: 'Preparing the image', home: 'Home',
    roles: { main: 'Main pattern', secondary: 'Outer ring', center: 'Heart', frame: 'Border' }, picked: 'Your answer',
  },
};

/* each question has its own felt */
export const PANEL = [
  { bg: '#B4532A', fg: '#F1E9DC' },
  { bg: '#1F2A44', fg: '#F1E9DC' },
  { bg: '#C99A3B', fg: '#141414' },
  { bg: '#F1E9DC', fg: '#141414' },
  { bg: '#141414', fg: '#F1E9DC' },
  { bg: '#8E3A1E', fg: '#F1E9DC' },
  { bg: '#1F2A44', fg: '#F1E9DC' },
];
