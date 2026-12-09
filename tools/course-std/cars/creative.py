# Kreatywne elementy Auta (A1; rola: nowy mechanik w ekipie McQueena, potem reporter z Chłodnicy Górskiej). "uk|pl|en".
THEME = 'std'
NAMES = [('McQueen', 'Zygzak', 'Маккуїн', 'McQueen'), ('Lightning', 'Zygzak', 'Блискавка', 'McQueen'), ('Mater', 'Złomek', 'Метр', 'Mater'), ('Sally', 'Sally', 'Саллі', 'Sally'),
         ('Doc', 'Doc', 'Док', 'Doc'), ('Mack', 'Maniek', 'Мак', 'Mack'), ('Luigi', 'Luigi', 'Луїджі', 'Luigi'), ('Guido', 'Guido', 'Гвідо', 'Guido'),
         ('Flo', 'Flo', 'Фло', 'Flo'), ('Ramone', 'Ramone', 'Рамон', 'Ramone'), ('Sarge', 'Sierżant', 'Сардж', 'Sarge'), ('Fillmore', 'Fillmore', 'Філмор', 'Fillmore'),
         ('the King', 'King', 'Король', 'the King'), ('Chick', 'Chick', 'Чік', 'Chick')]
CAST = ['McQueen', 'Mater', 'Sally', 'Doc', 'Mack', 'Luigi', 'Flo']
C = {}
def L(n, cold, ch, cliff, alt): C[n] = dict(cold=cold, ch=ch, cliff=cliff, alt=alt)
def O(uk, pl, en): return uk + '|' + pl + '|' + en
def A(who, uk, pl, en, tip, w=25): return (who, '%s (%d+ слів).|%s (%d+ słów).|%s (%d+ words).' % (uk, w, pl, w, en, w), tip)
def CH(q, a, b): return (q, [a, b])
def X(opt, fb, echo): return (opt, fb, echo)

L(1, [O('Бокс. Пахне бензином і гумою.', 'Boks. Pachnie benzyną i gumą.', 'The pit box. It smells of fuel and rubber.'), O('Ти — новий механік Маккуїна. Перший день!', 'Jesteś nowym mechanikiem Zygzaka. Pierwszy dzień!', 'You are McQueen\'s new mechanic. Day one!')],
  CH(O('Маккуїн питає: «Ти швидкий?»', 'Zygzak pyta: „Jesteś szybki?”', 'McQueen asks: “Are you fast?”'),
     X(O('Так! Дуже швидкий.', 'Tak! Bardzo szybki.', 'Yes! Very fast.'), O('Маккуїн: «Ка-чау! Подивимось».', 'Zygzak: „Kaczau! Zobaczymy”.', 'McQueen: “Ka-chow! We\'ll see.”'), O('Ти сказав Маккуїну, що ти швидкий. Він пам\'ятає.', 'Powiedziałeś Zygzakowi, że jesteś szybki. Pamięta.', 'You told McQueen you are fast. He remembers.')),
     X(O('Ні, але я уважний.', 'Nie, ale jestem uważny.', 'No, but I am careful.'), O('Маккуїн сміється.', 'Zygzak się śmieje.', 'McQueen laughs.'), O('Ти сказав, що ти уважний. Маккуїн сміявся — але слухав.', 'Powiedziałeś, że jesteś uważny. Zygzak się śmiał — ale słuchał.', 'You said you are careful. McQueen laughed, but he listened.'))),
  O('Фініш. Три машини поруч!', 'Meta. Trzy auta obok siebie!', 'The finish. Three cars side by side!'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Напиши про свій перший день', 'Jesteś mechanikiem. Napisz o swoim pierwszym dniu', 'You are the mechanic. Write about your first day', O('Сьогодні я… Маккуїн — це… Я люблю…', 'Dziś ja… Zygzak to… Lubię…', 'Today I… McQueen is… I like…')))

L(2, [O('Фініш Dinoco 400.', 'Meta Dinoco 400.', 'The finish of the Dinoco 400.'), O('Нічия! Три переможці.', 'Remis! Trzech zwycięzców.', 'A tie! Three winners.')],
  CH(O('Журналіст питає тебе: «Хто найкращий?»', 'Dziennikarz pyta cię: „Kto jest najlepszy?”', 'A journalist asks you: “Who is the best?”'),
     X(O('Маккуїн!', 'Zygzak!', 'McQueen!'), O('Маккуїн задоволений.', 'Zygzak jest zadowolony.', 'McQueen is happy.'), O('Ти сказав журналістам: «Маккуїн!» Він задоволений.', 'Powiedziałeś dziennikarzom: „Zygzak!” Jest zadowolony.', 'You told the journalists: “McQueen!” He is happy.')),
     X(O('Команда!', 'Drużyna!', 'The team!'), O('Король усміхається.', 'King się uśmiecha.', 'The King smiles.'), O('Ти сказав «команда». Король це почув.', 'Powiedziałeś „drużyna”. King to usłyszał.', 'You said “the team”. The King heard it.'))),
  O('Намет спонсорів. Багато людей.', 'Namiot sponsorów. Dużo ludzi.', 'The sponsor tent. Lots of people.'),
  A(O('Король', 'King', 'the King'), 'Ти — Король. Дай пораду Маккуїну', 'Jesteś Kingiem. Daj radę Zygzakowi', 'You are the King. Give McQueen some advice', O('Маккуїне, ти швидкий, але… Команда — це… Не забувай…', 'Zygzak, jesteś szybki, ale… Drużyna to… Nie zapominaj…', 'McQueen, you are fast, but… A team is… Don\'t forget…')))

L(3, [O('Намет Rust-eze після гонки.', 'Namiot Rust-eze po wyścigu.', 'The Rust-eze tent after the race.'), O('Маккуїн хоче нового спонсора — Dinoco.', 'Zygzak chce nowego sponsora — Dinoco.', 'McQueen wants a new sponsor: Dinoco.')],
  CH(O('Маккуїн питає: «Мені потрібна команда?»', 'Zygzak pyta: „Potrzebuję drużyny?”', 'McQueen asks: “Do I need a team?”'),
     X(O('Так! Ми — твоя команда.', 'Tak! My jesteśmy twoją drużyną.', 'Yes! We are your team.'), O('Маккуїн мовчить секунду.', 'Zygzak milczy przez sekundę.', 'McQueen is quiet for a second.'), O('Ти сказав: «Ми — твоя команда». Маккуїн думає про це.', 'Powiedziałeś: „My jesteśmy twoją drużyną”. Zygzak o tym myśli.', 'You said: “We are your team.” McQueen thinks about it.')),
     X(O('Тобі потрібен друг.', 'Potrzebujesz przyjaciela.', 'You need a friend.'), O('Маккуїн: «Друг? Навіщо?»', 'Zygzak: „Przyjaciel? Po co?”', 'McQueen: “A friend? Why?”'), O('Ти сказав, що Маккуїну потрібен друг. Скоро він знайде друга.', 'Powiedziałeś, że Zygzak potrzebuje przyjaciela. Wkrótce go znajdzie.', 'You said McQueen needs a friend. Soon he will find one.'))),
  O('Трейлер Мака на шосе. Ніч.', 'Przyczepa Mańka na autostradzie. Noc.', 'Mack\'s trailer on the highway. Night.'),
  A(O('Маккуїн', 'Zygzak', 'McQueen'), 'Ти — Маккуїн. Напиши про свою мрію', 'Jesteś Zygzakiem. Napisz o swoim marzeniu', 'You are McQueen. Write about your dream', O('Я хочу… Dinoco — це… Я буду…', 'Chcę… Dinoco to… Będę…', 'I want… Dinoco is… I will…')))

L(4, [O('Трейлер Мака. Шосе. Темно.', 'Przyczepa Mańka. Autostrada. Ciemno.', 'Mack\'s trailer. The highway. It\'s dark.'), O('Мак дуже втомлений.', 'Maniek jest bardzo zmęczony.', 'Mack is very tired.')],
  CH(O('Що ти робиш?', 'Co robisz?', 'What do you do?'),
     X(O('Даю Макові каву.', 'Daję Mańkowi kawę.', 'I give Mack coffee.'), O('Мак п\'є каву.', 'Maniek pije kawę.', 'Mack drinks the coffee.'), O('Ти дав Макові каву. Але ніч дуже довга.', 'Dałeś Mańkowi kawę. Ale noc jest bardzo długa.', 'You gave Mack coffee. But the night is very long.')),
     X(O('Співаю пісню.', 'Śpiewam piosenkę.', 'I sing a song.'), O('Мак сміється.', 'Maniek się śmieje.', 'Mack laughs.'), O('Ти співав Макові пісню. Він сміявся — недовго.', 'Śpiewałeś Mańkowi piosenkę. Śmiał się — krótko.', 'You sang Mack a song. He laughed, but not for long.'))),
  O('Мак засинає…', 'Maniek zasypia…', 'Mack falls asleep…'),
  A(O('Мак', 'Maniek', 'Mack'), 'Ти — Мак. Напиши про ніч на шосе', 'Jesteś Mańkiem. Napisz o nocy na autostradzie', 'You are Mack. Write about the night on the highway', O('Я дуже втомлений… Маккуїн хоче… Я не можу…', 'Jestem bardzo zmęczony… Zygzak chce… Nie mogę…', 'I am very tired… McQueen wants… I can\'t…')))

L(5, [O('Темне шосе. Ніч.', 'Ciemna autostrada. Noc.', 'A dark highway. Night.'), O('Маккуїн випав із трейлера! Мак спить.', 'Zygzak wypadł z przyczepy! Maniek śpi.', 'McQueen fell out of the trailer! Mack is asleep.')],
  CH(O('Що ти робиш?', 'Co robisz?', 'What do you do?'),
     X(O('Дзвоню Маккуїну.', 'Dzwonię do Zygzaka.', 'I call McQueen.'), O('Немає зв\'язку.', 'Brak zasięgu.', 'No signal.'), O('Ти дзвонив Маккуїну. Немає зв\'язку…', 'Dzwoniłeś do Zygzaka. Brak zasięgu…', 'You called McQueen. No signal…')),
     X(O('Буджу Мака.', 'Budzę Mańka.', 'I wake Mack.'), O('Мак прокидається: «Де він?!»', 'Maniek się budzi: „Gdzie on jest?!”', 'Mack wakes up: “Where is he?!”'), O('Ти розбудив Мака. Але Маккуїн уже далеко.', 'Obudziłeś Mańka. Ale Zygzak jest już daleko.', 'You woke Mack. But McQueen is already far away.'))),
  O('Попереду — маленьке містечко.', 'Przed nim — małe miasteczko.', 'Ahead: a little town.'),
  A(O('Маккуїн', 'Zygzak', 'McQueen'), 'Ти — Маккуїн. Ти загубився. Напиши, що ти бачиш', 'Jesteś Zygzakiem. Zgubiłeś się. Napisz, co widzisz', 'You are McQueen. You are lost. Write what you see', O('Тут темно… Я бачу… Де Мак?', 'Tu jest ciemno… Widzę… Gdzie jest Maniek?', 'It is dark here… I see… Where is Mack?')))

L(6, [O('Бос арки 1: ніч, коли все змінилося.', 'Boss łuku 1: noc, która wszystko zmieniła.', 'Arc 1 boss: the night everything changed.'), O('Гонка, спонсори, трейлер, ніч.', 'Wyścig, sponsorzy, przyczepa, noc.', 'The race, the sponsors, the trailer, the night.')],
  CH(O('Мак плаче: «Це моя вина!» Що ти кажеш?', 'Maniek płacze: „To moja wina!” Co mówisz?', 'Mack cries: “It\'s my fault!” What do you say?'),
     X(O('Ні, Мак. Ми знайдемо його.', 'Nie, Maniek. Znajdziemy go.', 'No, Mack. We will find him.'), O('Мак трохи спокійніший.', 'Maniek jest trochę spokojniejszy.', 'Mack is a bit calmer.'), O('Ти заспокоїв Мака. Він вірить у тебе.', 'Uspokoiłeś Mańka. Wierzy w ciebie.', 'You calmed Mack. He believes in you.')),
     X(O('Їдемо шукати!', 'Jedziemy szukać!', 'Let\'s go and look!'), O('Мак заводить мотор.', 'Maniek zapala silnik.', 'Mack starts his engine.'), O('Ти сказав «їдемо!». Мак і ти шукаєте Маккуїна.', 'Powiedziałeś „jedziemy!”. Ty i Maniek szukacie Zygzaka.', 'You said “let\'s go!”. You and Mack are looking for McQueen.'))),
  O('Радіатор-Спрінгз. Сонне містечко.', 'Chłodnica Górska. Senne miasteczko.', 'Radiator Springs. A sleepy town.'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Напиши, що сталося вночі', 'Jesteś mechanikiem. Napisz, co stało się w nocy', 'You are the mechanic. Write what happened in the night', O('Мак заснув… Маккуїн випав… Тепер ми…', 'Maniek zasnął… Zygzak wypadł… Teraz my…', 'Mack fell asleep… McQueen fell out… Now we…')))

L(7, [O('Радіатор-Спрінгз. Тихо.', 'Chłodnica Górska. Cicho.', 'Radiator Springs. It\'s quiet.'), O('Хтось зламав дорогу й статую!', 'Ktoś zniszczył drogę i pomnik!', 'Someone broke the road and the statue!')],
  CH(O('Шериф питає тебе: «Ти знаєш цю червону машину?»', 'Szeryf pyta cię: „Znasz to czerwone auto?”', 'The sheriff asks you: “Do you know this red car?”'),
     X(O('Так. Це Маккуїн.', 'Tak. To Zygzak.', 'Yes. It\'s McQueen.'), O('Шериф: «Добре. Шукаємо його!»', 'Szeryf: „Dobrze. Szukamy go!”', 'The sheriff: “OK. Let\'s find him!”'), O('Ти сказав правду шерифу. Він шукає Маккуїна.', 'Powiedziałeś szeryfowi prawdę. Szuka Zygzaka.', 'You told the sheriff the truth. He is looking for McQueen.')),
     X(O('Він не поганий. Він загубився.', 'On nie jest zły. Zgubił się.', 'He is not bad. He is lost.'), O('Шериф думає.', 'Szeryf się zastanawia.', 'The sheriff thinks.'), O('Ти сказав шерифу: «Він загубився».', 'Powiedziałeś szeryfowi: „Zgubił się”.', 'You told the sheriff: “He is lost.”'))),
  O('Ніч. Маккуїн тікає від шерифа.', 'Noc. Zygzak ucieka przed szeryfem.', 'Night. McQueen runs from the sheriff.'),
  A(O('шериф', 'szeryf', 'the sheriff'), 'Ти — шериф. Напиши, що зробив Маккуїн', 'Jesteś szeryfem. Napisz, co zrobił Zygzak', 'You are the sheriff. Write what McQueen did', O('Уночі червона машина… Вона зламала… Тепер дорога…', 'W nocy czerwone auto… Zniszczyło… Teraz droga…', 'In the night a red car… It broke… Now the road…')))

L(8, [O('Ніч. Головна вулиця.', 'Noc. Główna ulica.', 'Night. Main Street.'), O('Маккуїн у дротах! Безлад скрізь.', 'Zygzak jest w kablach! Wszędzie bałagan.', 'McQueen is in the wires! There is a mess everywhere.')],
  CH(O('Що ти робиш?', 'Co robisz?', 'What do you do?'),
     X(O('Допомагаю Маккуїну.', 'Pomagam Zygzakowi.', 'I help McQueen.'), O('Маккуїн: «Дякую!»', 'Zygzak: „Dzięki!”', 'McQueen: “Thanks!”'), O('Уночі ти допоміг Маккуїну з дротами.', 'W nocy pomogłeś Zygzakowi z kablami.', 'At night you helped McQueen with the wires.')),
     X(O('Кличу шерифа.', 'Wołam szeryfa.', 'I call the sheriff.'), O('Шериф уже тут.', 'Szeryf już tu jest.', 'The sheriff is already here.'), O('Ти покликав шерифа. Маккуїн на штрафмайданчику.', 'Zawołałeś szeryfa. Zygzak jest na parkingu policyjnym.', 'You called the sheriff. McQueen is in the impound.'))),
  O('Ранок. Маккуїн на штрафмайданчику — з Метром.', 'Ranek. Zygzak na parkingu policyjnym — ze Złomkiem.', 'Morning. McQueen is in the impound, with Mater.'),
  A(O('Метр', 'Złomek', 'Mater'), 'Ти — Метр. Напиши про нову червону машину', 'Jesteś Złomkiem. Napisz o nowym czerwonym aucie', 'You are Mater. Write about the new red car', O('Сьогодні я бачив… Він швидкий, але… Я думаю, він…', 'Dziś widziałem… Jest szybki, ale… Myślę, że on…', 'Today I saw… He is fast, but… I think he…')))

L(9, [O('Суд Радіатор-Спрінгз.', 'Sąd Chłodnicy Górskiej.', 'The Radiator Springs court.'), O('Вирок: Маккуїн ремонтує дорогу.', 'Wyrok: Zygzak naprawia drogę.', 'The sentence: McQueen fixes the road.')],
  CH(O('Маккуїн сердитий. Що ти кажеш?', 'Zygzak jest zły. Co mówisz?', 'McQueen is angry. What do you say?'),
     X(O('Зроби швидко — і поїдемо.', 'Zrób to szybko — i pojedziemy.', 'Do it fast, then we go.'), O('Маккуїн: «Добре!»', 'Zygzak: „Dobrze!”', 'McQueen: “OK!”'), O('Ти сказав «зроби швидко». Маккуїн зробив швидко — і погано.', 'Powiedziałeś „zrób szybko”. Zygzak zrobił szybko — i źle.', 'You said “do it fast”. McQueen did it fast, and badly.')),
     X(O('Зроби добре.', 'Zrób to dobrze.', 'Do it well.'), O('Маккуїн зітхає.', 'Zygzak wzdycha.', 'McQueen sighs.'), O('Ти сказав «зроби добре». Маккуїн пам\'ятає.', 'Powiedziałeś „zrób dobrze”. Zygzak pamięta.', 'You said “do it well”. McQueen remembers.'))),
  O('Головна вулиця. Бессі чекає.', 'Główna ulica. Bessie czeka.', 'Main Street. Bessie is waiting.'),
  A(O('Док', 'Doc', 'Doc'), 'Ти — Док. Напиши вирок для Маккуїна', 'Jesteś Dokiem. Napisz wyrok dla Zygzaka', 'You are Doc. Write the sentence for McQueen', O('Маккуїн зламав… Він повинен… Коли дорога буде…', 'Zygzak zniszczył… Musi… Kiedy droga będzie…', 'McQueen broke… He must… When the road is…')))

L(10, [O('Головна вулиця. Бессі.', 'Główna ulica. Bessie.', 'Main Street. Bessie.'), O('Маккуїн працює дуже швидко. Дорога погана.', 'Zygzak pracuje bardzo szybko. Droga jest zła.', 'McQueen works very fast. The road is bad.')],
  CH(O('Док каже: «Знову!» Що ти робиш?', 'Doc mówi: „Jeszcze raz!” Co robisz?', 'Doc says: “Again!” What do you do?'),
     X(O('Допомагаю Маккуїну.', 'Pomagam Zygzakowi.', 'I help McQueen.'), O('Разом краще!', 'Razem lepiej!', 'Together it\'s better!'), O('Ти допомагав Маккуїну з дорогою.', 'Pomagałeś Zygzakowi z drogą.', 'You helped McQueen with the road.')),
     X(O('Кажу: «Повільно».', 'Mówię: „Powoli”.', 'I say: “Slowly.”'), O('Маккуїн починає знову — повільно.', 'Zygzak zaczyna od nowa — powoli.', 'McQueen starts again, slowly.'), O('Ти сказав «повільно». Тепер дорога гарна.', 'Powiedziałeś „powoli”. Teraz droga jest ładna.', 'You said “slowly”. Now the road is nice.'))),
  O('Звалище Метра. Ранок.', 'Złomowisko Złomka. Ranek.', 'Mater\'s junkyard. Morning.'),
  A(O('Маккуїн', 'Zygzak', 'McQueen'), 'Ти — Маккуїн. Напиши про роботу з Бессі', 'Jesteś Zygzakiem. Napisz o pracy z Bessie', 'You are McQueen. Write about working with Bessie', O('Бессі дуже… Я не люблю… Але сьогодні…', 'Bessie jest bardzo… Nie lubię… Ale dziś…', 'Bessie is very… I don\'t like… But today…')))

L(11, [O('Звалище Метра.', 'Złomowisko Złomka.', 'Mater\'s junkyard.'), O('Метр сміється: «Привіт, друже!»', 'Złomek się śmieje: „Cześć, kolego!”', 'Mater laughs: “Hi, buddy!”')],
  CH(O('Метр питає: «Ти мій друг?»', 'Złomek pyta: „Jesteś moim przyjacielem?”', 'Mater asks: “Are you my friend?”'),
     X(O('Так!', 'Tak!', 'Yes!'), O('Метр дуже щасливий.', 'Złomek jest bardzo szczęśliwy.', 'Mater is very happy.'), O('Ти сказав Метру «так». Тепер ви друзі.', 'Powiedziałeś Złomkowi „tak”. Teraz jesteście przyjaciółmi.', 'You said “yes” to Mater. Now you are friends.')),
     X(O('Може. Покажи містечко!', 'Może. Pokaż miasteczko!', 'Maybe. Show me the town!'), O('Метр: «Їдемо!»', 'Złomek: „Jedziemy!”', 'Mater: “Let\'s go!”'), O('Метр показав тобі все містечко.', 'Złomek pokazał ci całe miasteczko.', 'Mater showed you the whole town.'))),
  O('Бос арки 2: Радіатор-Спрінгз.', 'Boss łuku 2: Chłodnica Górska.', 'Arc 2 boss: Radiator Springs.'),
  A(O('Метр', 'Złomek', 'Mater'), 'Ти — Метр. Розкажи про своїх друзів', 'Jesteś Złomkiem. Opowiedz o swoich przyjaciołach', 'You are Mater. Tell about your friends', O('Мій найкращий друг… Фло… Рамон…', 'Mój najlepszy przyjaciel… Flo… Ramone…', 'My best friend… Flo… Ramone…')))

L(12, [O('Бос арки 2.', 'Boss łuku 2.', 'Arc 2 boss.'), O('Містечко, суд, Бессі, Метр.', 'Miasteczko, sąd, Bessie, Złomek.', 'The town, the court, Bessie, Mater.')],
  CH(O('Мак дзвонить: «Де ви?» Що ти кажеш?', 'Maniek dzwoni: „Gdzie jesteście?” Co mówisz?', 'Mack calls: “Where are you?” What do you say?'),
     X(O('У Радіатор-Спрінгз. Усе добре.', 'W Chłodnicy Górskiej. Wszystko dobrze.', 'In Radiator Springs. All is well.'), O('Мак спокійний.', 'Maniek jest spokojny.', 'Mack is calm.'), O('Ти сказав Макові, що все добре.', 'Powiedziałeś Mańkowi, że wszystko dobrze.', 'You told Mack all is well.')),
     X(O('Приїжджай! Тут гарно.', 'Przyjeżdżaj! Tu jest ładnie.', 'Come! It\'s nice here.'), O('Мак сміється.', 'Maniek się śmieje.', 'Mack laughs.'), O('Ти запросив Мака в містечко.', 'Zaprosiłeś Mańka do miasteczka.', 'You invited Mack to the town.'))),
  O('Мотель «Затишний конус».', 'Motel „Przytulny Pachołek”.', 'The Cozy Cone Motel.'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Напиши Макові листа про містечко', 'Jesteś mechanikiem. Napisz do Mańka list o miasteczku', 'You are the mechanic. Write Mack a letter about the town', O('Привіт, Мак! Тут є… Мій новий друг… Ми скоро…', 'Cześć, Maniek! Tu jest… Mój nowy przyjaciel… Wkrótce…', 'Hi, Mack! Here there is… My new friend… We will soon…')))

L(13, [O('Мотель «Затишний конус».', 'Motel „Przytulny Pachołek”.', 'The Cozy Cone Motel.'), O('Кімната — це великий конус!', 'Pokój to duży pachołek!', 'The room is a big cone!')],
  CH(O('Саллі розповідає свою історію. Що ти питаєш?', 'Sally opowiada swoją historię. O co pytasz?', 'Sally tells her story. What do you ask?'),
     X(O('Чому ти тут?', 'Dlaczego tu jesteś?', 'Why are you here?'), O('Саллі: «Бо тут я щаслива».', 'Sally: „Bo tu jestem szczęśliwa”.', 'Sally: “Because I am happy here.”'), O('Саллі сказала тобі, що тут вона щаслива.', 'Sally powiedziała ci, że tu jest szczęśliwa.', 'Sally told you she is happy here.')),
     X(O('Ти любиш зірки?', 'Lubisz gwiazdy?', 'Do you like stars?'), O('Саллі: «Дуже!»', 'Sally: „Bardzo!”', 'Sally: “Very much!”'), O('Ви із Саллі дивилися на зірки.', 'Ty i Sally patrzyliście na gwiazdy.', 'You and Sally looked at the stars.'))),
  O('Кафе Фло. Ранок.', 'Kawiarnia Flo. Ranek.', 'Flo\'s café. Morning.'),
  A(O('Саллі', 'Sally', 'Sally'), 'Ти — Саллі. Напиши про своє життя', 'Jesteś Sally. Napisz o swoim życiu', 'You are Sally. Write about your life', O('Раніше я жила… Тепер я… Я люблю…', 'Kiedyś mieszkałam… Teraz… Lubię…', 'Before, I lived… Now I… I love…')))

L(14, [O('Кафе Фло. Пахне кавою.', 'Kawiarnia Flo. Pachnie kawą.', 'Flo\'s café. It smells of coffee.'), O('Сардж і Філмор сперечаються.', 'Sierżant i Fillmore się kłócą.', 'Sarge and Fillmore are arguing.')],
  CH(O('Фло питає: «Що ти будеш?»', 'Flo pyta: „Co dla ciebie?”', 'Flo asks: “What will you have?”'),
     X(O('Каву, будь ласка.', 'Kawę, proszę.', 'Coffee, please.'), O('Фло приносить каву.', 'Flo przynosi kawę.', 'Flo brings coffee.'), O('Фло пам\'ятає: ти п\'єш каву.', 'Flo pamięta: pijesz kawę.', 'Flo remembers: you drink coffee.')),
     X(O('Що ви порадите?', 'Co pani poleca?', 'What do you recommend?'), O('Фло усміхається й приносить торт.', 'Flo się uśmiecha i przynosi ciasto.', 'Flo smiles and brings a cake.'), O('Фло дала тобі торт. Добрий ранок!', 'Flo dała ci ciasto. Dobry ranek!', 'Flo gave you a cake. A good morning!'))),
  O('Ґрунтова траса за містом.', 'Szutrowy tor za miastem.', 'A dirt track outside town.'),
  A(O('Фло', 'Flo', 'Flo'), 'Ти — Фло. Напиши меню свого кафе', 'Jesteś Flo. Napisz menu swojej kawiarni', 'You are Flo. Write the menu for your café', O('У нас є… Найкраще — це… Ціна…', 'Mamy… Najlepsze jest… Cena…', 'We have… The best is… The price…')))

L(15, [O('Ґрунтова траса.', 'Szutrowy tor.', 'The dirt track.'), O('Док і Маккуїн. Угода: якщо Маккуїн виграє — він вільний.', 'Doc i Zygzak. Umowa: jeśli Zygzak wygra — jest wolny.', 'Doc and McQueen. The deal: if McQueen wins, he is free.')],
  CH(O('Маккуїн падає на повороті. Що ти кажеш?', 'Zygzak wypada na zakręcie. Co mówisz?', 'McQueen crashes on the turn. What do you say?'),
     X(O('Слухай Дока!', 'Słuchaj Doca!', 'Listen to Doc!'), O('Док майже усміхається.', 'Doc prawie się uśmiecha.', 'Doc almost smiles.'), O('Ти сказав Маккуїну слухати Дока.', 'Powiedziałeś Zygzakowi, żeby słuchał Doca.', 'You told McQueen to listen to Doc.')),
     X(O('Ти в порядку?', 'Wszystko w porządku?', 'Are you OK?'), O('Маккуїн: «Так… Брудно, але так».', 'Zygzak: „Tak… Brudno, ale tak”.', 'McQueen: “Yes… Dirty, but yes.”'), O('Ти спитав Маккуїна, чи він у порядку. Він оцінив.', 'Zapytałeś Zygzaka, czy wszystko w porządku. Docenił to.', 'You asked McQueen if he was OK. He liked that.'))),
  O('Поле з тракторами. Ніч.', 'Pole z traktorami. Noc.', 'A field with tractors. Night.'),
  A(O('Док', 'Doc', 'Doc'), 'Ти — Док. Напиши урок про поворот', 'Jesteś Dokiem. Napisz lekcję o zakręcie', 'You are Doc. Write a lesson about the turn', O('На повороті треба… Не… Їдь ліворуч, щоб…', 'Na zakręcie trzeba… Nie… Jedź w lewo, żeby…', 'On the turn you must… Don\'t… Turn left to…')))

L(16, [O('Поле з тракторами. Ніч.', 'Pole z traktorami. Noc.', 'A field with tractors. Night.'), O('Метр: «Дивись!» Бі-біп!', 'Złomek: „Patrz!” Bi-bip!', 'Mater: “Watch!” Beep-beep!')],
  CH(O('Метр дає тобі гудок. Що ти робиш?', 'Złomek daje ci klakson. Co robisz?', 'Mater gives you the horn. What do you do?'),
     X(O('Бі-біп!', 'Bi-bip!', 'Beep-beep!'), O('Трактор падає. Ви смієтеся!', 'Traktor się przewraca. Śmiejecie się!', 'The tractor falls over. You laugh!'), O('Ти перекинув трактор гудком. Метр досі сміється.', 'Przewróciłeś traktor klaksonem. Złomek wciąż się śmieje.', 'You tipped a tractor with the horn. Mater is still laughing.')),
     X(O('Ні, там Френк!', 'Nie, tam jest Frank!', 'No, Frank is there!'), O('Френк! Тікаємо!', 'Frank! Uciekamy!', 'Frank! Run!'), O('Ти побачив Френка першим. Ви встигли втекти.', 'Pierwszy zobaczyłeś Franka. Zdążyliście uciec.', 'You saw Frank first. You got away in time.'))),
  O('Головна вулиця. Нова дорога.', 'Główna ulica. Nowa droga.', 'Main Street. The new road.'),
  A(O('Метр', 'Złomek', 'Mater'), 'Ти — Метр. Напиши про ніч із тракторами', 'Jesteś Złomkiem. Napisz o nocy z traktorami', 'You are Mater. Write about the night with the tractors', O('Уночі ми… Маккуїн… А потім Френк…', 'W nocy… Zygzak… A potem Frank…', 'At night we… McQueen… And then Frank…')))

L(17, [O('Головна вулиця.', 'Główna ulica.', 'Main Street.'), O('Нова дорога — гладка й чорна.', 'Nowa droga — gładka i czarna.', 'The new road is smooth and black.')],
  CH(O('Містечко дивиться. Що ти кажеш Маккуїну?', 'Miasteczko patrzy. Co mówisz Zygzakowi?', 'The town is watching. What do you say to McQueen?'),
     X(O('Чудова робота!', 'Świetna robota!', 'Great work!'), O('Маккуїн гордий.', 'Zygzak jest dumny.', 'McQueen is proud.'), O('Ти сказав «чудова робота». Маккуїн гордий.', 'Powiedziałeś „świetna robota”. Zygzak jest dumny.', 'You said “great work”. McQueen is proud.')),
     X(O('Подивись — усі щасливі.', 'Popatrz — wszyscy są szczęśliwi.', 'Look, everyone is happy.'), O('Маккуїн дивиться на друзів.', 'Zygzak patrzy na przyjaciół.', 'McQueen looks at his friends.'), O('Ти показав Маккуїну щасливе містечко.', 'Pokazałeś Zygzakowi szczęśliwe miasteczko.', 'You showed McQueen the happy town.'))),
  O('Бос арки 3: друзі містечка.', 'Boss łuku 3: przyjaciele z miasteczka.', 'Arc 3 boss: the town\'s friends.'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Напиши про нову дорогу', 'Jesteś mechanikiem. Napisz o nowej drodze', 'You are the mechanic. Write about the new road', O('Нова дорога… Маккуїн працював… Тепер містечко…', 'Nowa droga… Zygzak pracował… Teraz miasteczko…', 'The new road… McQueen worked… Now the town…')))

L(18, [O('Бос арки 3.', 'Boss łuku 3.', 'Arc 3 boss.'), O('Саллі, Фло, Док, Метр, нова дорога.', 'Sally, Flo, Doc, Złomek, nowa droga.', 'Sally, Flo, Doc, Mater, the new road.')],
  CH(O('Хто твій улюблений друг у містечку?', 'Kto jest twoim ulubionym przyjacielem w miasteczku?', 'Who is your favourite friend in town?'),
     X(O('Метр!', 'Złomek!', 'Mater!'), O('Метр: «Ура!»', 'Złomek: „Hura!”', 'Mater: “Hooray!”'), O('Ти обрав Метра. Він розповідає про це всім.', 'Wybrałeś Złomka. Opowiada o tym wszystkim.', 'You chose Mater. He tells everyone.')),
     X(O('Саллі!', 'Sally!', 'Sally!'), O('Саллі усміхається.', 'Sally się uśmiecha.', 'Sally smiles.'), O('Ти обрав Саллі. Вона усміхнулася.', 'Wybrałeś Sally. Uśmiechnęła się.', 'You chose Sally. She smiled.'))),
  O('Гараж Дока. Таємниця.', 'Garaż Doca. Tajemnica.', 'Doc\'s garage. A secret.'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Опиши своїх друзів у містечку', 'Jesteś mechanikiem. Opisz swoich przyjaciół w miasteczku', 'You are the mechanic. Describe your friends in town', O('Саллі — … Метр — … Док — …', 'Sally jest… Złomek jest… Doc jest…', 'Sally is… Mater is… Doc is…')))

L(19, [O('Гараж Дока. Темно.', 'Garaż Doca. Ciemno.', 'Doc\'s garage. It\'s dark.'), O('На полиці — три кубки!', 'Na półce — trzy puchary!', 'On the shelf: three trophies!')],
  CH(O('Док повертається. Що ти кажеш?', 'Doc wraca. Co mówisz?', 'Doc comes back. What do you say?'),
     X(O('Вибачте. Я нікому не скажу.', 'Przepraszam. Nikomu nie powiem.', 'Sorry. I won\'t tell anyone.'), O('Док киває.', 'Doc kiwa głową.', 'Doc nods.'), O('Ти обіцяв Доку мовчати. Він тобі довіряє.', 'Obiecałeś Docowi milczeć. Ufa ci.', 'You promised Doc to stay quiet. He trusts you.')),
     X(O('Ви були чемпіоном?!', 'Był pan mistrzem?!', 'You were a champion?!'), O('Док мовчить. Потім: «Давно».', 'Doc milczy. Potem: „Dawno temu”.', 'Doc is silent. Then: “Long ago.”'), O('Ти дізнався секрет Дока: він був чемпіоном.', 'Poznałeś sekret Doca: był mistrzem.', 'You learned Doc\'s secret: he was a champion.'))),
  O('Обід у Фло. Новини.', 'Obiad u Flo. Wiadomości.', 'Lunch at Flo\'s. News.'),
  A(O('Док', 'Doc', 'Doc'), 'Ти — Док. Напиши про свої кубки', 'Jesteś Dokiem. Napisz o swoich pucharach', 'You are Doc. Write about your trophies', O('Колись я був… Потім була аварія… Тепер я…', 'Kiedyś byłem… Potem był wypadek… Teraz…', 'Once I was… Then there was a crash… Now I…')))

L(20, [O('Кафе Фло. Обід.', 'Kawiarnia Flo. Obiad.', 'Flo\'s café. Lunch.'), O('Усі говорять про гонку в Каліфорнії.', 'Wszyscy mówią o wyścigu w Kalifornii.', 'Everyone is talking about the race in California.')],
  CH(O('Фло питає: «Ти поїдеш?»', 'Flo pyta: „Pojedziesz?”', 'Flo asks: “Will you go?”'),
     X(O('Так, але повернуся.', 'Tak, ale wrócę.', 'Yes, but I\'ll come back.'), O('Фло: «Обіцяєш?»', 'Flo: „Obiecujesz?”', 'Flo: “Promise?”'), O('Ти обіцяв Фло повернутися.', 'Obiecałeś Flo, że wrócisz.', 'You promised Flo you will come back.')),
     X(O('Не знаю. Тут мені добре.', 'Nie wiem. Tu mi dobrze.', 'I don\'t know. I like it here.'), O('Фло обіймає тебе.', 'Flo cię przytula.', 'Flo hugs you.'), O('Ти сказав Фло, що тобі тут добре.', 'Powiedziałeś Flo, że dobrze ci tutaj.', 'You told Flo you like it here.'))),
  O('Шинна крамниця Луїджі.', 'Sklep z oponami Luigiego.', 'Luigi\'s tyre shop.'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Напиши про свій обід у Фло', 'Jesteś mechanikiem. Napisz o swoim obiedzie u Flo', 'You are the mechanic. Write about your lunch at Flo\'s', O('Я їв… Мої друзі… Ми говорили про…', 'Jadłem… Moi przyjaciele… Rozmawialiśmy o…', 'I ate… My friends… We talked about…')))

L(21, [O('Крамниця Луїджі. Багато шин.', 'Sklep Luigiego. Dużo opon.', 'Luigi\'s shop. Lots of tyres.'), O('Луїджі: «Найкращі шини в Італії — і тут!»', 'Luigi: „Najlepsze opony we Włoszech — i tutaj!”', 'Luigi: “The best tyres in Italy, and here!”')],
  CH(O('Які шини ти береш?', 'Jakie opony bierzesz?', 'Which tyres do you take?'),
     X(O('Чорні — для гонки.', 'Czarne — na wyścig.', 'Black ones, for racing.'), O('Гвідо міняє шини за секунду!', 'Guido zmienia opony w sekundę!', 'Guido changes the tyres in a second!'), O('Гвідо поміняв твої шини за секунду.', 'Guido zmienił twoje opony w sekundę.', 'Guido changed your tyres in a second.')),
     X(O('Білі — гарні!', 'Białe — ładne!', 'White ones. They\'re pretty!'), O('Луїджі обіймає тебе.', 'Luigi cię przytula.', 'Luigi hugs you.'), O('Луїджі любить твій вибір шин.', 'Luigi uwielbia twój wybór opon.', 'Luigi loves your choice of tyres.'))),
  O('Гори біля містечка.', 'Góry koło miasteczka.', 'The mountains near the town.'),
  A(O('Луїджі', 'Luigi', 'Luigi'), 'Ти — Луїджі. Напиши рекламу своєї крамниці', 'Jesteś Luigim. Napisz reklamę swojego sklepu', 'You are Luigi. Write an ad for your shop', O('Приходьте до… У нас є… Гвідо може…', 'Przyjdźcie do… Mamy… Guido potrafi…', 'Come to… We have… Guido can…')))

L(22, [O('Гірська дорога.', 'Górska droga.', 'A mountain road.'), O('Саллі й Маккуїн їдуть нагору.', 'Sally i Zygzak jadą w górę.', 'Sally and McQueen drive up.')],
  CH(O('Ти маєш камеру. Що ти фотографуєш?', 'Masz aparat. Co fotografujesz?', 'You have a camera. What do you photograph?'),
     X(O('Саллі й Маккуїна.', 'Sally i Zygzaka.', 'Sally and McQueen.'), O('Найкраще фото поїздки!', 'Najlepsze zdjęcie wycieczki!', 'The best photo of the trip!'), O('Твоє фото Саллі й Маккуїна висить у кафе Фло.', 'Twoje zdjęcie Sally i Zygzaka wisi w kawiarni Flo.', 'Your photo of Sally and McQueen hangs in Flo\'s café.')),
     X(O('Гори й небо.', 'Góry i niebo.', 'The mountains and the sky.'), O('Дуже гарно!', 'Bardzo ładnie!', 'Very beautiful!'), O('Твоє фото гір — у кімнаті Саллі.', 'Twoje zdjęcie gór jest w pokoju Sally.', 'Your mountain photo is in Sally\'s room.'))),
  O('Старий готель «Віл Вел».', 'Stary hotel „Wheel Well”.', 'The old Wheel Well hotel.'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Опиши своє фото', 'Jesteś mechanikiem. Opisz swoje zdjęcie', 'You are the mechanic. Describe your photo', O('На фото… Небо… Вони…', 'Na zdjęciu… Niebo… Oni…', 'In the photo… The sky… They…')))

L(23, [O('Старий готель. Захід сонця.', 'Stary hotel. Zachód słońca.', 'The old hotel. Sunset.'), O('Унизу — велике шосе. Ніхто не їде в містечко.', 'W dole — duża autostrada. Nikt nie jedzie do miasteczka.', 'Below: the big interstate. Nobody drives to the town.')],
  CH(O('Саллі сумна. Що ти кажеш?', 'Sally jest smutna. Co mówisz?', 'Sally is sad. What do you say?'),
     X(O('Люди повернуться.', 'Ludzie wrócą.', 'People will come back.'), O('Саллі: «Може, ти правий».', 'Sally: „Może masz rację”.', 'Sally: “Maybe you\'re right.”'), O('Ти сказав Саллі, що люди повернуться.', 'Powiedziałeś Sally, że ludzie wrócą.', 'You told Sally people will come back.')),
     X(O('Напишу статтю про містечко!', 'Napiszę artykuł o miasteczku!', 'I\'ll write an article about the town!'), O('Саллі: «Справді?»', 'Sally: „Naprawdę?”', 'Sally: “Really?”'), O('Ти обіцяв статтю про Радіатор-Спрінгз.', 'Obiecałeś artykuł o Chłodnicy Górskiej.', 'You promised an article about Radiator Springs.'))),
  O('Бос арки 4: таємниці містечка.', 'Boss łuku 4: tajemnice miasteczka.', 'Arc 4 boss: the town\'s secrets.'),
  A(O('Саллі', 'Sally', 'Sally'), 'Ти — Саллі. Розкажи про Трасу 66', 'Jesteś Sally. Opowiedz o Drodze 66', 'You are Sally. Tell about Route 66', O('Раніше тут було… Люди їздили… Потім…', 'Kiedyś było tu… Ludzie jeździli… Potem…', 'Before, there were… People drove… Then…')))

L(24, [O('Бос арки 4.', 'Boss łuku 4.', 'Arc 4 boss.'), O('Док, кубки, Луїджі, Саллі, Траса 66.', 'Doc, puchary, Luigi, Sally, Droga 66.', 'Doc, the trophies, Luigi, Sally, Route 66.')],
  CH(O('Яку назву має твоя стаття?', 'Jaki tytuł ma twój artykuł?', 'What is the title of your article?'),
     X(O('«Містечко на Трасі 66».', '„Miasteczko na Drodze 66”.', '“A Town on Route 66.”'), O('Редактор: «Добре!»', 'Redaktor: „Dobrze!”', 'The editor: “Good!”'), O('Твоя стаття «Містечко на Трасі 66» прийнята!', 'Twój artykuł „Miasteczko na Drodze 66” przyjęty!', 'Your article “A Town on Route 66” is accepted!')),
     X(O('«Мої нові друзі».', '„Moi nowi przyjaciele”.', '“My New Friends.”'), O('Метр плаче від щастя.', 'Złomek płacze ze szczęścia.', 'Mater cries with happiness.'), O('Твоя стаття «Мої нові друзі» прийнята!', 'Twój artykuł „Moi nowi przyjaciele” przyjęty!', 'Your article “My New Friends” is accepted!'))),
  O('Ґрунтова траса вночі. Док їде!', 'Szutrowy tor w nocy. Doc jedzie!', 'The dirt track at night. Doc is driving!'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Напиши початок своєї статті', 'Jesteś mechanikiem. Napisz początek swojego artykułu', 'You are the mechanic. Write the start of your article', O('Радіатор-Спрінгз — це… Тут живуть… Приїжджайте, бо…', 'Chłodnica Górska to… Tu mieszkają… Przyjeżdżajcie, bo…', 'Radiator Springs is… Here live… Come, because…')))

L(25, [O('Траса вночі. Місяць.', 'Tor w nocy. Księżyc.', 'The track at night. The moon.'), O('Док їде дуже швидко! Він — чемпіон.', 'Doc jedzie bardzo szybko! Jest mistrzem.', 'Doc drives very fast! He is a champion.')],
  CH(O('Док бачить тебе. Що ти кажеш?', 'Doc cię widzi. Co mówisz?', 'Doc sees you. What do you say?'),
     X(O('Ви досі найкращий!', 'Wciąż jest pan najlepszy!', 'You are still the best!'), O('Док мовчить, але усміхається.', 'Doc milczy, ale się uśmiecha.', 'Doc is silent, but smiles.'), O('Ти сказав Доку, що він найкращий. Він усміхнувся.', 'Powiedziałeś Docowi, że jest najlepszy. Uśmiechnął się.', 'You told Doc he is the best. He smiled.')),
     X(O('Чому ви не гонщик тепер?', 'Dlaczego już pan nie jeździ?', 'Why aren\'t you a racer now?'), O('Док розповідає про аварію.', 'Doc opowiada o wypadku.', 'Doc tells about the crash.'), O('Док розповів тобі правду про аварію.', 'Doc powiedział ci prawdę o wypadku.', 'Doc told you the truth about the crash.'))),
  O('Нова головна вулиця.', 'Nowa główna ulica.', 'The new Main Street.'),
  A(O('Док', 'Doc', 'Doc'), 'Ти — Док. Розкажи про свою аварію', 'Jesteś Dokiem. Opowiedz o swoim wypadku', 'You are Doc. Tell about your crash', O('Це був… Після аварії… Ніхто не…', 'To był… Po wypadku… Nikt nie…', 'It was… After the crash… Nobody…')))

L(26, [O('Нова головна вулиця. Ніч роботи.', 'Nowa główna ulica. Noc pracy.', 'The new Main Street. A night of work.'), O('Дорога готова! Усі щасливі.', 'Droga gotowa! Wszyscy są szczęśliwi.', 'The road is ready! Everyone is happy.')],
  CH(O('Маккуїн питає: «Що зробимо сьогодні?»', 'Zygzak pyta: „Co zrobimy dziś wieczorem?”', 'McQueen asks: “What shall we do tonight?”'),
     X(O('Неонова ніч!', 'Neonowa noc!', 'A neon night!'), O('Усі: «Так!»', 'Wszyscy: „Tak!”', 'Everyone: “Yes!”'), O('Неонова ніч — твоя ідея!', 'Neonowa noc to twój pomysł!', 'The neon night was your idea!')),
     X(O('Шопінг для Маккуїна!', 'Zakupy dla Zygzaka!', 'Shopping for McQueen!'), O('Рамон: «Нова фарба!»', 'Ramone: „Nowy lakier!”', 'Ramone: “A new paint job!”'), O('Шопінг для Маккуїна — твоя ідея!', 'Zakupy dla Zygzaka to twój pomysł!', 'Shopping for McQueen was your idea!'))),
  O('Головна вулиця вночі. Неон.', 'Główna ulica nocą. Neon.', 'Main Street at night. Neon.'),
  A(O('Рамон', 'Ramone', 'Ramone'), 'Ти — Рамон. Напиши про нову фарбу для Маккуїна', 'Jesteś Ramonem. Napisz o nowym lakierze dla Zygzaka', 'You are Ramone. Write about McQueen\'s new paint job', O('Маккуїн червоний, але… Я фарбую… Тепер він…', 'Zygzak jest czerwony, ale… Maluję… Teraz on…', 'McQueen is red, but… I paint… Now he…')))

L(27, [O('Неонова ніч.', 'Neonowa noc.', 'The neon night.'), O('Вогні, музика. Саллі й Маккуїн їдуть поруч.', 'Światła, muzyka. Sally i Zygzak jadą obok siebie.', 'Lights, music. Sally and McQueen drive side by side.')],
  CH(O('Метр кличе тебе танцювати. Що ти робиш?', 'Złomek zaprasza cię do tańca. Co robisz?', 'Mater asks you to dance. What do you do?'),
     X(O('Танцюю!', 'Tańczę!', 'I dance!'), O('Метр танцює дуже погано — і дуже весело.', 'Złomek tańczy bardzo źle — i bardzo wesoło.', 'Mater dances very badly, and very happily.'), O('Ти танцював із Метром у неоновому світлі.', 'Tańczyłeś ze Złomkiem w świetle neonów.', 'You danced with Mater in the neon light.')),
     X(O('Фотографую друзів.', 'Fotografuję przyjaciół.', 'I take photos of my friends.'), O('Найкраща ніч!', 'Najlepsza noc!', 'The best night!'), O('Твої фото неонової ночі — у кожного вдома.', 'Twoje zdjęcia z neonowej nocy są w każdym domu.', 'Your neon night photos are in every home.'))),
  O('Головна вулиця. Репортери!', 'Główna ulica. Reporterzy!', 'Main Street. Reporters!'),
  A(O('Мак', 'Maniek', 'Mack'), 'Ти — Мак. Напиши про Маккуїна й Саллі', 'Jesteś Mańkiem. Napisz o Zygzaku i Sally', 'You are Mack. Write about McQueen and Sally', O('Наш хлопець… Саллі… Я думаю, він…', 'Nasz chłopak… Sally… Myślę, że on…', 'Our boy… Sally… I think he…')))

L(28, [O('Головна вулиця. Камери й репортери.', 'Główna ulica. Kamery i reporterzy.', 'Main Street. Cameras and reporters.'), O('Вони знайшли Маккуїна!', 'Znaleźli Zygzaka!', 'They found McQueen!')],
  CH(O('Хто подзвонив репортерам? Що ти думаєш?', 'Kto zadzwonił do reporterów? Co myślisz?', 'Who called the reporters? What do you think?'),
     X(O('Док.', 'Doc.', 'Doc.'), O('Док дивиться вниз.', 'Doc patrzy w dół.', 'Doc looks down.'), O('Ти вгадав: подзвонив Док. Він знає, що це помилка.', 'Zgadłeś: zadzwonił Doc. Wie, że to był błąd.', 'You guessed right: Doc called. He knows it was a mistake.')),
     X(O('Не знаю. Але Саллі сумна.', 'Nie wiem. Ale Sally jest smutna.', 'I don\'t know. But Sally is sad.'), O('Ти стоїш поруч із Саллі.', 'Stoisz obok Sally.', 'You stand next to Sally.'), O('Ти був поруч із Саллі, коли Маккуїн поїхав.', 'Byłeś przy Sally, kiedy Zygzak odjechał.', 'You were with Sally when McQueen left.'))),
  O('Трейлер Мака. Дорога в Каліфорнію.', 'Przyczepa Mańka. Droga do Kalifornii.', 'Mack\'s trailer. The road to California.'),
  A(O('Саллі', 'Sally', 'Sally'), 'Ти — Саллі. Напиши, що ти відчуваєш', 'Jesteś Sally. Napisz, co czujesz', 'You are Sally. Write how you feel', O('Маккуїн поїхав… Я сумна, бо… Але я сподіваюся…', 'Zygzak odjechał… Jestem smutna, bo… Ale mam nadzieję…', 'McQueen left… I am sad because… But I hope…')))

L(29, [O('Трейлер Мака. Шосе.', 'Przyczepa Mańka. Autostrada.', 'Mack\'s trailer. The highway.'), O('Маккуїн мовчить. Він думає про містечко.', 'Zygzak milczy. Myśli o miasteczku.', 'McQueen is quiet. He is thinking about the town.')],
  CH(O('Агент говорить про Dinoco. Маккуїн не слухає. Що ти кажеш?', 'Agent mówi o Dinoco. Zygzak nie słucha. Co mówisz?', 'The agent talks about Dinoco. McQueen isn\'t listening. What do you say?'),
     X(O('Ти сумуєш за друзями?', 'Tęsknisz za przyjaciółmi?', 'Do you miss your friends?'), O('Маккуїн: «Так».', 'Zygzak: „Tak”.', 'McQueen: “Yes.”'), O('Маккуїн сказав тобі, що сумує за друзями.', 'Zygzak powiedział ci, że tęskni za przyjaciółmi.', 'McQueen told you he misses his friends.')),
     X(O('Виграй для них.', 'Wygraj dla nich.', 'Win for them.'), O('Маккуїн киває.', 'Zygzak kiwa głową.', 'McQueen nods.'), O('Ти сказав: «Виграй для них». Маккуїн киває.', 'Powiedziałeś: „Wygraj dla nich”. Zygzak kiwa głową.', 'You said: “Win for them.” McQueen nods.'))),
  O('Бос арки 5: нова дорога, старі друзі.', 'Boss łuku 5: nowa droga, starzy przyjaciele.', 'Arc 5 boss: new road, old friends.'),
  A(O('Маккуїн', 'Zygzak', 'McQueen'), 'Ти — Маккуїн. Напиши листа друзям у Радіатор-Спрінгз', 'Jesteś Zygzakiem. Napisz list do przyjaciół w Chłodnicy Górskiej', 'You are McQueen. Write a letter to your friends in Radiator Springs', O('Дорогі друзі! Я… Я сумую за… Дякую за…', 'Drodzy przyjaciele! Ja… Tęsknię za… Dziękuję za…', 'Dear friends, I… I miss… Thank you for…')))

L(30, [O('Бос арки 5.', 'Boss łuku 5.', 'Arc 5 boss.'), O('Минуле Дока, нова дорога, неон, прощання.', 'Przeszłość Doca, nowa droga, neony, pożegnanie.', 'Doc\'s past, the new road, the neon, the goodbye.')],
  CH(O('Що ти береш у Каліфорнію на згадку?', 'Co bierzesz do Kalifornii na pamiątkę?', 'What do you take to California as a souvenir?'),
     X(O('Фото друзів.', 'Zdjęcie przyjaciół.', 'A photo of my friends.'), O('Фото в кишені.', 'Zdjęcie w kieszeni.', 'The photo is in your pocket.'), O('Фото друзів завжди з тобою.', 'Zdjęcie przyjaciół jest zawsze z tobą.', 'The photo of your friends is always with you.')),
     X(O('Шину від Луїджі.', 'Oponę od Luigiego.', 'A tyre from Luigi.'), O('Луїджі плаче: «Bellissimo!»', 'Luigi płacze: „Bellissimo!”', 'Luigi cries: “Bellissimo!”'), O('Шина від Луїджі їде з вами в Каліфорнію.', 'Opona od Luigiego jedzie z wami do Kalifornii.', 'Luigi\'s tyre is going to California with you.'))),
  O('Великий стадіон у Каліфорнії.', 'Wielki stadion w Kalifornii.', 'The big stadium in California.'),
  A(O('ти', 'ty', 'you'), 'Ти — механік. Напиши, що ти пам\'ятаєш про містечко', 'Jesteś mechanikiem. Napisz, co pamiętasz o miasteczku', 'You are the mechanic. Write what you remember about the town', O('Я пам\'ятаю… Найкращий день був… Я хочу повернутися, бо…', 'Pamiętam… Najlepszy dzień był… Chcę wrócić, bo…', 'I remember… The best day was… I want to go back because…')))

L(31, [O('Величезний стадіон. Тисячі фанатів.', 'Ogromny stadion. Tysiące kibiców.', 'A huge stadium. Thousands of fans.'), O('Король, Чік і Маккуїн на старті.', 'King, Chick i Zygzak na starcie.', 'The King, Chick and McQueen at the start.')],
  CH(O('Тебе просять коментувати по радіо. Що ти кажеш першим?', 'Proszą cię o komentarz w radiu. Co mówisz najpierw?', 'You are asked to commentate on the radio. What do you say first?'),
     X(O('Привіт, Радіатор-Спрінгз!', 'Cześć, Chłodnico Górska!', 'Hello, Radiator Springs!'), O('У містечку всі кричать!', 'W miasteczku wszyscy krzyczą!', 'Everyone in the town shouts!'), O('Твоє «Привіт, Радіатор-Спрінгз!» почуло все містечко.', 'Twoje „Cześć, Chłodnico Górska!” usłyszało całe miasteczko.', 'The whole town heard your “Hello, Radiator Springs!”')),
     X(O('Сьогодні важливий день!', 'Dziś jest ważny dzień!', 'Today is an important day!'), O('Натовп аплодує.', 'Tłum klaszcze.', 'The crowd applauds.'), O('Натовп аплодував твоєму коментарю.', 'Tłum oklaskiwał twój komentarz.', 'The crowd applauded your commentary.'))),
  O('Бокс Маккуїна. Поганий старт…', 'Boks Zygzaka. Zły start…', 'McQueen\'s pit. A bad start…'),
  A(O('ти', 'ty', 'you'), 'Ти — коментатор. Опиши старт гонки', 'Jesteś komentatorem. Opisz start wyścigu', 'You are the commentator. Describe the start of the race', O('Машини на старті… Маккуїн… Король…', 'Auta na starcie… Zygzak… King…', 'The cars are at the start… McQueen… The King…')))

L(32, [O('Бокс Маккуїна.', 'Boks Zygzaka.', 'McQueen\'s pit.'), O('Поганий старт. Маккуїн останній.', 'Zły start. Zygzak jest ostatni.', 'A bad start. McQueen is last.')],
  CH(O('Раптом — Док і друзі в боксі! Що ти робиш?', 'Nagle — Doc i przyjaciele w boksie! Co robisz?', 'Suddenly, Doc and the friends are in the pit! What do you do?'),
     X(O('Беру ключ і допомагаю Гвідо.', 'Biorę klucz i pomagam Guido.', 'I grab a wrench and help Guido.'), O('Найшвидший піт-стоп в історії!', 'Najszybszy pit stop w historii!', 'The fastest pit stop in history!'), O('Ти допоміг Гвідо з найшвидшим піт-стопом!', 'Pomogłeś Guido w najszybszym pit stopie!', 'You helped Guido with the fastest pit stop!')),
     X(O('Кричу в радіо: «Друзі тут!»', 'Krzyczę do radia: „Przyjaciele są tutaj!”', 'I shout on the radio: “The friends are here!”'), O('Маккуїн їде швидше!', 'Zygzak jedzie szybciej!', 'McQueen drives faster!'), O('Твій крик дав Маккуїну сили.', 'Twój krzyk dodał Zygzakowi sił.', 'Your shout gave McQueen strength.'))),
  O('Трибуни. Останнє коло.', 'Trybuny. Ostatnie okrążenie.', 'The stands. The last lap.'),
  A(O('Гвідо', 'Guido', 'Guido'), 'Ти — Гвідо. Напиши про найшвидший піт-стоп', 'Jesteś Guido. Napisz o najszybszym pit stopie', 'You are Guido. Write about the fastest pit stop', O('Маккуїн приїхав… Я взяв… Одна секунда!', 'Zygzak przyjechał… Wziąłem… Jedna sekunda!', 'McQueen came in… I took… One second!')))

L(33, [O('Трибуни. Останнє коло.', 'Trybuny. Ostatnie okrążenie.', 'The stands. The last lap.'), O('Чік штовхає Короля. Король розбитий.', 'Chick popycha Kinga. King jest rozbity.', 'Chick pushes the King. The King crashes.')],
  CH(O('Маккуїн зупиняється перед фінішем. Що ти кажеш у радіо?', 'Zygzak zatrzymuje się przed metą. Co mówisz w radiu?', 'McQueen stops before the finish. What do you say on the radio?'),
     X(O('Він допомагає Королю!', 'On pomaga Kingowi!', 'He is helping the King!'), O('Стадіон встає.', 'Stadion wstaje.', 'The stadium stands up.'), O('Твій коментар про Маккуїна і Короля бачила вся країна.', 'Twój komentarz o Zygzaku i Kingu widział cały kraj.', 'The whole country saw your commentary about McQueen and the King.')),
     X(O('Це справжній переможець.', 'To prawdziwy zwycięzca.', 'That is a real winner.'), O('Натовп кричить: «Маккуїн!»', 'Tłum krzyczy: „Zygzak!”', 'The crowd shouts: “McQueen!”'), O('Ти назвав Маккуїна справжнім переможцем.', 'Nazwałeś Zygzaka prawdziwym zwycięzcą.', 'You called McQueen a real winner.'))),
  O('Радіатор-Спрінгз після гонки.', 'Chłodnica Górska po wyścigu.', 'Radiator Springs after the race.'),
  A(O('Король', 'King', 'the King'), 'Ти — Король. Подякуй Маккуїну', 'Jesteś Kingiem. Podziękuj Zygzakowi', 'You are the King. Thank McQueen', O('Маккуїне, ти міг… Але ти… Ти справжній…', 'Zygzak, mogłeś… Ale ty… Jesteś prawdziwym…', 'McQueen, you could have… But you… You are a real…')))

L(34, [O('Радіатор-Спрінгз. Усі вдома.', 'Chłodnica Górska. Wszyscy w domu.', 'Radiator Springs. Everyone is home.'), O('Маккуїн сказав «ні» Dinoco.', 'Zygzak powiedział „nie” Dinoco.', 'McQueen said “no” to Dinoco.')],
  CH(O('Маккуїн питає: «Я правильно зробив?»', 'Zygzak pyta: „Dobrze zrobiłem?”', 'McQueen asks: “Did I do the right thing?”'),
     X(O('Так. Друзі важливіші.', 'Tak. Przyjaciele są ważniejsi.', 'Yes. Friends are more important.'), O('Маккуїн усміхається.', 'Zygzak się uśmiecha.', 'McQueen smiles.'), O('Ти сказав, що друзі важливіші.', 'Powiedziałeś, że przyjaciele są ważniejsi.', 'You said friends are more important.')),
     X(O('Так. І Rust-eze щасливі!', 'Tak. I Rust-eze są szczęśliwi!', 'Yes. And Rust-eze are happy!'), O('Маккуїн сміється.', 'Zygzak się śmieje.', 'McQueen laughs.'), O('Ти нагадав, що Rust-eze — теж друзі.', 'Przypomniałeś, że Rust-eze to też przyjaciele.', 'You reminded him Rust-eze are friends too.'))),
  O('Бос арки 6: велика гонка.', 'Boss łuku 6: wielki wyścig.', 'Arc 6 boss: the big race.'),
  A(O('Метр', 'Złomek', 'Mater'), 'Ти — Метр. Напиши про повернення Маккуїна', 'Jesteś Złomkiem. Napisz o powrocie Zygzaka', 'You are Mater. Write about McQueen coming back', O('Мій друг повернувся! Ми… Тепер він…', 'Mój przyjaciel wrócił! My… Teraz on…', 'My friend is back! We… Now he…')))

L(35, [O('Бос арки 6.', 'Boss łuku 6.', 'Arc 6 boss.'), O('Стадіон, команда, фінал.', 'Stadion, drużyna, finał.', 'The stadium, the crew, the finale.')],
  CH(O('Найкращий момент сезону?', 'Najlepsza chwila sezonu?', 'The best moment of the season?'),
     X(O('Маккуїн допомагає Королю.', 'Zygzak pomaga Kingowi.', 'McQueen helps the King.'), O('Усі погоджуються.', 'Wszyscy się zgadzają.', 'Everyone agrees.'), O('Для тебе найкращий момент — Маккуїн і Король.', 'Dla ciebie najlepsza chwila to Zygzak i King.', 'For you, the best moment is McQueen and the King.')),
     X(O('Неонова ніч.', 'Neonowa noc.', 'The neon night.'), O('Саллі усміхається.', 'Sally się uśmiecha.', 'Sally smiles.'), O('Для тебе найкращий момент — неонова ніч.', 'Dla ciebie najlepsza chwila to neonowa noc.', 'For you, the best moment is the neon night.'))),
  O('Фінальний іспит.', 'Egzamin końcowy.', 'The final exam.'),
  A(O('ти', 'ty', 'you'), 'Ти — коментатор. Напиши про найкращий момент сезону', 'Jesteś komentatorem. Napisz o najlepszej chwili sezonu', 'You are the commentator. Write about the best moment of the season', O('Найкращий момент — це… Тому що… Я ніколи не забуду…', 'Najlepsza chwila to… Ponieważ… Nigdy nie zapomnę…', 'The best moment is… Because… I will never forget…')))

L(36, [O('Фінальний іспит.', 'Egzamin końcowy.', 'The final exam.'), O('Усі друзі на головній вулиці. Вони чекають твою історію.', 'Wszyscy przyjaciele na głównej ulicy. Czekają na twoją historię.', 'All your friends are on Main Street. They are waiting for your story.')],
  CH(O('Метр питає: «Ти залишишся?»', 'Złomek pyta: „Zostaniesz?”', 'Mater asks: “Will you stay?”'),
     X(O('Так! Тут мій дім.', 'Tak! Tu jest mój dom.', 'Yes! This is my home.'), O('Усі кричать: «Ура!»', 'Wszyscy krzyczą: „Hura!”', 'Everyone shouts: “Hooray!”'), O('Ти залишився в Радіатор-Спрінгз. Ка-чау!', 'Zostałeś w Chłodnicy Górskiej. Kaczau!', 'You stayed in Radiator Springs. Ka-chow!')),
     X(O('Я поїду — і повернуся!', 'Pojadę — i wrócę!', 'I\'ll go, and I\'ll come back!'), O('Метр: «Обіцяєш?»', 'Złomek: „Obiecujesz?”', 'Mater: “Promise?”'), O('Ти обіцяв повернутися. Метр чекає щодня.', 'Obiecałeś wrócić. Złomek czeka codziennie.', 'You promised to come back. Mater waits every day.'))),
  O('Кінець курсу. Ка-чау!', 'Koniec kursu. Kaczau!', 'The end of the course. Ka-chow!'),
  ('ти|ty|you', 'Ти — механік. Напиши (35+ слів) свою історію: від першого дня до Радіатор-Спрінгз.|Jesteś mechanikiem. Napisz (35+ słów) swoją historię: od pierwszego dnia do Chłodnicy Górskiej.|You are the mechanic. Write (35+ words) your story: from day one to Radiator Springs.', 'Спочатку я… Потім Маккуїн… Мої друзі… Тепер я…|Najpierw ja… Potem Zygzak… Moi przyjaciele… Teraz ja…|First I… Then McQueen… My friends… Now I…'))

INTERRO = {}
