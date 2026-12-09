# Kreatywne elementy Zwierzogród (A1–A2; rola: młody kadet, partner Judy). Krótkie zdania. "uk|pl|en".
THEME = 'std'
NAMES = [('Judy', 'Judy', 'Джуді', 'Judy'), ('Nick', 'Nick', 'Нік', 'Nick'), ('Chief Bogo', 'komendant Bogo', 'шеф Боґо', 'Bogo'), ('Bogo', 'Bogo', 'Боґо', 'Bogo'),
         ('Bellwether', 'Bellwether', 'Белвезер', 'Bellwether'), ('Lionheart', 'Lionheart', 'Левосердий', 'Lionheart'), ('Clawhauser', 'Pazurian', 'Когтеславський', 'Clawhauser'),
         ('Flash', 'Flash', 'Флеш', 'Flash'), ('Mr Big', 'pan Big', 'містер Біг', 'Mr Big'), ('Yax', 'Yax', 'Як', 'Yax'), ('Finnick', 'Finnick', 'Фіннік', 'Finnick'),
         ('Gideon', 'Gideon', 'Ґідеон', 'Gideon'), ('Mrs Otterton', 'pani Wydrzyńska', 'місіс Видренко', 'Mrs Otterton'), ('Duke', 'Duke', 'Дюк', 'Duke'), ('Gazelle', 'Gazella', 'Ґазель', 'Gazelle')]
CAST = ['Judy', 'Nick', 'Bogo', 'Bellwether', 'Clawhauser', 'Flash']
C = {}
def L(n, cold, ch, cliff, alt): C[n] = dict(cold=cold, ch=ch, cliff=cliff, alt=alt)
def O(uk, pl, en): return uk + '|' + pl + '|' + en
def A(who, uk, pl, en, tip, w=30): return (who, '%s (%d+ слів).|%s (%d+ słów).|%s (%d+ words).' % (uk, w, pl, w, en, w), tip)
def CH(q, a, b): return (q, [a, b])
def X(opt, fb, echo): return (opt, fb, echo)

L(1, [O('Ферма. Морква. Багато кроликів.', 'Farma. Marchewki. Dużo królików.', 'A farm. Carrots. Lots of rabbits.'), O('Одна маленька кролиця має велику мрію.', 'Jedna mała króliczka ma wielkie marzenie.', 'One small rabbit has a big dream.')],
  CH(O('Джуді показує плакат поліцейської академії. Що ти кажеш?', 'Judy pokazuje plakat akademii policyjnej. Co mówisz?', 'Judy shows you a police academy poster. What do you say?'),
     X(O('Ти зможеш!', 'Dasz radę!', 'You can do it!'), O('Джуді сяє.', 'Judy promienieje.', 'Judy beams.'), O('Ти сказав Джуді «ти зможеш». Вона пам\'ятає.', 'Powiedziałeś Judy „dasz radę”. Pamięta.', 'You told Judy “you can do it”. She remembers.')),
     X(O('Я теж хочу!', 'Ja też chcę!', 'I want to go too!'), O('«Тоді їдемо разом!»', '„To jedziemy razem!”', '“Then let\'s go together!”'), O('Ви з Джуді вирішили їхати в академію разом.', 'Ty i Judy postanowiliście jechać do akademii razem.', 'You and Judy decided to go to the academy together.'))),
  O('Завтра — академія. Там усі великі.', 'Jutro — akademia. Tam wszyscy są duzi.', 'Tomorrow: the academy. Everyone there is big.'),
  A(O('Джуді', 'Judy', 'Judy'), 'Ти — Джуді. Напиши про свою мрію', 'Jesteś Judy. Napisz o swoim marzeniu', 'You are Judy. Write about your dream', O('Я — кролиця. Я хочу… Мама й тато…', 'Jestem króliczką. Chcę… Mama i tata…', 'I am a rabbit. I want to… Mum and Dad…')))

L(2, [O('Академія. Сніг, пісок, вода.', 'Akademia. Śnieg, piasek, woda.', 'The academy. Snow, sand, water.'), O('Носоріг. Ведмідь. І маленька Джуді.', 'Nosorożec. Niedźwiedź. I mała Judy.', 'A rhino. A bear. And little Judy.')],
  CH(O('Джуді падає в багно. Що ти робиш?', 'Judy wpada w błoto. Co robisz?', 'Judy falls in the mud. What do you do?'),
     X(O('Подаю їй лапу.', 'Podaję jej łapę.', 'I give her my paw.'), O('Джуді встає.', 'Judy wstaje.', 'Judy gets up.'), O('Ти подав Джуді лапу. Вона цього не забуде.', 'Podałeś Judy łapę. Nie zapomni tego.', 'You gave Judy your paw. She won\'t forget it.')),
     X(O('Кричу: «Вставай! Ти можеш!»', 'Krzyczę: „Wstawaj! Dasz radę!”', 'I shout: “Get up! You can do it!”'), O('Джуді встає сама.', 'Judy wstaje sama.', 'Judy gets up by herself.'), O('Твій крик «Вставай!» допоміг Джуді.', 'Twój okrzyk „Wstawaj!” pomógł Judy.', 'Your shout of “Get up!” helped Judy.'))),
  O('Випускний! Тепер — потяг до Зоотрополіса.', 'Zakończenie! Teraz — pociąg do Zwierzogrodu.', 'Graduation! Now: the train to Zootopia.'),
  A(O('Джуді', 'Judy', 'Judy'), 'Ти — Джуді. Напиши про перший день в академії', 'Jesteś Judy. Napisz o pierwszym dniu w akademii', 'You are Judy. Write about your first day at the academy', O('Сьогодні я… Я впала… Але я…', 'Dziś… Upadłam… Ale ja…', 'Today I… I fell… But I…')))

L(3, [O('Потяг. Вікно. Велике місто.', 'Pociąg. Okno. Wielkie miasto.', 'A train. A window. A big city.'), O('Пустеля, сніг, ліс — усе в одному місті!', 'Pustynia, śnieg, las — wszystko w jednym mieście!', 'Desert, snow, forest, all in one city!')],
  CH(O('Квартира маленька. Сусіди гучні. Що ти робиш?', 'Mieszkanie jest małe. Sąsiedzi są głośni. Co robisz?', 'The flat is small. The neighbours are loud. What do you do?'),
     X(O('Слухаю музику.', 'Słucham muzyki.', 'I listen to music.'), O('Тепер тихо.', 'Teraz jest cicho.', 'Now it\'s quiet.'), O('Музика допомагає тобі спати в новому місті.', 'Muzyka pomaga ci spać w nowym mieście.', 'Music helps you sleep in the new city.')),
     X(O('Дзвоню мамі.', 'Dzwonię do mamy.', 'I call my mum.'), O('Мама: «Їж моркву!»', 'Mama: „Jedz marchewki!”', 'Mum: “Eat your carrots!”'), O('Мама сказала їсти моркву. Ти їси її щоранку.', 'Mama kazała jeść marchewki. Jesz je każdego ranka.', 'Mum told you to eat carrots. You eat them every morning.'))),
  O('Перша зміна у відділку. Шеф Боґо не всміхається.', 'Pierwsza zmiana na komisariacie. Komendant Bogo się nie uśmiecha.', 'The first shift at the station. Chief Bogo isn\'t smiling.'),
  A(O('Джуді', 'Judy', 'Judy'), 'Ти — Джуді. Опиши свою квартиру', 'Jesteś Judy. Opisz swoje mieszkanie', 'You are Judy. Describe your flat', O('Моя квартира… Там є… Мої сусіди…', 'Moje mieszkanie… Jest tam… Moi sąsiedzi…', 'My flat… There is… My neighbours…')))

L(4, [O('Відділок. Великі звірі, великі столи.', 'Komisariat. Duże zwierzęta, duże biurka.', 'The station. Big animals, big desks.'), O('Шеф Боґо дає Джуді… паркування.', 'Komendant Bogo daje Judy… parkowanie.', 'Chief Bogo gives Judy… parking duty.')],
  CH(O('Джуді сумна. Що ти кажеш?', 'Judy jest smutna. Co mówisz?', 'Judy is sad. What do you say?'),
     X(O('Зробимо сто штрафів до обіду!', 'Wypiszemy sto mandatów przed południem!', 'Let\'s write a hundred tickets before noon!'), O('Джуді усміхається.', 'Judy się uśmiecha.', 'Judy smiles.'), O('Ви з Джуді виписали двісті штрафів!', 'Ty i Judy wypisaliście dwieście mandatów!', 'You and Judy wrote two hundred tickets!')),
     X(O('Колись ти будеш детективом.', 'Kiedyś będziesz detektywem.', 'One day you\'ll be a detective.'), O('Джуді киває.', 'Judy kiwa głową.', 'Judy nods.'), O('Ти сказав Джуді, що вона буде детективом.', 'Powiedziałeś Judy, że będzie detektywem.', 'You told Judy she\'d be a detective.'))),
  O('Вулиці Зоотрополіса. І хитрий лис.', 'Ulice Zwierzogrodu. I sprytny lis.', 'The streets of Zootopia. And a sly fox.'),
  A(O('шеф Боґо', 'komendant Bogo', 'Chief Bogo'), 'Ти — шеф Боґо. Напиши про нову поліцейську-кролицю', 'Jesteś komendantem Bogo. Napisz o nowej policjantce-króliczce', 'You are Chief Bogo. Write about the new rabbit officer', O('Сьогодні прийшла… Вона маленька, але… Я дав їй…', 'Dziś przyszła… Jest mała, ale… Dałem jej…', 'Today a new… She is small, but… I gave her…')))

L(5, [O('Ранок. Сонце. Сто штрафів.', 'Rano. Słońce. Sto mandatów.', 'Morning. Sunshine. A hundred tickets.'), O('Біля магазину морозива — рудий лис.', 'Przy lodziarni — rudy lis.', 'Outside an ice-cream shop: a red fox.')],
  CH(O('Лис заходить у магазин. Що ти робиш?', 'Lis wchodzi do sklepu. Co robisz?', 'The fox goes into the shop. What do you do?'),
     X(O('Іду за ним.', 'Idę za nim.', 'I follow him.'), O('Ти бачиш усе.', 'Widzisz wszystko.', 'You see everything.'), O('Ти пішов за лисом. Тепер ти знаєш, хто він.', 'Poszedłeś za lisem. Teraz wiesz, kim jest.', 'You followed the fox. Now you know who he is.')),
     X(O('Кличу Джуді.', 'Wołam Judy.', 'I call Judy.'), O('Джуді вже біжить.', 'Judy już biegnie.', 'Judy is already running.'), O('Ти покликав Джуді. Вона зустріла Ніка.', 'Zawołałeś Judy. Poznała Nicka.', 'You called Judy. She met Nick.'))),
  O('Вечір. Дзвінок додому по відео.', 'Wieczór. Rozmowa wideo z domem.', 'Evening. A video call home.'),
  A(O('ти', 'ty', 'you'), 'Напиши про свій день на роботі', 'Napisz o swoim dniu w pracy', 'Write about your day at work', O('Уранці я… Потім ми… Я люблю…', 'Rano… Potem… Lubię…', 'In the morning I… Then we… I like…')))

L(6, [O('Відеодзвінок. Мама й тато Джуді. І сто братів і сестер.', 'Rozmowa wideo. Mama i tata Judy. I sto braci i sióstr.', 'A video call. Judy\'s mum and dad. And a hundred brothers and sisters.'), O('«Як твоя робота?» — питає мама.', '„Jak twoja praca?” — pyta mama.', '“How\'s your job?” asks Mum.')],
  CH(O('Тато бачить жилет «Паркування». Що ти кажеш?', 'Tata widzi kamizelkę „Parkowanie”. Co mówisz?', 'Dad sees the “Parking” vest. What do you say?'),
     X(O('Це важлива робота!', 'To ważna praca!', 'It\'s an important job!'), O('Тато радіє: «Безпечна робота!»', 'Tata się cieszy: „Bezpieczna praca!”', 'Dad is happy: “A safe job!”'), O('Тато Джуді радий, що робота безпечна. Поки що.', 'Tata Judy cieszy się, że praca jest bezpieczna. Na razie.', 'Judy\'s dad is glad the job is safe. For now.')),
     X(O('Скоро буде справжня справа.', 'Wkrótce będzie prawdziwa sprawa.', 'A real case is coming soon.'), O('Мама хвилюється.', 'Mama się martwi.', 'Mum is worried.'), O('Ти обіцяв справжню справу. І вона вже близько.', 'Obiecałeś prawdziwą sprawę. I jest już blisko.', 'You promised a real case. And it\'s close.'))),
  O('Завтра — магазин морозива і рудий лис.', 'Jutro — lodziarnia i rudy lis.', 'Tomorrow: the ice-cream shop and the red fox.'),
  A(O('мама Джуді', 'mama Judy', 'Judy\'s mum'), 'Ти — мама Джуді. Напиши листа доньці', 'Jesteś mamą Judy. Napisz list do córki', 'You are Judy\'s mum. Write a letter to your daughter', O('Люба Джуді! Ми… Будь обережна… Ми любимо…', 'Kochana Judy! My… Uważaj… Kochamy…', 'Dear Judy, we… Be careful… We love…')))

L(7, [O('Магазин морозива слонів. Великі ріжки.', 'Lodziarnia słoni. Duże rożki.', 'The elephant ice-cream shop. Big cones.'), O('Лис просить морозиво для свого «сина».', 'Lis prosi o loda dla swojego „syna”.', 'The fox asks for ice cream for his “son”.')],
  CH(O('Продавець не хоче продавати лису. Що ти робиш?', 'Sprzedawca nie chce sprzedać lisowi. Co robisz?', 'The seller won\'t sell to the fox. What do you do?'),
     X(O('Допомагаю лису.', 'Pomagam lisowi.', 'I help the fox.'), O('Нік дякує… і підморгує.', 'Nick dziękuje… i mruga.', 'Nick says thanks… and winks.'), O('Ти допоміг Нікові. Але він хитрий!', 'Pomogłeś Nickowi. Ale on jest sprytny!', 'You helped Nick. But he\'s sly!')),
     X(O('Стежу за лисом.', 'Obserwuję lisa.', 'I watch the fox.'), O('Ти бачиш його план.', 'Widzisz jego plan.', 'You see his plan.'), O('Ти стежив за Ніком і побачив його план.', 'Obserwowałeś Nicka i zobaczyłeś jego plan.', 'You watched Nick and saw his plan.'))),
  O('Нік продає маленьке морозиво. Дуже дорого!', 'Nick sprzedaje małe lody. Bardzo drogo!', 'Nick sells tiny ice lollies. Very expensive!'),
  A(O('Нік', 'Nick', 'Nick'), 'Ти — Нік. Напиши про свій «бізнес»', 'Jesteś Nickiem. Napisz o swoim „biznesie”', 'You are Nick. Write about your “business”', O('Я купую… Потім я… Я заробляю…', 'Kupuję… Potem… Zarabiam…', 'I buy… Then I… I make…')))

L(8, [O('Тундрамісто. Сніг. Нік робить маленьке морозиво.', 'Tundrowo. Śnieg. Nick robi małe lody.', 'Tundratown. Snow. Nick makes little ice lollies.'), O('Потім — пустеля Сахара. Він продає їх мишам.', 'Potem — Plac Sahara. Sprzedaje je myszom.', 'Then Sahara Square. He sells them to mice.')],
  CH(O('Джуді хоче оштрафувати Ніка. Що ти кажеш?', 'Judy chce ukarać Nicka mandatem. Co mówisz?', 'Judy wants to give Nick a ticket. What do you say?'),
     X(O('У нього є документи.', 'On ma dokumenty.', 'He has the papers.'), O('Джуді зла, але погоджується.', 'Judy jest zła, ale się zgadza.', 'Judy is angry, but agrees.'), O('Ти перевірив документи Ніка. Він чесний… майже.', 'Sprawdziłeś dokumenty Nicka. Jest uczciwy… prawie.', 'You checked Nick\'s papers. He\'s honest… almost.')),
     X(O('Так, оштрафуй!', 'Tak, daj mu mandat!', 'Yes, give him a ticket!'), O('Нік сміється.', 'Nick się śmieje.', 'Nick laughs.'), O('Нік досі сміється з того штрафу.', 'Nick wciąż śmieje się z tego mandatu.', 'Nick still laughs about that ticket.'))),
  O('У відділку плаче місіс Видренко: «Мій чоловік зник!»', 'Na komisariacie płacze pani Wydrzyńska: „Mój mąż zaginął!”', 'At the station Mrs Otterton is crying: “My husband is missing!”'),
  A(O('ти', 'ty', 'you'), 'Напиши звіт про день Ніка', 'Napisz raport o dniu Nicka', 'Write a report about Nick\'s day', O('Уранці Нік… Потім він… Увечері…', 'Rano Nick… Potem… Wieczorem…', 'In the morning Nick… Then he… In the evening…')))

L(9, [O('Кабінет шефа Боґо. Фото видри.', 'Gabinet komendanta Bogo. Zdjęcie wydry.', 'Chief Bogo\'s office. A photo of an otter.'), O('«Сорок вісім годин, Гопс. Інакше — звільнення».', '„Czterdzieści osiem godzin, Hopps. Inaczej — zwolnienie”.', '“Forty-eight hours, Hopps. Or you\'re fired.”')],
  CH(O('Джуді потрібна допомога. Кого кличемо?', 'Judy potrzebuje pomocy. Kogo wołamy?', 'Judy needs help. Who do we call?'),
     X(O('Ніка — він знає місто.', 'Nicka — zna miasto.', 'Nick. He knows the city.'), O('Нік зітхає: «Добре».', 'Nick wzdycha: „Dobra”.', 'Nick sighs: “Fine.”'), O('Ти запропонував Ніка. Тепер ви команда.', 'Zaproponowałeś Nicka. Teraz jesteście drużyną.', 'You suggested Nick. Now you\'re a team.')),
     X(O('Когтеславського — він знає все.', 'Pazuriana — wie wszystko.', 'Clawhauser. He knows everything.'), O('Когтеславський дає адресу.', 'Pazurian daje adres.', 'Clawhauser gives you an address.'), O('Когтеславський дав вам адресу — завдяки тобі.', 'Pazurian dał wam adres — dzięki tobie.', 'Clawhauser gave you an address, thanks to you.'))),
  O('Клуб «Оаза». Як Як пам\'ятає все.', 'Klub „Oaza”. Jak Yax pamięta wszystko.', 'The Oasis club. Yax the yak remembers everything.'),
  A(O('місіс Видренко', 'pani Wydrzyńska', 'Mrs Otterton'), 'Ти — місіс Видренко. Напиши про свого чоловіка', 'Jesteś panią Wydrzyńską. Napisz o swoim mężu', 'You are Mrs Otterton. Write about your husband', O('Мій чоловік… Він зник у… Будь ласка…', 'Mój mąż… Zaginął w… Proszę…', 'My husband… He disappeared on… Please…')))

L(10, [O('Клуб «Оаза». Йога. Тиша.', 'Klub „Oaza”. Joga. Cisza.', 'The Oasis club. Yoga. Silence.'), O('Як пам\'ятає номер машини. Кожну цифру.', 'Yax pamięta numer samochodu. Każdą cyfrę.', 'Yax remembers the car number. Every digit.')],
  CH(O('Тобі ніяково в клубі. Що ти робиш?', 'Czujesz się niezręcznie w klubie. Co robisz?', 'You feel awkward at the club. What do you do?'),
     X(O('Закриваю очі й слухаю Яка.', 'Zamykam oczy i słucham Yaxa.', 'I close my eyes and listen to Yax.'), O('Ти запам\'ятовуєш номер.', 'Zapamiętujesz numer.', 'You remember the number.'), O('Ти запам\'ятав номер машини: 29THD03.', 'Zapamiętałeś numer samochodu: 29THD03.', 'You remembered the car number: 29THD03.')),
     X(O('Дивлюся тільки на блокнот.', 'Patrzę tylko w notes.', 'I look only at my notebook.'), O('Нік сміється з тебе.', 'Nick się z ciebie śmieje.', 'Nick laughs at you.'), O('Нік досі сміється, як ти дивився в блокнот.', 'Nick wciąż śmieje się, jak patrzyłeś w notes.', 'Nick still laughs about you staring at your notebook.'))),
  O('Відділ водійських прав. Працюють лінивці.', 'Wydział prawa jazdy. Pracują leniwce.', 'The DMV. Sloths work there.'),
  A(O('Як', 'Yax', 'Yax'), 'Ти — як Як. Напиши, що ти пам\'ятаєш про того дня', 'Jesteś jakiem Yaxem. Napisz, co pamiętasz z tamtego dnia', 'You are Yax the yak. Write about what you remember from that day', O('Видра була… Машина була… Номер…', 'Wydra była… Samochód był… Numer…', 'The otter was… The car was… The number…')))

L(11, [O('Відділ прав. Лінивець Флеш.', 'Wydział prawa jazdy. Leniwiec Flash.', 'The DMV. Flash the sloth.'), O('«При…віт… Чим… можу… допомогти?»', '„Dzień… dobry… W czym… mogę… pomóc?”', '“Hel…lo… How… can… I… help?”')],
  CH(O('Нік розповідає Флешу жарт. Що ти робиш?', 'Nick opowiada Flashowi dowcip. Co robisz?', 'Nick tells Flash a joke. What do you do?'),
     X(O('Сміюся теж.', 'Też się śmieję.', 'I laugh too.'), O('Флеш сміється… дуже… повільно.', 'Flash się śmieje… bardzo… powoli.', 'Flash laughs… very… slowly.'), O('Ти сміявся з Флешем. Ви втратили годину!', 'Śmiałeś się z Flashem. Straciliście godzinę!', 'You laughed with Flash. You lost an hour!')),
     X(O('Кажу Ніку: «Не зараз!»', 'Mówię Nickowi: „Nie teraz!”', 'I tell Nick: “Not now!”'), O('Нік зітхає.', 'Nick wzdycha.', 'Nick sighs.'), O('Ти зупинив жарт Ніка. Ви встигли до вечора.', 'Zatrzymałeś dowcip Nicka. Zdążyliście przed wieczorem.', 'You stopped Nick\'s joke. You finished before evening.'))),
  O('Ніч. Тундрамісто. Біла лімузина.', 'Noc. Tundrowo. Biała limuzyna.', 'Night. Tundratown. A white limo.'),
  A(O('Флеш', 'Flash', 'Flash'), 'Ти — лінивець Флеш. Напиши про свій день', 'Jesteś leniwcem Flashem. Napisz o swoim dniu', 'You are Flash the sloth. Write about your day', O('Сьогодні… я… працював… Прийшли…', 'Dziś… pracowałem… Przyszli…', 'Today… I… worked… Some… came…')))

L(12, [O('Гараж. Біла лімузина. Холодно.', 'Garaż. Biała limuzyna. Zimno.', 'A garage. A white limo. Cold.'), O('Усередині — шерсть видри.', 'W środku — sierść wydry.', 'Inside: otter fur.')],
  CH(O('Ви чуєте кроки. Що робимо?', 'Słyszycie kroki. Co robimy?', 'You hear footsteps. What do we do?'),
     X(O('Ховаємося в машині.', 'Chowamy się w samochodzie.', 'We hide in the car.'), O('Ведмеді відчиняють двері!', 'Niedźwiedzie otwierają drzwi!', 'The bears open the door!'), O('Ви ховалися в машині. Ведмеді вас знайшли.', 'Chowaliście się w samochodzie. Niedźwiedzie was znalazły.', 'You hid in the car. The bears found you.')),
     X(O('Тікаємо!', 'Uciekamy!', 'We run!'), O('Двері зачинені.', 'Drzwi są zamknięte.', 'The doors are locked.'), O('Ви хотіли втекти, але двері були зачинені.', 'Chcieliście uciec, ale drzwi były zamknięte.', 'You tried to run, but the doors were locked.'))),
  O('Маєток містера Біга. Крижаний басейн.', 'Rezydencja pana Biga. Lodowy basen.', 'Mr Big\'s mansion. An ice pool.'),
  A(O('ти', 'ty', 'you'), 'Напиши, що ви знайшли в лімузині', 'Napisz, co znaleźliście w limuzynie', 'Write about what you found in the limo', O('У машині була… Ми знайшли… Потім…', 'W samochodzie była… Znaleźliśmy… Potem…', 'In the car there was… We found… Then…')))

L(13, [O('Маєток. Ведмеді. Маленьке крісло.', 'Rezydencja. Niedźwiedzie. Mały fotel.', 'The mansion. Bears. A tiny chair.'), O('Містер Біг — це… землерийка.', 'Pan Big to… ryjówka.', 'Mr Big is… a shrew.')],
  CH(O('Містер Біг сердитий на Ніка. Що ти кажеш?', 'Pan Big jest zły na Nicka. Co mówisz?', 'Mr Big is angry with Nick. What do you say?'),
     X(O('Ми шукаємо видру. Допоможіть.', 'Szukamy wydry. Proszę pomóc.', 'We\'re looking for the otter. Please help.'), O('Містер Біг слухає.', 'Pan Big słucha.', 'Mr Big listens.'), O('Ти ввічливо попросив містера Біга. Він допоміг.', 'Grzecznie poprosiłeś pana Biga. Pomógł.', 'You asked Mr Big politely. He helped.')),
     X(O('Нік — мій друг!', 'Nick to mój przyjaciel!', 'Nick is my friend!'), O('Нік здивовано дивиться на тебе.', 'Nick patrzy na ciebie zaskoczony.', 'Nick looks at you, surprised.'), O('Ти назвав Ніка другом. Він це запам\'ятав.', 'Nazwałeś Nicka przyjacielem. Zapamiętał to.', 'You called Nick your friend. He remembered.'))),
  O('Тропічний ліс. Дощ. Будинок на дереві.', 'Las deszczowy. Deszcz. Dom na drzewie.', 'The rainforest. Rain. A house in a tree.'),
  A(O('містер Біг', 'pan Big', 'Mr Big'), 'Ти — містер Біг. Напиши про своїх гостей', 'Jesteś panem Bigiem. Napisz o swoich gościach', 'You are Mr Big. Write about your guests', O('Сьогодні прийшли… Лис… Кролиця…', 'Dziś przyszli… Lis… Króliczka…', 'Today some guests came… The fox… The rabbit…')))

L(14, [O('Будинок Манчаса. Він боїться.', 'Dom Manchasa. On się boi.', 'Manchas\'s house. He\'s scared.'), O('«Видра кричала: нічні виючі!»', '„Wydra krzyczała: nocne wyjce!”', '“The otter shouted: night howlers!”')],
  CH(O('Манчас раптом гарчить. Що ти робиш?', 'Manchas nagle warczy. Co robisz?', 'Manchas suddenly growls. What do you do?'),
     X(O('Тікаю з Джуді й Ніком.', 'Uciekam z Judy i Nickiem.', 'I run with Judy and Nick.'), O('Ви біжите мостами!', 'Biegniecie po mostach!', 'You run across the bridges!'), O('Ви втекли від Манчаса мостами.', 'Uciekliście przed Manchasem po mostach.', 'You escaped from Manchas over the bridges.')),
     X(O('Кличу підмогу.', 'Wzywam wsparcie.', 'I call for backup.'), O('Рація шипить.', 'Krótkofalówka szumi.', 'The radio crackles.'), O('Ти викликав підмогу. Але вона приїхала пізно.', 'Wezwałeś wsparcie. Ale przyjechało za późno.', 'You called for backup. But it came too late.'))),
  O('Погоня мостами в тропічному лісі.', 'Pościg po mostach w lesie deszczowym.', 'A chase across the rainforest bridges.'),
  A(O('Манчас', 'Manchas', 'Manchas'), 'Ти — Манчас. Напиши, що ти бачив тієї ночі', 'Jesteś Manchasem. Napisz, co widziałeś tamtej nocy', 'You are Manchas. Write about what you saw that night', O('Я віз видру… Раптом він… Я дуже боявся…', 'Wiozłem wydrę… Nagle… Bardzo się bałem…', 'I was driving the otter… Suddenly he… I was very scared…')))

L(15, [O('Мости. Дощ. Ягуар біжить за вами.', 'Mosty. Deszcz. Jaguar biegnie za wami.', 'Bridges. Rain. A jaguar is chasing you.'), O('Нік падає. Джуді стрибає.', 'Nick spada. Judy skacze.', 'Nick falls. Judy jumps.')],
  CH(O('Нік висить на мосту. Що ти робиш?', 'Nick wisi na moście. Co robisz?', 'Nick is hanging from the bridge. What do you do?'),
     X(O('Хапаю його лапу.', 'Łapię go za łapę.', 'I grab his paw.'), O('Нік у безпеці!', 'Nick jest bezpieczny!', 'Nick is safe!'), O('Ти врятував Ніка на мосту. Він тобі винен.', 'Uratowałeś Nicka na moście. Jest ci winny.', 'You saved Nick on the bridge. He owes you.')),
     X(O('Кидаю йому мотузку.', 'Rzucam mu linę.', 'I throw him a rope.'), O('Нік ловить мотузку.', 'Nick łapie linę.', 'Nick catches the rope.'), O('Твоя мотузка врятувала Ніка.', 'Twoja lina uratowała Nicka.', 'Your rope saved Nick.'))),
  O('Канатна дорога над містом. Нік розповідає своє дитинство.', 'Kolejka linowa nad miastem. Nick opowiada o dzieciństwie.', 'The Sky Tram above the city. Nick tells his childhood story.'),
  A(O('Нік', 'Nick', 'Nick'), 'Ти — Нік. Напиши про погоню', 'Jesteś Nickiem. Napisz o pościgu', 'You are Nick. Write about the chase', O('Ягуар біг… Я впав… Хтось…', 'Jaguar biegł… Spadłem… Ktoś…', 'The jaguar was running… I fell… Someone…')))

L(16, [O('Ніч. Канатна дорога. Місто світиться.', 'Noc. Kolejka linowa. Miasto świeci.', 'Night. The Sky Tram. The city is glowing.'), O('Нік тихо: «Коли я був малим…»', 'Nick cicho: „Kiedy byłem mały…”', 'Nick, quietly: “When I was little…”')],
  CH(O('Нік сумний. Що ти кажеш?', 'Nick jest smutny. Co mówisz?', 'Nick is sad. What do you say?'),
     X(O('Ти хороший, Ніку.', 'Jesteś dobry, Nick.', 'You\'re a good guy, Nick.'), O('Нік мовчить і всміхається.', 'Nick milczy i się uśmiecha.', 'Nick is silent and smiles.'), O('Ти сказав Нікові, що він хороший. Він повірив.', 'Powiedziałeś Nickowi, że jest dobry. Uwierzył.', 'You told Nick he was good. He believed you.')),
     X(O('Тепер у тебе є друзі.', 'Teraz masz przyjaciół.', 'Now you have friends.'), O('Нік дивиться на тебе й Джуді.', 'Nick patrzy na ciebie i Judy.', 'Nick looks at you and Judy.'), O('Ти сказав Нікові, що в нього є друзі.', 'Powiedziałeś Nickowi, że ma przyjaciół.', 'You told Nick he has friends.'))),
  O('Мерія. Маленький кабінет Белвезер.', 'Ratusz. Mały gabinet Bellwether.', 'City Hall. Bellwether\'s tiny office.'),
  A(O('Нік', 'Nick', 'Nick'), 'Ти — Нік. Напиши про своє дитинство', 'Jesteś Nickiem. Napisz o swoim dzieciństwie', 'You are Nick. Write about your childhood', O('Коли я був малим… Я хотів… Інші діти…', 'Kiedy byłem mały… Chciałem… Inne dzieci…', 'When I was little… I wanted… The other kids…')))

L(17, [O('Мерія. Маленька вівця Белвезер.', 'Ratusz. Mała owca Bellwether.', 'City Hall. Little Bellwether the sheep.'), O('Тисячі камер у місті. Одна з них бачила все.', 'Tysiące kamer w mieście. Jedna widziała wszystko.', 'Thousands of cameras in the city. One of them saw everything.')],
  CH(O('Белвезер пропонує допомогу. Що ти думаєш?', 'Bellwether proponuje pomoc. Co myślisz?', 'Bellwether offers to help. What do you think?'),
     X(O('Вона добра.', 'Ona jest miła.', 'She\'s nice.'), O('Белвезер усміхається.', 'Bellwether się uśmiecha.', 'Bellwether smiles.'), O('Ти думав, що Белвезер добра. Ти ще дізнаєшся.', 'Myślałeś, że Bellwether jest miła. Jeszcze się dowiesz.', 'You thought Bellwether was nice. You\'ll find out.')),
     X(O('Щось тут не так.', 'Coś tu nie gra.', 'Something isn\'t right.'), O('Ти бачиш її погляд.', 'Widzisz jej spojrzenie.', 'You notice her look.'), O('Тобі не сподобався погляд Белвезер. Ти мав рацію.', 'Nie spodobało ci się spojrzenie Bellwether. Miałeś rację.', 'You didn\'t like Bellwether\'s look. You were right.'))),
  O('Скеля. Вовки. І лікарня.', 'Klif. Wilki. I szpital.', 'A cliff. Wolves. And a hospital.'),
  A(O('Белвезер', 'Bellwether', 'Bellwether'), 'Ти — Белвезер. Напиши про свою роботу в мерії', 'Jesteś Bellwether. Napisz o swojej pracy w ratuszu', 'You are Bellwether. Write about your job at City Hall', O('Я помічниця мера… Мій кабінет… Мер…', 'Jestem zastępczynią burmistrza… Mój gabinet… Burmistrz…', 'I\'m the assistant mayor… My office… The mayor…')))

L(18, [O('Скеля. Ніч. Вовки виють.', 'Klif. Noc. Wilki wyją.', 'A cliff. Night. The wolves are howling.'), O('Джуді має план: «Вовки завжди виють разом».', 'Judy ma plan: „Wilki zawsze wyją razem”.', 'Judy has a plan: “Wolves always howl together.”')],
  CH(O('Хто почне вити?', 'Kto zacznie wyć?', 'Who starts howling?'),
     X(O('Я!', 'Ja!', 'Me!'), O('Усі вовки виють — і тікають з посту!', 'Wszystkie wilki wyją — i opuszczają posterunek!', 'All the wolves howl, and leave their post!'), O('Твоє виття відволікло вовків. Ви пройшли!', 'Twoje wycie odciągnęło wilki. Przeszliście!', 'Your howl distracted the wolves. You got through!')),
     X(O('Нік!', 'Nick!', 'Nick!'), O('Нік виє дуже голосно.', 'Nick wyje bardzo głośno.', 'Nick howls very loudly.'), O('Нік вив — і ви пройшли.', 'Nick wył — i przeszliście.', 'Nick howled, and you got through.'))),
  O('Довгий коридор. Двері: «Ізоляція».', 'Długi korytarz. Drzwi: „Izolatka”.', 'A long corridor. A door: “Isolation”.'),
  A(O('Джуді', 'Judy', 'Judy'), 'Ти — Джуді. Напиши свій план', 'Jesteś Judy. Napisz swój plan', 'You are Judy. Write your plan', O('Вовки… Ми… Потім ми…', 'Wilki… My… Potem…', 'The wolves… We… Then we…')))

L(19, [O('Лікарня. Клітки. Хижаки, які стали дикими.', 'Szpital. Klatki. Drapieżniki, które zdziczały.', 'A hospital. Cages. Predators who have gone wild.'), O('Мер Левосердий знав усе.', 'Burmistrz Lionheart wiedział wszystko.', 'Mayor Lionheart knew everything.')],
  CH(O('Ти записуєш на телефон. Охорона близько. Що робиш?', 'Nagrywasz telefonem. Ochrona jest blisko. Co robisz?', 'You\'re recording on your phone. Guards are close. What do you do?'),
     X(O('Стрибаємо у водоспад!', 'Skaczemy do wodospadu!', 'We jump into the waterfall!'), O('Ви мокрі, але запис цілий!', 'Jesteście mokrzy, ale nagranie jest całe!', 'You\'re wet, but the recording is safe!'), O('Ви стрибнули у водоспад — і зберегли запис.', 'Skoczyliście do wodospadu — i ocaliliście nagranie.', 'You jumped into the waterfall and saved the recording.')),
     X(O('Ховаємося в шафі.', 'Chowamy się w szafie.', 'We hide in a cupboard.'), O('Охорона проходить повз.', 'Ochrona przechodzi obok.', 'The guards walk past.'), O('Ви сховалися в шафі. Охорона вас не знайшла.', 'Schowaliście się w szafie. Ochrona was nie znalazła.', 'You hid in a cupboard. The guards didn\'t find you.'))),
  O('Мера заарештовано. Новий мер — Белвезер.', 'Burmistrz aresztowany. Nowa burmistrzyni — Bellwether.', 'The mayor is arrested. The new mayor: Bellwether.'),
  A(O('Левосердий', 'Lionheart', 'Lionheart'), 'Ти — мер Левосердий. Напиши, чому ти ховав хижаків', 'Jesteś burmistrzem Lionheartem. Napisz, dlaczego ukrywałeś drapieżniki', 'You are Mayor Lionheart. Write about why you hid the predators', O('Я боявся, що… Я хотів… Але…', 'Bałem się, że… Chciałem… Ale…', 'I was afraid that… I wanted… But…')))

L(20, [O('Арешт мера. Камери, журналісти.', 'Aresztowanie burmistrza. Kamery, dziennikarze.', 'The mayor\'s arrest. Cameras, reporters.'), O('Джуді — героїня. Нік пише заяву: «Партнер».', 'Judy jest bohaterką. Nick pisze podanie: „Partner”.', 'Judy is a hero. Nick fills in an application: “Partner”.')],
  CH(O('Нік питає: «Мені стати поліцейським?» Що ти кажеш?', 'Nick pyta: „Mam zostać policjantem?” Co mówisz?', 'Nick asks: “Should I become a police officer?” What do you say?'),
     X(O('Так! Ти будеш найкращим.', 'Tak! Będziesz najlepszy.', 'Yes! You\'ll be the best.'), O('Нік пише ім\'я акуратно.', 'Nick starannie pisze imię.', 'Nick writes his name neatly.'), O('Нік подав заяву — після твоїх слів.', 'Nick złożył podanie — po twoich słowach.', 'Nick applied, after what you said.')),
     X(O('Тільки якщо ти хочеш.', 'Tylko jeśli chcesz.', 'Only if you want to.'), O('Нік думає… і пише.', 'Nick myśli… i pisze.', 'Nick thinks… and writes.'), O('Нік сам вирішив стати поліцейським.', 'Nick sam postanowił zostać policjantem.', 'Nick decided by himself to become an officer.'))),
  O('Прес-конференція. Слова, які ранять.', 'Konferencja prasowa. Słowa, które ranią.', 'The press conference. Words that hurt.'),
  A(O('Нік', 'Nick', 'Nick'), 'Ти — Нік. Напиши заяву в поліцію', 'Jesteś Nickiem. Napisz podanie do policji', 'You are Nick. Write your application to the police', O('Мене звати… Я хочу… Тому що…', 'Nazywam się… Chcę… Ponieważ…', 'My name is… I want to… Because…')))

L(21, [O('Прес-конференція. Мікрофони. Спалахи.', 'Konferencja prasowa. Mikrofony. Flesze.', 'The press conference. Microphones. Flashes.'), O('Джуді каже: «Хижаки… це біологія». Нік чує.', 'Judy mówi: „Drapieżniki… to biologia”. Nick słyszy.', 'Judy says: “Predators… it\'s biology.” Nick hears.')],
  CH(O('Нік іде. Що ти робиш?', 'Nick odchodzi. Co robisz?', 'Nick walks away. What do you do?'),
     X(O('Біжу за Ніком.', 'Biegnę za Nickiem.', 'I run after Nick.'), O('Нік мовчить, але не йде.', 'Nick milczy, ale nie odchodzi.', 'Nick is silent, but stays.'), O('Ти побіг за Ніком. Він це пам\'ятає.', 'Pobiegłeś za Nickiem. Pamięta to.', 'You ran after Nick. He remembers.')),
     X(O('Кажу Джуді: «Ти його образила».', 'Mówię Judy: „Uraziłaś go”.', 'I tell Judy: “You hurt him.”'), O('Джуді плаче.', 'Judy płacze.', 'Judy cries.'), O('Ти сказав Джуді правду. Їй боляче, але вона розуміє.', 'Powiedziałeś Judy prawdę. Boli ją, ale rozumie.', 'You told Judy the truth. It hurts, but she understands.'))),
  O('Місто в страху. Кролики бояться лисів.', 'Miasto w strachu. Króliki boją się lisów.', 'A city in fear. Rabbits are afraid of foxes.'),
  A(O('журналіст', 'dziennikarz', 'a reporter'), 'Ти — журналіст. Напиши новину про прес-конференцію', 'Jesteś dziennikarzem. Napisz wiadomość o konferencji', 'You are a reporter. Write the news about the press conference', O('Сьогодні офіцер Гопс… Вона сказала… Місто…', 'Dziś oficer Hopps… Powiedziała… Miasto…', 'Today Officer Hopps… She said… The city…')))

L(22, [O('Місто тихе. Хижаки й травоїдні не говорять.', 'Miasto jest ciche. Drapieżniki i roślinożercy nie rozmawiają.', 'The city is quiet. Predators and prey don\'t talk.'), O('Джуді знімає значок.', 'Judy zdejmuje odznakę.', 'Judy takes off her badge.')],
  CH(O('Джуді їде додому. Що ти кажеш на вокзалі?', 'Judy wyjeżdża do domu. Co mówisz na dworcu?', 'Judy is going home. What do you say at the station?'),
     X(O('Повертайся. Ти потрібна місту.', 'Wróć. Miasto cię potrzebuje.', 'Come back. The city needs you.'), O('Джуді обіймає тебе.', 'Judy cię przytula.', 'Judy hugs you.'), O('Ти сказав Джуді повертатися. Вона думає про це.', 'Powiedziałeś Judy, żeby wróciła. Myśli o tym.', 'You told Judy to come back. She\'s thinking about it.')),
     X(O('Я подбаю про Ніка.', 'Zaopiekuję się Nickiem.', 'I\'ll look after Nick.'), O('Джуді: «Дякую».', 'Judy: „Dziękuję”.', 'Judy: “Thank you.”'), O('Ти обіцяв подбати про Ніка, поки Джуді далеко.', 'Obiecałeś zaopiekować się Nickiem, gdy Judy jest daleko.', 'You promised to look after Nick while Judy is away.'))),
  O('Ферма. Джуді продає моркву. І чує одне слово.', 'Farma. Judy sprzedaje marchewki. I słyszy jedno słowo.', 'The farm. Judy is selling carrots. And hears one word.'),
  A(O('Джуді', 'Judy', 'Judy'), 'Ти — Джуді. Напиши, чому ти їдеш додому', 'Jesteś Judy. Napisz, dlaczego wracasz do domu', 'You are Judy. Write about why you\'re going home', O('Я сказала погані слова… Нік… Я…', 'Powiedziałam złe słowa… Nick… Ja…', 'I said bad words… Nick… I…')))

L(23, [O('Ферма. Морква. Тиша.', 'Farma. Marchewki. Cisza.', 'The farm. Carrots. Silence.'), O('Ґідеон каже: «Нічні виючі — це квіти!»', 'Gideon mówi: „Nocne wyjce to kwiaty!”', 'Gideon says: “Night howlers are flowers!”')],
  CH(O('Джуді розуміє все. Що вона робить?', 'Judy wszystko rozumie. Co robi?', 'Judy understands everything. What does she do?'),
     X(O('Бере машину тата й їде в місто.', 'Bierze samochód taty i jedzie do miasta.', 'She takes Dad\'s truck and drives to the city.'), O('Машина мчить!', 'Samochód pędzi!', 'The truck speeds off!'), O('Джуді взяла машину тата й уже в місті.', 'Judy wzięła samochód taty i jest już w mieście.', 'Judy took Dad\'s truck and is already in the city.')),
     X(O('Дзвонить тобі.', 'Dzwoni do ciebie.', 'She calls you.'), O('«Знайди Ніка!»', '„Znajdź Nicka!”', '“Find Nick!”'), O('Джуді подзвонила тобі першому. Ти вже шукаєш Ніка.', 'Judy zadzwoniła najpierw do ciebie. Już szukasz Nicka.', 'Judy called you first. You\'re already looking for Nick.'))),
  O('Під мостом. Нік. І вибачення.', 'Pod mostem. Nick. I przeprosiny.', 'Under the bridge. Nick. And an apology.'),
  A(O('Ґідеон', 'Gideon', 'Gideon'), 'Ти — Ґідеон. Напиши, що ти сказав Джуді', 'Jesteś Gideonem. Napisz, co powiedziałeś Judy', 'You are Gideon. Write about what you told Judy', O('Я пекар… Я сказав Джуді про… Вона…', 'Jestem piekarzem… Powiedziałem Judy o… Ona…', 'I\'m a baker… I told Judy about… She…')))

L(24, [O('Міст. Нік сидить сам.', 'Most. Nick siedzi sam.', 'A bridge. Nick is sitting alone.'), O('Джуді підходить: «Пробач мені».', 'Judy podchodzi: „Przepraszam”.', 'Judy walks up: “I\'m sorry.”')],
  CH(O('Нік мовчить. Що ти шепочеш Нікові?', 'Nick milczy. Co szepczesz Nickowi?', 'Nick is silent. What do you whisper to Nick?'),
     X(O('Вона справді шкодує.', 'Ona naprawdę żałuje.', 'She\'s really sorry.'), O('Нік простягає лапу: «Партнери?»', 'Nick wyciąga łapę: „Partnerzy?”', 'Nick holds out his paw: “Partners?”'), O('Ти допоміг Нікові й Джуді помиритися.', 'Pomogłeś Nickowi i Judy się pogodzić.', 'You helped Nick and Judy make up.')),
     X(O('Нічого. Це їхня розмова.', 'Nic. To ich rozmowa.', 'Nothing. It\'s their conversation.'), O('Нік і Джуді обіймаються.', 'Nick i Judy się przytulają.', 'Nick and Judy hug.'), O('Ти дав їм поговорити. Вони знову партнери.', 'Dałeś im porozmawiać. Znowu są partnerami.', 'You let them talk. They\'re partners again.'))),
  O('Площа. Ласиця Дюк знає, де квіти.', 'Plac. Łasica Duke wie, gdzie są kwiaty.', 'A square. Duke the weasel knows where the flowers are.'),
  A(O('Нік', 'Nick', 'Nick'), 'Ти — Нік. Напиши, що ти відчув під мостом', 'Jesteś Nickiem. Napisz, co poczułeś pod mostem', 'You are Nick. Write about how you felt under the bridge', O('Джуді прийшла й… Вона сказала… Я…', 'Judy przyszła i… Powiedziała… Ja…', 'Judy came and… She said… I…')))

L(25, [O('Площа. Ласиця Дюк продає дивні речі.', 'Plac. Łasica Duke sprzedaje dziwne rzeczy.', 'A square. Duke the weasel is selling strange things.'), O('«Я нічого не знаю!» — каже він.', '„Nic nie wiem!” — mówi.', '“I don\'t know nothing!” he says.')],
  CH(O('Дюк не хоче говорити. Що робимо?', 'Duke nie chce mówić. Co robimy?', 'Duke won\'t talk. What do we do?'),
     X(O('Ведемо його до містера Біга.', 'Prowadzimy go do pana Biga.', 'We take him to Mr Big.'), O('Дюк одразу все розповідає!', 'Duke od razu wszystko mówi!', 'Duke tells you everything at once!'), O('Містер Біг допоміг вам знову. Дюк усе розповів.', 'Pan Big znowu wam pomógł. Duke wszystko powiedział.', 'Mr Big helped you again. Duke told you everything.')),
     X(O('Пропонуємо йому моркву.', 'Proponujemy mu marchewkę.', 'We offer him a carrot.'), O('Дюк сміється, але говорить.', 'Duke się śmieje, ale mówi.', 'Duke laughs, but he talks.'), O('Морква подіяла! Дюк сказав про станцію метро.', 'Marchewka zadziałała! Duke powiedział o stacji metra.', 'The carrot worked! Duke told you about the subway station.'))),
  O('Стара станція метро. Пахне квітами.', 'Stara stacja metra. Pachnie kwiatami.', 'An old subway station. It smells of flowers.'),
  A(O('Дюк', 'Duke', 'Duke'), 'Ти — ласиця Дюк. Напиши, кому ти продав квіти', 'Jesteś łasicą Duke. Napisz, komu sprzedałeś kwiaty', 'You are Duke the weasel. Write about who you sold the flowers to', O('Я продав квіти… Він був… Я не знав…', 'Sprzedałem kwiaty… On był… Nie wiedziałem…', 'I sold the flowers to… He was… I didn\'t know…')))

L(26, [O('Метро. Вагон. Лабораторія.', 'Metro. Wagon. Laboratorium.', 'The subway. A carriage. A lab.'), O('Барани роблять сині кульки. Це отрута!', 'Barany robią niebieskie kulki. To trucizna!', 'Rams are making blue pellets. It\'s poison!')],
  CH(O('Барани бачать вас. Що робимо?', 'Barany was widzą. Co robimy?', 'The rams see you. What do we do?'),
     X(O('Беремо кейс і їдемо!', 'Bierzemy walizkę i jedziemy!', 'We take the case and drive!'), O('Вагон мчить у тунель!', 'Wagon pędzi do tunelu!', 'The carriage races into the tunnel!'), O('Ви взяли кейс з доказами. Вагон мчить!', 'Wzięliście walizkę z dowodami. Wagon pędzi!', 'You took the case with the evidence. The carriage is speeding!')),
     X(O('Фотографуємо й тікаємо.', 'Robimy zdjęcia i uciekamy.', 'We take photos and run.'), O('Фото є, але барани біжать!', 'Zdjęcia są, ale barany biegną!', 'You have photos, but the rams are coming!'), O('У тебе є фото лабораторії. Це важливий доказ.', 'Masz zdjęcia laboratorium. To ważny dowód.', 'You have photos of the lab. It\'s important evidence.'))),
  O('Тунель. Поїзд іде просто на вас!', 'Tunel. Pociąg jedzie prosto na was!', 'The tunnel. A train is coming straight at you!'),
  A(O('ти', 'ty', 'you'), 'Напиши, що ви знайшли в лабораторії', 'Napisz, co znaleźliście w laboratorium', 'Write about what you found in the lab', O('У вагоні були… Вони робили… Ми взяли…', 'W wagonie były… Robiły… Wzięliśmy…', 'In the carriage there were… They were making… We took…')))

L(27, [O('Тунель. Світло. Поїзд!', 'Tunel. Światło. Pociąg!', 'The tunnel. A light. A train!'), O('«Стрибайте!» — кричить Джуді.', '„Skaczcie!” — krzyczy Judy.', '“Jump!” shouts Judy.')],
  CH(O('Ви стрибаєте. Кейс у твоїх лапах. Що далі?', 'Skaczecie. Walizka jest w twoich łapach. Co dalej?', 'You jump. The case is in your paws. What next?'),
     X(O('Тримаю кейс міцно.', 'Mocno trzymam walizkę.', 'I hold the case tight.'), O('Кейс цілий!', 'Walizka jest cała!', 'The case is safe!'), O('Ти врятував кейс з доказами!', 'Uratowałeś walizkę z dowodami!', 'You saved the case with the evidence!')),
     X(O('Допомагаю Ніку встати.', 'Pomagam Nickowi wstać.', 'I help Nick get up.'), O('Нік: «Дякую, партнере».', 'Nick: „Dzięki, partnerze”.', 'Nick: “Thanks, partner.”'), O('Нік назвав тебе партнером.', 'Nick nazwał cię partnerem.', 'Nick called you his partner.'))),
  O('Темна станція. Як дістатися до мерії?', 'Ciemna stacja. Jak dostać się do ratusza?', 'A dark station. How do we get to City Hall?'),
  A(O('Джуді', 'Judy', 'Judy'), 'Ти — Джуді. Напиши про стрибок з поїзда', 'Jesteś Judy. Napisz o skoku z pociągu', 'You are Judy. Write about jumping off the train', O('Поїзд їхав… Я крикнула… Ми…', 'Pociąg jechał… Krzyknęłam… My…', 'The train was coming… I shouted… We…')))

L(28, [O('Темна станція. Мапа на стіні.', 'Ciemna stacja. Mapa na ścianie.', 'A dark station. A map on the wall.'), O('Мерія далеко. Кейс важкий.', 'Ratusz jest daleko. Walizka jest ciężka.', 'City Hall is far. The case is heavy.')],
  CH(O('Як ми йдемо до мерії?', 'Jak idziemy do ratusza?', 'How do we get to City Hall?'),
     X(O('Через музей — він близько.', 'Przez muzeum — jest blisko.', 'Through the museum. It\'s close.'), O('Музей темний і тихий.', 'Muzeum jest ciemne i ciche.', 'The museum is dark and quiet.'), O('Ти обрав шлях через музей. Там чекає Белвезер.', 'Wybrałeś drogę przez muzeum. Czeka tam Bellwether.', 'You chose the way through the museum. Bellwether is waiting there.')),
     X(O('Дзвонимо шефу Боґо.', 'Dzwonimy do komendanta Bogo.', 'We call Chief Bogo.'), O('Боґо: «Іду!»', 'Bogo: „Jadę!”', 'Bogo: “On my way!”'), O('Ти подзвонив шефу Боґо. Він уже їде.', 'Zadzwoniłeś do komendanta Bogo. Już jedzie.', 'You called Chief Bogo. He\'s on his way.'))),
  O('Музей. Скелети динозаврів. І Белвезер.', 'Muzeum. Szkielety dinozaurów. I Bellwether.', 'The museum. Dinosaur skeletons. And Bellwether.'),
  A(O('ти', 'ty', 'you'), 'Напиши дорогу до мерії', 'Napisz drogę do ratusza', 'Write the way to City Hall', O('Спочатку ми йдемо… Потім… Нарешті…', 'Najpierw idziemy… Potem… W końcu…', 'First we go… Then… Finally…')))

L(29, [O('Музей. Темно. Тихо.', 'Muzeum. Ciemno. Cicho.', 'The museum. Dark. Quiet.'), O('Белвезер з пістолетом: «Дайте кейс».', 'Bellwether z pistoletem: „Dajcie walizkę”.', 'Bellwether with a dart gun: “Give me the case.”')],
  CH(O('Белвезер стріляє в Ніка. Що ти робиш?', 'Bellwether strzela do Nicka. Co robisz?', 'Bellwether shoots at Nick. What do you do?'),
     X(O('Довіряю плану Джуді.', 'Ufam planowi Judy.', 'I trust Judy\'s plan.'), O('Нік «дикий»… але підморгує.', 'Nick jest „dziki”… ale mruga.', 'Nick is “wild”… but he winks.'), O('Ти довіряв плану. Це були чорниці!', 'Ufałeś planowi. To były jagody!', 'You trusted the plan. It was blueberries!')),
     X(O('Кричу: «Ні!»', 'Krzyczę: „Nie!”', 'I shout: “No!”'), O('Белвезер сміється.', 'Bellwether się śmieje.', 'Bellwether laughs.'), O('Ти кричав — і Белвезер повірила, що план спрацював.', 'Krzyczałeś — i Bellwether uwierzyła, że plan się udał.', 'You shouted, and Bellwether believed her plan had worked.'))),
  O('Чорниці замість отрути. Запис усього.', 'Jagody zamiast trucizny. Nagranie wszystkiego.', 'Blueberries instead of poison. A recording of everything.'),
  A(O('Белвезер', 'Bellwether', 'Bellwether'), 'Ти — Белвезер. Напиши свій план', 'Jesteś Bellwether. Napisz swój plan', 'You are Bellwether. Write your plan', O('Хижаки великі, але… Я хотіла… Але кролиця…', 'Drapieżniki są duże, ale… Chciałam… Ale króliczka…', 'Predators are big, but… I wanted… But the rabbit…')))

L(30, [O('«Ти щойно все сказала», — каже Джуді.', '„Właśnie wszystko powiedziałaś” — mówi Judy.', '“You just told us everything,” says Judy.'), O('У її лапі — ручка-диктофон.', 'W jej łapie — długopis-dyktafon.', 'In her paw: a recording pen.')],
  CH(O('Поліція приїжджає. Кому ти віддаєш запис?', 'Przyjeżdża policja. Komu dajesz nagranie?', 'The police arrive. Who do you give the recording to?'),
     X(O('Шефу Боґо.', 'Komendantowi Bogo.', 'Chief Bogo.'), O('Боґо: «Добра робота, кадете».', 'Bogo: „Dobra robota, kadecie”.', 'Bogo: “Good work, cadet.”'), O('Боґо похвалив тебе. Ти — хороший кадет.', 'Bogo cię pochwalił. Jesteś dobrym kadetem.', 'Bogo praised you. You\'re a good cadet.')),
     X(O('Джуді — це її перемога.', 'Judy — to jej zwycięstwo.', 'Judy. It\'s her victory.'), O('Джуді обіймає тебе.', 'Judy cię przytula.', 'Judy hugs you.'), O('Ти віддав перемогу Джуді. Вона цього не забуде.', 'Oddałeś zwycięstwo Judy. Nie zapomni tego.', 'You gave the victory to Judy. She won\'t forget.'))),
  O('Лікарня. Хижакам стає краще.', 'Szpital. Drapieżnikom jest lepiej.', 'The hospital. The predators are getting better.'),
  A(O('шеф Боґо', 'komendant Bogo', 'Chief Bogo'), 'Ти — шеф Боґо. Напиши звіт про Белвезер', 'Jesteś komendantem Bogo. Napisz raport o Bellwether', 'You are Chief Bogo. Write a report about Bellwether', O('Офіцер Гопс… Белвезер… Тепер місто…', 'Oficer Hopps… Bellwether… Teraz miasto…', 'Officer Hopps… Bellwether… Now the city…')))

L(31, [O('Лікарня. Ліки працюють.', 'Szpital. Lekarstwo działa.', 'The hospital. The cure works.'), O('Тигри, ведмеді, ягуари йдуть додому.', 'Tygrysy, niedźwiedzie, jaguary idą do domu.', 'Tigers, bears and jaguars are going home.')],
  CH(O('Місіс Видренко обіймає чоловіка. Що ти робиш?', 'Pani Wydrzyńska przytula męża. Co robisz?', 'Mrs Otterton hugs her husband. What do you do?'),
     X(O('Фотографую для газети.', 'Robię zdjęcie do gazety.', 'I take a photo for the paper.'), O('Фото на першій сторінці!', 'Zdjęcie na pierwszej stronie!', 'The photo is on the front page!'), O('Твоє фото було на першій сторінці газети.', 'Twoje zdjęcie było na pierwszej stronie gazety.', 'Your photo was on the front page.')),
     X(O('Просто всміхаюся.', 'Po prostu się uśmiecham.', 'I just smile.'), O('Місіс Видренко дякує тобі.', 'Pani Wydrzyńska ci dziękuje.', 'Mrs Otterton thanks you.'), O('Місіс Видренко надіслала тобі листівку з подякою.', 'Pani Wydrzyńska przysłała ci kartkę z podziękowaniem.', 'Mrs Otterton sent you a thank-you card.'))),
  O('Кімната доказів. Чиї це речі?', 'Pokój dowodów. Czyje to rzeczy?', 'The evidence room. Whose things are these?'),
  A(O('місіс Видренко', 'pani Wydrzyńska', 'Mrs Otterton'), 'Ти — місіс Видренко. Напиши подяку поліції', 'Jesteś panią Wydrzyńską. Napisz podziękowanie dla policji', 'You are Mrs Otterton. Write a thank-you note to the police', O('Дорогі офіцери! Мій чоловік… Дякую…', 'Drodzy oficerowie! Mój mąż… Dziękuję…', 'Dear officers, my husband… Thank you…')))

L(32, [O('Кімната доказів. Полиці, коробки.', 'Pokój dowodów. Półki, pudła.', 'The evidence room. Shelves, boxes.'), O('Морквяна ручка Джуді. Ріжок Ніка. Чиє що?', 'Długopis-marchewka Judy. Rożek Nicka. Co czyje?', 'Judy\'s carrot pen. Nick\'s cone. Whose is what?')],
  CH(O('Боґо дає Нікові нову форму. Що ти кажеш?', 'Bogo daje Nickowi nowy mundur. Co mówisz?', 'Bogo gives Nick a new uniform. What do you say?'),
     X(O('Тобі пасує!', 'Pasuje ci!', 'It suits you!'), O('Нік уперше без слів.', 'Nick pierwszy raz nie ma słów.', 'For the first time Nick has no words.'), O('Ти сказав, що форма Нікові пасує. Він носить її з гордістю.', 'Powiedziałeś, że mundur pasuje Nickowi. Nosi go z dumą.', 'You said the uniform suits Nick. He wears it proudly.')),
     X(O('Тепер ти не хитрий лис!', 'Teraz nie jesteś sprytnym lisem!', 'Now you\'re not a sly fox!'), O('Нік: «Трохи хитрий».', 'Nick: „Trochę sprytny”.', 'Nick: “A little bit sly.”'), O('Нік досі «трохи хитрий». Але тепер — поліцейський.', 'Nick wciąż jest „trochę sprytny”. Ale teraz jest policjantem.', 'Nick is still “a bit sly”. But now he\'s a cop.'))),
  O('Місяць потому. Місто змінюється.', 'Miesiąc później. Miasto się zmienia.', 'A month later. The city is changing.'),
  A(O('Нік', 'Nick', 'Nick'), 'Ти — Нік. Напиши про свою нову форму', 'Jesteś Nickiem. Napisz o swoim nowym mundurze', 'You are Nick. Write about your new uniform', O('Моя форма… Я ніколи не думав… Тепер я…', 'Mój mundur… Nigdy nie myślałem… Teraz…', 'My uniform… I never thought… Now I…')))

L(33, [O('Місто місяць потому. Звірі знову разом.', 'Miasto miesiąc później. Zwierzęta znowu razem.', 'The city a month later. The animals are together again.'), O('Ти пишеш статтю: «Раніше — тепер».', 'Piszesz artykuł: „Kiedyś — teraz”.', 'You\'re writing an article: “Before and now”.')],
  CH(O('Яку назву ти даєш статті?', 'Jaki tytuł dajesz artykułowi?', 'What title do you give the article?'),
     X(O('«Будь-хто може бути ким завгодно».', '„Każdy może być kimkolwiek”.', '“Anyone can be anything.”'), O('Боґо читає й киває.', 'Bogo czyta i kiwa głową.', 'Bogo reads it and nods.'), O('Твоя стаття висить в академії.', 'Twój artykuł wisi w akademii.', 'Your article hangs on the wall at the academy.')),
     X(O('«Місто без страху».', '„Miasto bez strachu”.', '“A city without fear.”'), O('Когтеславський плаче від щастя.', 'Pazurian płacze ze szczęścia.', 'Clawhauser cries with happiness.'), O('Когтеславський роздав твою статтю всім.', 'Pazurian rozdał twój artykuł wszystkim.', 'Clawhauser gave your article to everyone.'))),
  O('Випускний в академії. Новий партнер — Нік!', 'Zakończenie w akademii. Nowy partner — Nick!', 'Graduation at the academy. A new partner: Nick!'),
  A(O('Когтеславський', 'Pazurian', 'Clawhauser'), 'Ти — Когтеславський. Напиши, що змінилося у відділку', 'Jesteś Pazurianem. Napisz, co zmieniło się na komisariacie', 'You are Clawhauser. Write about what has changed at the station', O('Раніше… Тепер… Я люблю…', 'Kiedyś… Teraz… Uwielbiam…', 'Before… Now… I love…')))

L(34, [O('Випускний. Шапки летять у небо.', 'Zakończenie. Czapki lecą w niebo.', 'Graduation. Hats fly into the sky.'), O('Джуді вручає Нікові значок.', 'Judy wręcza Nickowi odznakę.', 'Judy pins a badge on Nick.')],
  CH(O('Боґо кличе: «Хопс! Вайлд! І ти, кадете!» Що ти кажеш?', 'Bogo woła: „Hopps! Wilde! I ty, kadecie!” Co mówisz?', 'Bogo calls: “Hopps! Wilde! And you, cadet!” What do you say?'),
     X(O('Готовий!', 'Gotowy!', 'Ready!'), O('Боґо: «Перша справа — швидкість!»', 'Bogo: „Pierwsza sprawa — prędkość!”', 'Bogo: “First case: speeding!”'), O('Ти був готовий до першої справи.', 'Byłeś gotowy na pierwszą sprawę.', 'You were ready for your first case.')),
     X(O('Так, сер!', 'Tak jest!', 'Yes, sir!'), O('Нік сміється: «Який серйозний!»', 'Nick się śmieje: „Jaki poważny!”', 'Nick laughs: “So serious!”'), O('Нік досі передражнює твоє «Так, сер!»', 'Nick wciąż przedrzeźnia twoje „Tak jest!”', 'Nick still copies your “Yes, sir!”'))),
  O('Перша справа: хтось дуже швидко їде!', 'Pierwsza sprawa: ktoś jedzie bardzo szybko!', 'The first case: someone is driving very fast!'),
  A(O('Джуді', 'Judy', 'Judy'), 'Ти — Джуді. Напиши про випускний Ніка', 'Jesteś Judy. Napisz o zakończeniu Nicka', 'You are Judy. Write about Nick\'s graduation', O('Сьогодні Нік… Я дала йому… Ми будемо…', 'Dziś Nick… Dałam mu… Będziemy…', 'Today Nick… I gave him… We will…')))

L(35, [O('Погоня! Червона машина. Дуже швидко!', 'Pościg! Czerwony samochód. Bardzo szybko!', 'A chase! A red car. Very fast!'), O('Хто за кермом?', 'Kto prowadzi?', 'Who\'s driving?')],
  CH(O('Машина зупиняється. За кермом — Флеш! Що ти кажеш?', 'Samochód się zatrzymuje. Za kierownicą — Flash! Co mówisz?', 'The car stops. At the wheel: Flash! What do you say?'),
     X(O('Флеш… ти… дуже… швидкий!', 'Flash… jesteś… bardzo… szybki!', 'Flash… you\'re… very… fast!'), O('Флеш… усміхається… повільно.', 'Flash… uśmiecha się… powoli.', 'Flash… smiles… slowly.'), O('Ти сказав Флешу, що він швидкий. Він досі усміхається.', 'Powiedziałeś Flashowi, że jest szybki. Wciąż się uśmiecha.', 'You told Flash he was fast. He\'s still smiling.')),
     X(O('Ось штраф!', 'Oto mandat!', 'Here\'s your ticket!'), O('Флеш бере штраф… дуже… повільно.', 'Flash bierze mandat… bardzo… powoli.', 'Flash takes the ticket… very… slowly.'), O('Ти виписав штраф найповільнішому водієві міста.', 'Wypisałeś mandat najwolniejszemu kierowcy w mieście.', 'You gave a ticket to the slowest driver in the city.'))),
  O('Великий концерт Ґазель. Останній іспит.', 'Wielki koncert Gazelli. Ostatni sprawdzian.', 'Gazelle\'s big concert. The last test.'),
  A(O('Флеш', 'Flash', 'Flash'), 'Ти — Флеш. Напиши про свою швидку машину', 'Jesteś Flashem. Napisz o swoim szybkim samochodzie', 'You are Flash. Write about your fast car', O('Моя… машина… дуже… Я люблю…', 'Mój… samochód… jest… Lubię…', 'My… car… is… very… I love…')))

L(36, [O('Концерт. Світло, музика, всі звірі разом.', 'Koncert. Światła, muzyka, wszystkie zwierzęta razem.', 'A concert. Lights, music, all the animals together.'), O('Ґазель співає. Джуді й Нік танцюють.', 'Gazella śpiewa. Judy i Nick tańczą.', 'Gazelle is singing. Judy and Nick are dancing.')],
  CH(O('Ґазель кличе тебе на сцену. Що ти робиш?', 'Gazella woła cię na scenę. Co robisz?', 'Gazelle calls you up on stage. What do you do?'),
     X(O('Іду й танцюю!', 'Idę i tańczę!', 'I go and dance!'), O('Усе місто танцює з тобою.', 'Całe miasto tańczy z tobą.', 'The whole city dances with you.'), O('Ти танцював на сцені з Ґазель. Місто тебе пам\'ятає.', 'Tańczyłeś na scenie z Gazellą. Miasto cię pamięta.', 'You danced on stage with Gazelle. The city remembers you.')),
     X(O('Кличу Джуді й Ніка.', 'Wołam Judy i Nicka.', 'I call Judy and Nick.'), O('Ви троє на сцені!', 'Wasza trójka na scenie!', 'The three of you on stage!'), O('Ви троє танцювали на сцені. Найкраща команда!', 'Wasza trójka tańczyła na scenie. Najlepsza drużyna!', 'The three of you danced on stage. The best team!'))),
  O('Кінець історії. Але в Зоотрополісі будь-хто може бути ким завгодно.', 'Koniec historii. Ale w Zwierzogrodzie każdy może być kimkolwiek.', 'The end of the story. But in Zootopia, anyone can be anything.'),
  A(O('ти', 'ty', 'you'), 'Напиши про свій рік у Зоотрополісі', 'Napisz o swoim roku w Zwierzogrodzie', 'Write about your year in Zootopia', O('Спочатку я був… Потім… Тепер я…', 'Najpierw byłem… Potem… Teraz…', 'At first I was… Then… Now I…'), 45))

INTERRO = {
 10: ('Як згадує|Yax wspomina|Yax remembers',
      'Як: «Так, видра була тут. Вона сіла в білу машину. Велику. Номер: 29THD03. Водій — великий кіт. Ягуар. Його звати Манчас».|Yax: „Tak, wydra tu była. Wsiadła do białego samochodu. Dużego. Numer: 29THD03. Kierowca — duży kot. Jaguar. Nazywa się Manchas”.|Yax: “Yeah, the otter was here. He got into a white car. A big one. The number: 29THD03. The driver was a big cat. A jaguar. His name is Manchas.”',
      [(O('Якого кольору машина?', 'Jakiego koloru jest samochód?', 'What colour is the car?'), [O('Біла', 'Biały', 'White'), O('Червона', 'Czerwony', 'Red'), O('Чорна', 'Czarny', 'Black')]),
       (O('Хто водій?', 'Kto jest kierowcą?', 'Who is the driver?'), [O('Ягуар', 'Jaguar', 'A jaguar'), O('Ведмідь', 'Niedźwiedź', 'A bear'), O('Лис', 'Lis', 'A fox')]),
       (O('Яке питання правильне?', 'Które pytanie jest poprawne?', 'Which question is correct?'), [O('Де живе Манчас?', 'Gdzie mieszka Manchas?', 'Where does Manchas live?'), O('Де Манчас живе є?', 'Gdzie Manchas mieszka jest?', 'Where Manchas does live?'), O('Манчас де живе чи?', 'Manchas gdzie mieszka czy?', 'Manchas where live?')]),
       (O('Що ми шукаємо далі?', 'Czego szukamy dalej?', 'What do we look for next?'), [O('Номер машини', 'Numer samochodu', 'The car number'), O('Морозиво', 'Lody', 'Ice cream'), O('Квитки на потяг', 'Bilety na pociąg', 'Train tickets')])]),
}
