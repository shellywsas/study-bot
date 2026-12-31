/* Study Bot — True Conversational Chat & Quiz Engine (100% client-side, zero APIs) */
(() => {
  'use strict';

  const STORAGE_KEY = 'shelly_study_bot_v2';

  const SUBJECT_META = {
    civics: {
      title: 'בוט אזרחות',
      subtitle: 'מיקוד תשפ״ז (34281) · שאלי כל שאלה על החומר או בקשי שאתחיל לבחון אותך',
      themeColor: '#F2EADB',
      placeholder: 'שאלי משהו באזרחות (למשל: מה זה סטטוס קוו?) או כתבי "תבחן אותי"...',
      greeting: 'היי! אני כאן איתך באזרחות (מיקוד תשפ״ז).\nאפשר פשוט לדבר איתי ולשאול על כל מושג מהחומר — למשל "מה ההבדל בין הבחנה לאפליה?" או "תסביר על בג״ץ" — ואם בא לך תרגול, פשוט תגידי "תבחן אותי".'
    },
    js: {
      title: 'בוט JavaScript',
      subtitle: 'יסודות JS לפרויקט · שאלי על קוד, מערכים ו-DOM או בקשי תרגול',
      themeColor: '#E5EFE5',
      placeholder: 'שאלי משהו ב-JS (למשל: מה זה map? / מה ההבדל בין let ל-const?)...',
      greeting: 'היי! עברנו ל-JavaScript.\nשאלי אותי על כל נושא בסיסי לפרויקט (משתנים, פונקציות, map/filter, DOM, localStorage), או כתבי "תבחן אותי" לתרגול עם קטעי קוד.'
    },
    custom: {
      title: 'השאלות שלי',
      subtitle: 'תרגול על שאלות שהוספת בעצמך לכל מקצוע',
      themeColor: '#F2EADB',
      placeholder: 'כתבי "תבחן אותי" או פתחי "הוספת שאלה" מהתפריט...',
      greeting: 'ברוכה הבאה ל"השאלות שלי".\nכאן אפשר לתרגל שאלות שאת מוסיפה בעצמך (לכל מקצוע שתרצי) דרך כפתור "הוספת שאלה / גיבוי" בתפריט.'
    }
  };

  const defaultState = () => ({
    subject: 'civics',
    topic: 'הכל',
    mistakesOnly: false,
    streak: 0,
    answered: 0,
    correct: 0,
    mistakes: [],
    seenIds: [],
    customQuestions: []
  });

  let state = loadState();
  let activeQuestion = null; // null = free conversation mode
  let awaitingNext = false;
  let hintUsed = false;
  let isTyping = false;
  let typingTimer = null;

  const els = {
    html: document.documentElement,
    metaThemeColor: document.getElementById('metaThemeColor'),
    sidebar: document.getElementById('sidebar'),
    openSidebarBtn: document.getElementById('openSidebarBtn'),
    closeSidebarBtn: document.getElementById('closeSidebarBtn'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),
    subjectItems: Array.from(document.querySelectorAll('.subject-item')),
    topicList: document.getElementById('topicList'),
    sideStreak: document.getElementById('sideStreak'),
    sideScore: document.getElementById('sideScore'),
    sideMistakes: document.getElementById('sideMistakes'),
    appTitle: document.getElementById('appTitle'),
    appSubtitle: document.getElementById('appSubtitle'),
    statsPill: document.getElementById('statsPill'),
    chatLog: document.getElementById('chatLog'),
    quickChips: document.getElementById('quickChips'),
    chatForm: document.getElementById('chatForm'),
    chatInput: document.getElementById('chatInput'),
    sendBtn: document.getElementById('sendBtn'),
    openToolsBtn: document.getElementById('openToolsBtn'),
    clearChatBtn: document.getElementById('clearChatBtn'),
    closeToolsBtn: document.getElementById('closeToolsBtn'),
    toolsDialog: document.getElementById('toolsDialog'),
    addQuestionForm: document.getElementById('addQuestionForm'),
    qType: document.getElementById('qType'),
    openFields: document.getElementById('openFields'),
    mcqFields: document.getElementById('mcqFields'),
    formError: document.getElementById('formError'),
    exportBtn: document.getElementById('exportBtn'),
    importInput: document.getElementById('importInput'),
    resetProgressBtn: document.getElementById('resetProgressBtn'),
    confirmResetDialog: document.getElementById('confirmResetDialog'),
    srStatus: document.getElementById('srStatus')
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('shelly_study_bot_v1');
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        ...defaultState(),
        ...parsed,
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        seenIds: Array.isArray(parsed.seenIds) ? parsed.seenIds : [],
        customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : []
      };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      announce('לא ניתן לשמור נתונים מקומית בדפדפן.');
    }
  }

  function announce(text) {
    els.srStatus.textContent = '';
    requestAnimationFrame(() => {
      els.srStatus.textContent = text;
    });
  }

  function getBank(subject = state.subject) {
    if (subject === 'civics') return Array.isArray(window.CIVICS_BANK) ? window.CIVICS_BANK : [];
    if (subject === 'js') return Array.isArray(window.JS_BANK) ? window.JS_BANK : [];
    return state.customQuestions;
  }

  function getKnowledge() {
    return Array.isArray(window.KNOWLEDGE_BASE) ? window.KNOWLEDGE_BASE : [];
  }

  function getSubjectMistakeCount() {
    const ids = new Set(getBank().map(q => q.id));
    return state.mistakes.filter(id => ids.has(id)).length;
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[\u0591-\u05C7]/g, '')
      .replace(/[״"׳'`.,!?;:()\-–—?]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function closeMobileDrawer() {
    els.sidebar.classList.remove('is-open');
    els.drawerBackdrop.hidden = true;
  }

  function openMobileDrawer() {
    els.sidebar.classList.add('is-open');
    els.drawerBackdrop.hidden = false;
  }

  function updateChrome() {
    const meta = SUBJECT_META[state.subject] || SUBJECT_META.civics;
    els.html.dataset.theme = state.subject;
    els.appTitle.textContent = meta.title;
    els.appSubtitle.textContent = meta.subtitle;
    els.chatInput.placeholder = meta.placeholder;
    document.title = `${meta.title} · בוט לימודים`;
    els.metaThemeColor.setAttribute('content', meta.themeColor);

    const mCount = getSubjectMistakeCount();
    els.statsPill.textContent = `רצף ${state.streak} · ${state.correct}/${state.answered}`;
    els.sideStreak.textContent = String(state.streak);
    els.sideScore.textContent = `${state.correct} / ${state.answered}`;
    els.sideMistakes.textContent = String(mCount);

    els.subjectItems.forEach(item => {
      item.setAttribute('aria-pressed', String(item.dataset.subject === state.subject));
    });

    renderTopicList();
    renderQuickChips();
  }

  function renderTopicList() {
    const bank = getBank();
    const topics = ['הכל', ...Array.from(new Set(bank.map(q => q.topic)))];
    if (!topics.includes(state.topic)) state.topic = 'הכל';

    els.topicList.textContent = '';
    topics.forEach(topic => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'topic-btn';
      btn.textContent = topic;
      btn.setAttribute('aria-pressed', String(state.topic === topic));
      btn.addEventListener('click', () => {
        state.topic = topic;
        state.mistakesOnly = false;
        saveState();
        updateChrome();
        closeMobileDrawer();
        botReply(`עברנו לנושא: ${topic}.\nרוצה שאסביר לך עליו בקצרה, או שאתחיל ישר בשאלה?`);
      });
      els.topicList.appendChild(btn);
    });
  }

  function renderQuickChips() {
    els.quickChips.textContent = '';
    const mCount = getSubjectMistakeCount();

    const makeChip = (label, onClick, isPrimary = false) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (isPrimary ? ' is-primary' : '');
      btn.textContent = label;
      btn.addEventListener('click', onClick);
      els.quickChips.appendChild(btn);
    };

    if (awaitingNext) {
      makeChip('הבנתי · שאלה הבאה', () => {
        addUserMessage('הבנתי, שאלה הבאה');
        askQuestionFromChat();
      }, true);
      makeChip('חזרה לשיחה חופשית', () => {
        activeQuestion = null;
        awaitingNext = false;
        renderQuickChips();
        addUserMessage('בואי נחזור לשיחה');
        botReply('בכיף! שאלי אותי כל מה שבא לך, או תגידי כשתרצי עוד שאלה.');
      });
      return;
    }

    if (activeQuestion) {
      makeChip('רמז', () => {
        addUserMessage('תן לי רמז');
        showHint();
      });
      makeChip('דלג לשאלה הבאה', () => {
        addUserMessage('דלג');
        botReply(`סבבה, הנה התשובה בקצרה:\n${getAnswerSummary(activeQuestion)}`, 'דילוג', '', '', () => {
          askQuestionFromChat();
        });
      });
      makeChip('עצור תרגול', () => {
        activeQuestion = null;
        awaitingNext = false;
        renderQuickChips();
        addUserMessage('עצור תרגול');
        botReply('עצרנו את התרגול. אפשר לשאול אותי כל שאלה על החומר או סתם לדבר.');
      });
      return;
    }

    // Idle / Free conversation chips
    makeChip('תבחן אותי', () => {
      addUserMessage('תבחן אותי');
      askQuestionFromChat();
    }, true);

    if (state.subject === 'civics') {
      makeChip('הסבר על 8 העקרונות', () => sendUserPrompt('תסביר על 8 העקרונות'));
      makeChip('הבחנה מול אפליה', () => sendUserPrompt('מה ההבדל בין הבחנה לאפליה?'));
    } else if (state.subject === 'js') {
      makeChip('הסבר על map ו-filter', () => sendUserPrompt('תסביר לי על map ו-filter'));
      makeChip('let מול const', () => sendUserPrompt('מה ההבדל בין let ל-const?'));
    } else {
      makeChip('הוספת שאלה חדשה', () => els.toolsDialog.showModal());
    }

    if (mCount > 0) {
      makeChip(`חזרה על טעויות (${mCount})`, () => {
        addUserMessage('בואי נחזור על הטעויות שלי');
        state.mistakesOnly = true;
        saveState();
        updateChrome();
        askQuestionFromChat();
      });
    }
  }

  function scrollChatToBottom() {
    requestAnimationFrame(() => {
      els.chatLog.scrollTop = els.chatLog.scrollHeight;
    });
  }

  function addUserMessage(text) {
    const row = document.createElement('div');
    row.className = 'msg-row is-user';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    const p = document.createElement('p');
    p.className = 'bubble-text';
    p.textContent = text;
    bubble.appendChild(p);
    row.appendChild(bubble);
    els.chatLog.appendChild(row);
    scrollChatToBottom();
  }

  function createBotBubble(text, tag = '', variant = '', code = '') {
    const row = document.createElement('div');
    row.className = 'msg-row is-bot';
    const bubble = document.createElement('div');
    bubble.className = 'bubble' + (variant ? ` bubble-${variant}` : '');

    if (tag) {
      const tagEl = document.createElement('span');
      tagEl.className = 'bubble-tag';
      tagEl.textContent = tag;
      bubble.appendChild(tagEl);
    }

    const p = document.createElement('p');
    p.className = 'bubble-text';
    p.textContent = text;
    bubble.appendChild(p);

    if (code) {
      const pre = document.createElement('pre');
      pre.className = 'code-block';
      pre.setAttribute('dir', 'ltr');
      pre.setAttribute('lang', 'en');
      pre.textContent = code;
      bubble.appendChild(pre);
    }

    row.appendChild(bubble);
    els.chatLog.appendChild(row);
    scrollChatToBottom();
    return bubble;
  }

  function botReply(text, tag = '', variant = '', code = '', afterRender = null) {
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }

    // Remove any lingering typing indicator
    const oldTyping = els.chatLog.querySelector('[data-typing="true"]');
    if (oldTyping) oldTyping.remove();

    isTyping = true;
    const row = document.createElement('div');
    row.className = 'msg-row is-bot';
    row.dataset.typing = 'true';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    const dots = document.createElement('div');
    dots.className = 'typing-dots';
    dots.setAttribute('aria-label', 'הבוט מקליד');
    dots.append(document.createElement('span'), document.createElement('span'), document.createElement('span'));
    bubble.appendChild(dots);
    row.appendChild(bubble);
    els.chatLog.appendChild(row);
    scrollChatToBottom();

    typingTimer = setTimeout(() => {
      row.remove();
      isTyping = false;
      typingTimer = null;
      const rendered = createBotBubble(text, tag, variant, code);
      if (typeof afterRender === 'function') afterRender(rendered);
    }, 340);
  }

  function pickNextQuestion(preferredType = null) {
    let pool = getBank();
    if (state.topic !== 'הכל') {
      pool = pool.filter(q => q.topic === state.topic);
    }
    if (state.mistakesOnly) {
      const mSet = new Set(state.mistakes);
      pool = pool.filter(q => mSet.has(q.id));
    }
    if (preferredType) {
      const typed = pool.filter(q => q.type === preferredType);
      if (typed.length > 0) pool = typed;
    }
    if (pool.length === 0) return null;

    const unseen = pool.filter(q => !state.seenIds.includes(q.id));
    let candidates = unseen.length > 0 ? unseen : pool;
    if (unseen.length === 0) {
      const poolIds = new Set(pool.map(q => q.id));
      state.seenIds = state.seenIds.filter(id => !poolIds.has(id));
    }
    if (activeQuestion && candidates.length > 1) {
      candidates = candidates.filter(q => q.id !== activeQuestion.id);
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    state.seenIds.push(chosen.id);
    saveState();
    return chosen;
  }

  function askQuestionFromChat(preferredType = null) {
    const q = pickNextQuestion(preferredType);
    activeQuestion = q;
    awaitingNext = false;
    hintUsed = false;

    if (!q) {
      if (state.subject === 'custom' && state.customQuestions.length === 0) {
        renderQuickChips();
        botReply('עדיין אין לך שאלות אישיות שמורות. לחצי על "הוספת שאלה חדשה" למטה כדי להוסיף את הראשונה!');
        return;
      }
      if (state.mistakesOnly) {
        state.mistakesOnly = false;
        saveState();
        updateChrome();
        botReply('איזה יופי — ניקית את כל הטעויות בנושא הזה! 🏆 רוצה שאמשיך עם שאלה רגילה?');
        return;
      }
      renderQuickChips();
      botReply('לא מצאתי שאלות בנושא הזה כרגע. נסי לבחור "הכל" מהתפריט.');
      return;
    }

    renderQuickChips();
    const modeLabel = q.type === 'mcq' ? 'אמריקאי' : 'שאלה פתוחה';
    const tag = `${q.topic} · ${modeLabel}${state.mistakesOnly ? ' · חזרה על טעות' : ''}`;

    botReply(q.question, tag, '', q.code || '', (bubble) => {
      if (q.type === 'mcq' && Array.isArray(q.options)) {
        const grid = document.createElement('div');
        grid.className = 'options-grid';

        const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answerIndex }));
        for (let i = indexed.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
        }

        const buttons = [];
        indexed.forEach(item => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'opt-btn' + (q.optionsAreCode ? ' opt-code' : '');
          btn.textContent = item.text;
          btn.addEventListener('click', () => {
            if (awaitingNext || activeQuestion?.id !== q.id) return;
            buttons.forEach((b, idx) => {
              b.disabled = true;
              if (indexed[idx].isCorrect) b.classList.add('is-correct');
            });
            if (!item.isCorrect) btn.classList.add('is-wrong');
            handleMcqAnswer(q, item.text, item.isCorrect);
          });
          buttons.push(btn);
          grid.appendChild(btn);
        });

        bubble.appendChild(grid);
        scrollChatToBottom();
      }
    });
  }

  function recordOutcome(qId, outcome) {
    state.answered += 1;
    if (outcome === 'correct') {
      state.correct += 1;
      state.streak += 1;
      state.mistakes = state.mistakes.filter(id => id !== qId);
    } else {
      state.streak = 0;
      if (!state.mistakes.includes(qId)) state.mistakes.push(qId);
    }
    saveState();
    updateChrome();
  }

  function handleMcqAnswer(q, chosenText, isCorrect) {
    addUserMessage(chosenText);
    awaitingNext = true;
    if (isCorrect) {
      recordOutcome(q.id, 'correct');
      botReply(`✅ מדויק!\n\n${q.explanation}`, 'בדיקה', 'ok');
      announce('תשובה נכונה');
    } else {
      recordOutcome(q.id, 'wrong');
      const correctText = q.options[q.answerIndex];
      botReply(
        `❌ לא הפעם — שמרתי את השאלה לחזרה על טעויות.\n\nהתשובה הנכונה: ${correctText}\n\n${q.explanation}`,
        'בדיקה',
        'err'
      );
      announce('תשובה שגויה');
    }
    renderQuickChips();
  }

  function evaluateOpenAnswer(q, userInput) {
    const norm = normalizeText(userInput);
    const groups = Array.isArray(q.keywords) ? q.keywords : [];
    const matched = [];
    const missing = [];

    groups.forEach(group => {
      const variants = Array.isArray(group) ? group : [group];
      const hit = variants.some(v => norm.includes(normalizeText(v)));
      if (hit) matched.push(variants[0]);
      else missing.push(variants[0]);
    });

    const required = Math.max(1, Math.min(q.minMatch || groups.length, groups.length));
    if (matched.length >= required) return { status: 'correct', matched, missing };
    if (matched.length > 0) return { status: 'partial', matched, missing };
    return { status: 'wrong', matched, missing };
  }

  function handleOpenAnswer(q, userInput) {
    const res = evaluateOpenAnswer(q, userInput);
    awaitingNext = true;

    if (res.status === 'correct') {
      recordOutcome(q.id, 'correct');
      let msg = `✅ תשובה מצוינת! זיהיתי את הנקודות המרכזיות (${res.matched.join(', ')}).`;
      if (res.missing.length > 0) {
        msg += `\n\nטיפ לדיוק מלא: כדאי לציין גם ${res.missing.join(', ')}.`;
      }
      msg += `\n\nתשובה מלאה:\n${q.modelAnswer}`;
      botReply(msg, 'בדיקה', 'ok');
    } else if (res.status === 'partial') {
      recordOutcome(q.id, 'partial');
      botReply(
        `⚠️ כמעט — תשובה חלקית (שמרתי לחזרה).\n\n` +
        `מה צדקת: ${res.matched.join(', ')}.\n` +
        `מה חסר: ${res.missing.join(', ')}.\n\n` +
        `תשובה מלאה:\n${q.modelAnswer}`,
        'בדיקה',
        'warn'
      );
    } else {
      recordOutcome(q.id, 'wrong');
      botReply(
        `❌ חסרים כאן המושגים המרכזיים (שמרתי לחזרה).\n\n` +
        `מילות מפתח חשובות: ${res.missing.join(', ')}.\n\n` +
        `תשובה מלאה:\n${q.modelAnswer}`,
        'בדיקה',
        'err'
      );
    }
    renderQuickChips();
  }

  function getAnswerSummary(q) {
    return q.type === 'mcq' ? `${q.options[q.answerIndex]} — ${q.explanation}` : q.modelAnswer;
  }

  function showHint() {
    if (!activeQuestion || awaitingNext) {
      botReply('כרגע אין שאלה פתוחה. תגידי "תבחן אותי" אם בא לך שאלה חדשה!');
      return;
    }
    hintUsed = true;
    botReply(`💡 רמז: ${activeQuestion.hint || 'נסי לחשוב על המושג המרכזי בשאלה.'}`, 'רמז');
  }

  // Search Knowledge Base & Question Banks for free-form explanations
  function searchKnowledge(normText) {
    const tokens = normText.split(' ').filter(w => w.length >= 2);
    const kb = getKnowledge();

    let best = null;
    let bestScore = 0;

    kb.forEach(entry => {
      let score = 0;
      entry.triggers.forEach(tr => {
        const nt = normalizeText(tr);
        if (normText.includes(nt)) {
          score += nt.length >= 5 ? 6 : 4;
        } else {
          tokens.forEach(tok => {
            if (nt.includes(tok) && tok.length >= 3) score += 1.5;
          });
        }
      });
      if (entry.subject === state.subject && score > 0) score += 1;
      if (score > bestScore) {
        bestScore = score;
        best = entry;
      }
    });

    if (best && bestScore >= 3) {
      return { type: 'kb', entry: best };
    }

    // Fallback: search inside all questions/explanations
    const allQs = [...getBank('civics'), ...getBank('js'), ...state.customQuestions];
    let bestQ = null;
    let bestQScore = 0;
    allQs.forEach(q => {
      const hay = normalizeText(`${q.topic} ${q.question} ${q.explanation || ''} ${q.modelAnswer || ''}`);
      let sc = 0;
      tokens.forEach(tok => {
        if (tok.length >= 3 && hay.includes(tok)) sc += 1;
      });
      if (sc > bestQScore) {
        bestQScore = sc;
        bestQ = q;
      }
    });

    if (bestQ && bestQScore >= 2) {
      return { type: 'q', q: bestQ };
    }

    return null;
  }

  // Conversational Intent Router
  function handleConversationalMessage(raw) {
    const norm = normalizeText(raw);

    // 1. Greetings & Small talk
    if (/^(היי|הי|שלום|אהלן|יו|בוקר טוב|ערב טוב|מה קורה|מה נשמע|מה שלומך)/.test(norm)) {
      botReply(
        'היי! הכל מעולה אצלי 😊\nאיך בא לך שנעבוד עכשיו — לשאול אותי שאלה על מושג, או שאתחיל לזרוק לך שאלות תרגול?'
      );
      return;
    }

    if (/(אין לי כוח|עייפה|קשה לי|נמאס לי|אין כוח|מתוסכלת)/.test(norm)) {
      botReply(
        'מבין אותך לגמרי, במיוחד לפני בגרויות 💛\nבואי לא נעשה מזה סיפור גדול — אפשר רק שאלה אחת קלילה באמריקאי, או שתרצי שאסכם לך מושג אחד ב-3 שורות וזהו?'
      );
      return;
    }

    if (/(תודה|מעולה|אחלה|סבבה|תותח|יאללה)/.test(norm) && norm.length < 22) {
      botReply('בכיף! תגידי לי מה בא לך עכשיו — עוד הסבר, או "תבחן אותי"?');
      return;
    }

    if (/(מה אתה יודע|עזרה|מה אפשר לעשות|איך עובדים)/.test(norm)) {
      botReply(
        'אני כאן גם כדי לדבר ולהסביר, וגם כדי לבחון אותך:\n' +
        '• תשאלי חופשי: "מה זה אקטיביזם שיפוטי?", "תסביר על map ב-js", "מה ההבדל בין הבחנה לאפליה?"\n' +
        '• תבקשי תרגול: "תבחן אותי", "שאלה אמריקאית", "שאלה פתוחה", "חזרה על טעויות"\n' +
        '• תבדקי התקדמות: "סיכום"'
      );
      return;
    }

    // 2. Subject switching
    if (/^(אזרחות|עבור לאזרחות|בואי אזרחות)$/.test(norm)) {
      switchSubject('civics');
      return;
    }
    if (/^(js|javascript|גאווהסקריפט|גאווה סקריפט|עבור לjs)$/.test(norm)) {
      switchSubject('js');
      return;
    }

    // 3. Stats / summary
    if (/(סיכום|מצב|ניקוד|כמה צדקתי|סטטיסטיקה)/.test(norm)) {
      const pct = state.answered > 0 ? Math.round((state.correct / state.answered) * 100) : 0;
      botReply(
        `הנה המצב שלך עד עכשיו:\n` +
        `• ענית על ${state.answered} שאלות (${state.correct} נכונות · ${pct}%)\n` +
        `• רצף נוכחי: ${state.streak}\n` +
        `• טעויות שמורות לחזרה במקצוע הזה: ${getSubjectMistakeCount()}`,
        'סיכום'
      );
      return;
    }

    // 4. Mistakes mode
    if (/(טעויות|חזרה על טעויות)/.test(norm)) {
      const count = getSubjectMistakeCount();
      if (count === 0) {
        botReply('אין לך כרגע טעויות שמורות במקצוע הזה! ✅ רוצה שאבחן אותך על שאלה חדשה?');
        return;
      }
      state.mistakesOnly = true;
      saveState();
      updateChrome();
      botReply(`סגור — עוברים לחזרה על הטעויות שלך (${count} שאלות). מתחילים:`, 'חזרה על טעויות', '', '', () => {
        askQuestionFromChat();
      });
      return;
    }

    // 5. Explicit quiz triggers
    if (/(תבחן|בחינה|שאלה|תרגול|אמריקאי|אמריקאית|פתוחה|בואי נתרגל|הבא|הבנתי|עוד שאלה|כן)/.test(norm)) {
      if (norm === 'כן' && !awaitingNext && !activeQuestion) {
        askQuestionFromChat();
        return;
      }
      if (norm !== 'כן') {
        const pref = /(אמריקאי|אמריקאית)/.test(norm) ? 'mcq' : /(פתוחה)/.test(norm) ? 'open' : null;
        askQuestionFromChat(pref);
        return;
      }
    }

    // 6. Stop quiz / return to chat
    if (/(עצור|די|מספיק|חזרה לשיחה)/.test(norm)) {
      activeQuestion = null;
      awaitingNext = false;
      renderQuickChips();
      botReply('עצרנו את התרגול. אפשר לשאול אותי כל שאלה על החומר או סתם לדבר.');
      return;
    }

    // 7. Free-text Question Answering (Knowledge Base)
    const found = searchKnowledge(norm);
    if (found) {
      if (found.type === 'kb') {
        const e = found.entry;
        botReply(
          `${e.summary}\n\nרוצה שאבחן אותך על "${e.relatedTopic}"? (כתבי "כן" או "תבחן אותי")`,
          e.title,
          '',
          e.code || ''
        );
      } else {
        const q = found.q;
        botReply(
          `מצאתי משהו רלוונטי מהחומר (${q.topic}):\n\n${getAnswerSummary(q)}\n\nרוצה שאתן לך שאלה על הנושא הזה?`,
          q.topic,
          '',
          q.code || ''
        );
      }
      return;
    }

    // 8. Honest, helpful fallback
    botReply(
      'לא בטוח שהבנתי בדיוק לאיזה מושג התכוונת (אני בוט חינמי שעובד בלי AI חיצוני, אז אני חזק בעיקר בחומר של אזרחות ו-JavaScript).\n\n' +
      'נסי לכתוב שם של מושג — למשל "סטטוס קוו", "בג״ץ", "כח החשק", "map", "let" — או פשוט כתבי "תבחן אותי"!'
    );
  }

  function sendUserPrompt(text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    addUserMessage(clean);

    const norm = normalizeText(clean);

    // Check if user wants a hint, skip, or stop during an active question
    if (activeQuestion && !awaitingNext) {
      if (['רמז', 'תן לי רמז', 'hint'].includes(norm)) {
        showHint();
        return;
      }
      if (['דלג', 'הבא', 'שאלה הבאה'].includes(norm)) {
        botReply(`דילגנו! הנה התשובה:\n${getAnswerSummary(activeQuestion)}`, 'דילוג', '', '', () => {
          askQuestionFromChat();
        });
        return;
      }
      if (/(עצור|די|חזרה לשיחה)/.test(norm)) {
        activeQuestion = null;
        awaitingNext = false;
        renderQuickChips();
        botReply('עצרנו את התרגול. שאלי אותי כל מה שבא לך!');
        return;
      }
      if (activeQuestion.type === 'open') {
        // If user asks "מה זה..." mid-question, answer it without grading
        if (/^(מה זה|תסביר|מה ההבדל)/.test(norm)) {
          handleConversationalMessage(clean);
          return;
        }
        handleOpenAnswer(activeQuestion, clean);
        return;
      }
      // If active question is MCQ, still let user ask free questions or remind them to click
      if (/^(מה זה|תסביר|מה ההבדל|סיכום|היי)/.test(norm)) {
        handleConversationalMessage(clean);
        return;
      }
      botReply('בשאלה אמריקאית לחצי על אחת האפשרויות למעלה (או כתבי "רמז" / "עצור").');
      return;
    }

    handleConversationalMessage(clean);
  }

  function startFreshConversation() {
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
    activeQuestion = null;
    awaitingNext = false;
    hintUsed = false;
    els.chatLog.textContent = '';
    updateChrome();
    const meta = SUBJECT_META[state.subject] || SUBJECT_META.civics;
    createBotBubble(meta.greeting, meta.title);
  }

  function switchSubject(subject) {
    if (!SUBJECT_META[subject]) return;
    state.subject = subject;
    state.topic = 'הכל';
    state.mistakesOnly = false;
    saveState();
    closeMobileDrawer();
    startFreshConversation();
  }

  // Event bindings
  els.subjectItems.forEach(item => {
    item.addEventListener('click', () => {
      if (item.dataset.subject !== state.subject) {
        switchSubject(item.dataset.subject);
      } else {
        closeMobileDrawer();
      }
    });
  });

  els.openSidebarBtn.addEventListener('click', openMobileDrawer);
  els.closeSidebarBtn.addEventListener('click', closeMobileDrawer);
  els.drawerBackdrop.addEventListener('click', closeMobileDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.sidebar.classList.contains('is-open')) {
      closeMobileDrawer();
    }
  });

  els.clearChatBtn.addEventListener('click', () => {
    closeMobileDrawer();
    startFreshConversation();
  });

  els.chatInput.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
  });

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isTyping) return;
    const text = els.chatInput.value.trim();
    if (!text) return;
    els.chatInput.value = '';
    sendUserPrompt(text);
  });

  // Tools Dialog
  els.openToolsBtn.addEventListener('click', () => {
    closeMobileDrawer();
    els.formError.hidden = true;
    els.toolsDialog.showModal();
  });

  els.closeToolsBtn.addEventListener('click', () => els.toolsDialog.close());

  els.qType.addEventListener('change', () => {
    const isMcq = els.qType.value === 'mcq';
    els.openFields.hidden = isMcq;
    els.mcqFields.hidden = !isMcq;
  });

  els.addQuestionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.formError.hidden = true;
    const fd = new FormData(els.addQuestionForm);
    const topic = String(fd.get('topic') || '').trim();
    const question = String(fd.get('question') || '').trim();
    const type = String(fd.get('type') || 'open');

    if (!topic || !question) {
      els.formError.textContent = 'נא למלא נושא ושאלה.';
      els.formError.hidden = false;
      return;
    }

    let newQ;
    if (type === 'open') {
      const kwRaw = String(fd.get('keywords') || '').trim();
      const modelAnswer = String(fd.get('modelAnswer') || '').trim();
      const keywords = kwRaw.split(',').map(s => s.trim()).filter(Boolean).map(s => [s]);
      if (keywords.length === 0 || !modelAnswer) {
        els.formError.textContent = 'בשאלה פתוחה צריך לפחות מילת מפתח אחת ותשובה מלאה.';
        els.formError.hidden = false;
        return;
      }
      newQ = {
        id: 'custom_' + Date.now(),
        topic,
        type: 'open',
        question,
        keywords,
        minMatch: Math.max(1, Math.ceil(keywords.length * 0.6)),
        hint: `התשובה קשורה ל-${keywords[0][0]}.`,
        modelAnswer
      };
    } else {
      const opts = [fd.get('opt0'), fd.get('opt1'), fd.get('opt2'), fd.get('opt3')]
        .map(v => String(v || '').trim())
        .filter(Boolean);
      const explanation = String(fd.get('mcqExplain') || '').trim() || 'זו התשובה הנכונה שהגדרת.';
      if (opts.length < 2) {
        els.formError.textContent = 'בשאלה אמריקאית צריך לפחות תשובה נכונה אחת ומסיח אחד.';
        els.formError.hidden = false;
        return;
      }
      newQ = {
        id: 'custom_' + Date.now(),
        topic,
        type: 'mcq',
        question,
        options: opts,
        answerIndex: 0,
        hint: 'נסי לפסול קודם את המסיחים שלא מתאימים.',
        explanation
      };
    }

    state.customQuestions.push(newQ);
    saveState();
    els.addQuestionForm.reset();
    els.openFields.hidden = false;
    els.mcqFields.hidden = true;
    els.toolsDialog.close();

    switchSubject('custom');
    botReply('✅ השאלה נשמרה! כתבי "תבחן אותי" כשתרצי לתרגל אותה.', 'שמירה', 'ok');
  });

  // Export & Import JSON Backup
  els.exportBtn.addEventListener('click', () => {
    const payload = { exportedAt: new Date().toISOString(), version: 2, data: state };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-bot-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    announce('הגיבוי ירד למכשיר');
  });

  els.importInput.addEventListener('change', async () => {
    const file = els.importInput.files?.[0];
    els.importInput.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      botReply('❌ הקובץ גדול מדי (מקסימום 2MB).', 'ייבוא גיבוי', 'err');
      return;
    }
    try {
      const parsed = JSON.parse(await file.text());
      const imported = parsed?.data || parsed;
      if (!imported || typeof imported !== 'object') throw new Error('bad format');
      state = {
        ...defaultState(),
        ...imported,
        mistakes: Array.isArray(imported.mistakes) ? imported.mistakes : [],
        seenIds: Array.isArray(imported.seenIds) ? imported.seenIds : [],
        customQuestions: Array.isArray(imported.customQuestions) ? imported.customQuestions : []
      };
      saveState();
      els.toolsDialog.close();
      startFreshConversation();
      botReply('✅ הגיבוי שוחזר בהצלחה!', 'ייבוא גיבוי', 'ok');
    } catch {
      els.toolsDialog.close();
      botReply('❌ קובץ הגיבוי לא תקין.', 'ייבוא גיבוי', 'err');
    }
  });

  // Destructive Reset Confirmation
  els.resetProgressBtn.addEventListener('click', () => {
    els.toolsDialog.close();
    els.confirmResetDialog.showModal();
  });

  els.confirmResetDialog.addEventListener('close', () => {
    const action = els.confirmResetDialog.returnValue;
    els.confirmResetDialog.returnValue = '';
    if (action === 'confirm') {
      state.streak = 0;
      state.answered = 0;
      state.correct = 0;
      state.mistakes = [];
      state.seenIds = [];
      state.mistakesOnly = false;
      saveState();
      updateChrome();
      botReply('ההתקדמות והטעויות אופסו. מתחילים דף חדש!', 'איפוס');
    }
  });

  // Safari fallback for <dialog closedby="any">
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    }
  }

  // Boot with clean single greeting (no unsolicited quiz dump!)
  startFreshConversation();
})();
