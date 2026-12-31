/* בנק שאלות JavaScript בסיסי — מותאם לפרויקט במדעי המחשב */
window.JS_BANK = [
  // === משתנים וטיפוסים ===
  {
    id: 'js_01',
    topic: 'משתנים וטיפוסים',
    type: 'mcq',
    question: 'מה ההבדל העיקרי בין let ל-const ב-JavaScript?',
    options: [
      'const לא מאפשר השמה מחדש של המשתנה, ו-let כן מאפשר',
      'let עובד רק למספרים ו-const רק למחרוזות',
      'const איטי יותר מ-let',
      'אין שום הבדל ביניהם'
    ],
    answerIndex: 0,
    hint: 'const מגיע מהמילה constant (קבוע).',
    explanation: 'ב-const אי אפשר לעשות השמה מחדש למשתנה (למשל x = 5 תזרוק שגיאה). הכלל הנפוץ: משתמשים ב-const כברירת מחדל, וב-let רק כשערך המשתנה באמת צריך להשתנות.'
  },
  {
    id: 'js_02',
    topic: 'משתנים וטיפוסים',
    type: 'mcq',
    question: 'מה יודפס לקונסול אחרי הרצת הקוד הבא?',
    code: 'console.log(5 == "5");\nconsole.log(5 === "5");',
    options: ['true ואז false', 'false ואז false', 'true ואז true', 'false ואז true'],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'שלושה סימני שווה (===) בודקים גם ערך וגם טיפוס.',
    explanation: 'האופרטור == ממיר טיפוסים אוטומטית (ולכן 5 שווה ל-"5"), בעוד === בודק שוויון קשיח (ערך + טיפוס), ולכן מחזיר false. תמיד עדיף להשתמש ב-===.'
  },
  {
    id: 'js_03',
    topic: 'משתנים וטיפוסים',
    type: 'mcq',
    question: 'איך משרשרים משתנה name לתוך מחרוזת בצורה נקייה עם Template Literal?',
    options: [
      '`שלום ${name}`',
      '"שלום ${name}"',
      '\'שלום {name}\'',
      '`שלום (name)`'
    ],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'משתמשים בגרש הפוך (backtick) וב-${...}.',
    explanation: 'Template Literals נכתבים בתוך backticks (`...`) ומאפשרים לשלב משתנים או ביטויים בעזרת ${...}.'
  },
  {
    id: 'js_04',
    topic: 'משתנים וטיפוסים',
    type: 'open',
    question: 'מה ההבדל בין undefined ל-null ב-JavaScript?',
    keywords: [
      ['undefined', 'לא הושם', 'לא קיבל ערך', 'אוטומטי'],
      ['null', 'בכוונה', 'ריק', 'מפורש']
    ],
    minMatch: 2,
    hint: 'אחד קורה אוטומטית כשאין ערך, ואת השני המתכנתת כותבת בכוונה.',
    modelAnswer: 'undefined אומר שמשתנה הוגדר אבל עדיין לא קיבל ערך (ברירת מחדל של JS).\nnull הוא ערך שהמתכנתת שמה בכוונה כדי לציין "כרגע אין כאן ערך / ריק במכוון".'
  },

  // === תנאים ולולאות ===
  {
    id: 'js_05',
    topic: 'תנאים ולולאות',
    type: 'mcq',
    question: 'מה יודפס לקונסול?',
    code: 'const score = 85;\nconst msg = score >= 90 ? "מצוין" : "טוב מאוד";\nconsole.log(msg);',
    options: ['טוב מאוד', 'מצוין', 'true', '85'],
    answerIndex: 0,
    hint: 'זהו האופרטור הטרנארי: תנאי ? אם_אמת : אם_שקר.',
    explanation: 'מכיוון ש-85 קטן מ-90, התנאי הוא false ולכן נבחר הערך שאחרי הנקודתיים: "טוב מאוד".'
  },
  {
    id: 'js_06',
    topic: 'תנאים ולולאות',
    type: 'mcq',
    question: 'כמה פעמים תרוץ הלולאה הבאה?',
    code: 'for (let i = 0; i < 4; i++) {\n  console.log(i);\n}',
    options: ['4 פעמים (0, 1, 2, 3)', '5 פעמים (0 עד 4)', '3 פעמים (1, 2, 3)', 'אינסוף פעמים'],
    answerIndex: 0,
    hint: 'שימי לב לתנאי i < 4 (קטן ממש, לא קטן-שווה).',
    explanation: 'i מתחיל מ-0 ועולה עד 3 (כש-i מגיע ל-4 התנאי i < 4 נהיה false והלולאה עוצרת). סה״כ 4 איטרציות.'
  },
  {
    id: 'js_07',
    topic: 'תנאים ולולאות',
    type: 'mcq',
    question: 'איזה מהערכים הבאים נחשב falsy (שקרי בתוך if) ב-JavaScript?',
    options: ['"" (מחרוזת ריקה)', '"false"', '[] (מערך ריק)', '1'],
    answerIndex: 0,
    hint: 'ערכי falsy ב-JS הם: false, 0, "", null, undefined, NaN.',
    explanation: 'מחרוזת ריקה "" היא falsy. זהירות: מערך ריק [] והמחרוזת "false" הם דווקא truthy!'
  },
  {
    id: 'js_08',
    topic: 'תנאים ולולאות',
    type: 'open',
    question: 'מה יודפס בקוד הבא? (כתבי את המספר הסופי)',
    code: 'let sum = 0;\nfor (const n of [3, 5, 2]) {\n  sum += n;\n}\nconsole.log(sum);',
    keywords: [['10']],
    minMatch: 1,
    hint: 'לולאת for...of עוברת על כל איבר במערך ומחברת אותו ל-sum.',
    modelAnswer: 'יודפס 10 (כי 3 + 5 + 2 = 10).'
  },

  // === פונקציות ===
  {
    id: 'js_09',
    topic: 'פונקציות',
    type: 'mcq',
    question: 'מה תחזיר הקריאה add(4, 3)?',
    code: 'const add = (a, b) => a + b;\nconsole.log(add(4, 3));',
    options: ['7', '43', 'undefined', 'שגיאת תחביר'],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'בפונקציית חץ בשורה אחת בלי סוגריים מסולסלים, הערך מוחזר אוטומטית.',
    explanation: 'Arrow function ללא { } מחזירה אוטומטית את תוצאת הביטוי, לכן add(4, 3) מחזיר 7.'
  },
  {
    id: 'js_10',
    topic: 'פונקציות',
    type: 'mcq',
    question: 'מה יודפס בקוד הבא?',
    code: 'function double(x) {\n  x * 2;\n}\nconsole.log(double(5));',
    options: ['undefined', '10', '5', '0'],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'בדקי אם יש מילת return בתוך הפונקציה!',
    explanation: 'באג קלאסי! בלי המילה return, הפונקציה מחשבת x * 2 אבל לא מחזירה כלום — ולכן התוצאה היא undefined.'
  },
  {
    id: 'js_11',
    topic: 'פונקציות',
    type: 'open',
    question: 'כתבי פונקציית חץ (arrow function) קצרה בשם isEven שמקבלת מספר n ומחזירה true אם הוא זוגי.',
    keywords: [
      ['=>'],
      ['% 2 === 0', '%2===0', '% 2 == 0', '%2==0']
    ],
    minMatch: 2,
    hint: 'משתמשים באופרטור מודולו (%) ובחץ =>.',
    modelAnswer: 'const isEven = (n) => n % 2 === 0;'
  },

  // === מערכים ואובייקטים ===
  {
    id: 'js_12',
    topic: 'מערכים ואובייקטים',
    type: 'mcq',
    question: 'מה יודפס לקונסול?',
    code: 'const nums = [2, 4, 6];\nconst doubled = nums.map(n => n * 2);\nconsole.log(doubled[1]);',
    options: ['8', '4', '12', '2'],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'map יוצר מערך חדש [4, 8, 12], והאינדקסים מתחילים מ-0.',
    explanation: 'nums.map מכפיל כל איבר ב-2 ומחזיר [4, 8, 12]. האיבר באינדקס 1 הוא 8.'
  },
  {
    id: 'js_13',
    topic: 'מערכים ואובייקטים',
    type: 'mcq',
    question: 'איזו פעולה מחזירה מערך חדש רק עם המספרים הגדולים מ-10?',
    code: 'const arr = [5, 12, 8, 20];',
    options: [
      'arr.filter(x => x > 10)',
      'arr.map(x => x > 10)',
      'arr.push(x > 10)',
      'arr.pop(10)'
    ],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'אנחנו רוצים "לסנן" איברים מהמערך.',
    explanation: 'filter מסנן ומחזיר מערך חדש רק עם האיברים שעבורם התנאי מחזיר true (במקרה הזה [12, 20]). map היה מחזיר [false, true, false, true].'
  },
  {
    id: 'js_14',
    topic: 'מערכים ואובייקטים',
    type: 'mcq',
    question: 'איך ניגשים לציון (grade) של התלמידה באובייקט הבא?',
    code: 'const student = { name: "Shelly", grade: 98 };',
    options: ['student.grade', 'student[1]', 'grade.student', 'student->grade'],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'באובייקטים ניגשים לשדה עם נקודה או עם סוגריים מרובעים ומחרוזת.',
    explanation: 'ניגשים למאפיין של אובייקט בעזרת student.grade (או student["grade"]).'
  },
  {
    id: 'js_15',
    topic: 'מערכים ואובייקטים',
    type: 'open',
    question: 'מה עושה הפעולה arr.push("hello") ומה יקרה ל-arr.length?',
    keywords: [
      ['סוף', 'מוסיף', 'מוסיפה'],
      ['גדל', 'עולה', '1']
    ],
    minMatch: 2,
    hint: 'push דוחף איבר חדש לקצה המערך.',
    modelAnswer: 'arr.push("hello") מוסיפה את "hello" לסוף המערך, וכתוצאה מכך arr.length גדל ב-1.'
  },
  {
    id: 'js_16',
    topic: 'מערכים ואובייקטים',
    type: 'mcq',
    question: 'מה יודפס בקוד הבא?',
    code: 'const items = ["a", "b", "c"];\nconsole.log(items[items.length - 1]);',
    options: ['"c"', '"b"', 'undefined', '3'],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'length הוא 3, אז length - 1 הוא 2.',
    explanation: 'items[items.length - 1] זו הדרך הקלאסית לגשת לאיבר האחרון במערך (אינדקס 2 = "c").'
  },

  // === DOM, אירועים ושמירה בדפדפן ===
  {
    id: 'js_17',
    topic: 'DOM ואירועים',
    type: 'mcq',
    question: 'איך מאזינים ללחיצה על כפתור btn בצורה התקנית ב-JavaScript?',
    options: [
      'btn.addEventListener("click", () => { ... })',
      'btn.listen("press", () => { ... })',
      'btn.onClickEvent(() => { ... })',
      'document.click(btn)'
    ],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'המתודה מתחילה ב-addEvent...',
    explanation: 'addEventListener("click", handler) היא הדרך הנקייה והמקובלת להגיב ללחיצות ולאירועים ב-DOM.'
  },
  {
    id: 'js_18',
    topic: 'DOM ואירועים',
    type: 'mcq',
    question: 'למה עדיף להשתמש ב-el.textContent במקום el.innerHTML כשמציגים טקסט שמשתמש הקליד?',
    options: [
      'כדי למנוע פרצת אבטחה (XSS) מהזרקת תגיות HTML/סקריפטים',
      'כי innerHTML לא עובד בעברית',
      'כי textContent צובע את הטקסט אוטומטית',
      'אין שום הבדל אבטחתי ביניהם'
    ],
    answerIndex: 0,
    hint: 'חשבי מה יקרה אם משתמש יקליד תגית <script> לתוך innerHTML.',
    explanation: 'textContent מתייחס לקלט כטקסט פשוט בלבד ולכן מונע XSS, בעוד innerHTML מפרש תגיות HTML ועלול להריץ קוד זדוני.'
  },
  {
    id: 'js_19',
    topic: 'DOM ואירועים',
    type: 'open',
    question: 'למה כותבים e.preventDefault() בתוך אירוע submit של טופס (<form>)?',
    keywords: [
      ['רענון', 'טעינה מחדש', 'שליחה', 'ברירת מחדל', 'לא יתרענן']
    ],
    minMatch: 1,
    hint: 'מה הדפדפן עושה אוטומטית כששולחים טופס HTML רגיל?',
    modelAnswer: 'e.preventDefault() עוצר את התנהגות ברירת המחדל של הדפדפן — שמרענן או עובר עמוד בשליחת טופס — וכך מאפשר לנו לטפל בנתונים ב-JavaScript בלי לאבד את מצב הדף.'
  },
  {
    id: 'js_20',
    topic: 'DOM ואירועים',
    type: 'mcq',
    question: 'איזו פקודה שולפת אלמנט אחד לפי ה-id שלו ב-HTML?',
    options: [
      'document.getElementById("chatLog")',
      'document.getElementsByClass("chatLog")',
      'window.findId("chatLog")',
      'html.select("#chatLog")'
    ],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'אפשר גם querySelector("#chatLog") או getElementById.',
    explanation: 'document.getElementById("chatLog") (וגם document.querySelector("#chatLog")) מחזירים את האלמנט עם ה-id המבוקש.'
  },
  {
    id: 'js_21',
    topic: 'DOM ואירועים',
    type: 'mcq',
    question: 'רוצים לשמור מערך tasks בתוך localStorage (ששומר רק מחרוזות). מה עושים לפני setItem?',
    options: [
      'JSON.stringify(tasks)',
      'JSON.parse(tasks)',
      'tasks.save()',
      'String.array(tasks)'
    ],
    optionsAreCode: true,
    answerIndex: 0,
    hint: 'stringify הופך אובייקט/מערך למחרוזת JSON; parse עושה את ההפך.',
    explanation: 'localStorage שומר רק טקסט, לכן ממירים למחרוזת עם JSON.stringify בשמירה, ומחזירים למערך/אובייקט עם JSON.parse בטעינה.'
  },
  {
    id: 'js_22',
    topic: 'DOM ואירועים',
    type: 'open',
    question: 'מה תפקיד המילה await בתוך פונקציית async (למשל כשעושים fetch לשרת)?',
    keywords: [
      ['מחכה', 'ממתינה', 'ממתין', 'promise', 'תשובה', 'יסיים']
    ],
    minMatch: 1,
    hint: 'תרגמי את המילה await מאנגלית — מה היא עושה לפני שהשורה הבאה רצה?',
    modelAnswer: 'await גורמת לפונקציית ה-async לחכות שהפעולה הא-סינכרונית (Promise, כמו fetch) תסתיים ותחזיר תוצאה, לפני שממשיכים לשורה הבאה — בלי לתקוע את שאר הדף.'
  }
];
