/* Study Bot — Rich Conversational Engine (Context Memory, Fuzzy Hebrew NLU, Bagrut Definitions) */
(() => {
  'use strict';

  const STORAGE_KEY = 'shelly_study_bot_v2';

  const SUBJECT_META = {
    civics: {
      title: 'בוט אזרחות',
      subtitle: 'מיקוד תשפ״ז (34281) · ניסוחי בגרות מדויקים, השוואות ותרגול בשיחה',
      themeColor: '#F2EADB',
      placeholder: 'דברי איתי חופשי: "מה זה סטטוס קוו?", "מה ההבדל בין הבחנה לאפליה?", "תבחן אותי"...',
      greeting:
        'היי! אני כאן איתך באזרחות (מיקוד תשפ״ז 34281).\n' +
        'אפשר ממש לדבר איתי: לשאול על כל מושג ולקבל ניסוח מדויק לבגרות, לבקש דוגמה או הסבר פשוט, לשאול מה ההבדל בין שני מושגים, מה ירד מהמיקוד, או להגיד "תבחן אותי".\n\n' +
        'מאיפה בא לך להתחיל?'
    },
    js: {
      title: 'בוט JavaScript',
      subtitle: 'יסודות JS לפרויקט · הסברים, דוגמאות קוד ותרגול בשיחה',
      themeColor: '#E5EFE5',
      placeholder: 'שאלי על JS: "מה זה map?", "למה textContent?", "תן דוגמה ל-arrow function"...',
      greeting:
        'היי! עברנו ל-JavaScript.\n' +
        'אפשר לשאול אותי על כל מושג בסיסי לפרויקט (let/const, פונקציות חץ, map/filter, DOM, localStorage, async/await), לבקש דוגמת קוד, או להגיד "תבחן אותי".'
    },
    custom: {
      title: 'השאלות שלי',
      subtitle: 'תרגול על שאלות שהוספת בעצמך לכל מקצוע',
      themeColor: '#F2EADB',
      placeholder: 'כתבי "תבחן אותי" או פתחי "הוספת שאלה" מהתפריט...',
      greeting:
        'ברוכה הבאה ל"השאלות שלי".\n' +
        'כאן אפשר לתרגל שאלות שאת מוסיפה בעצמך (לכל מקצוע) דרך כפתור "הוספת שאלה / גיבוי" בתפריט.'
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
  let activeQuestion = null;
  let awaitingNext = false;
  let isTyping = false;
  let typingTimer = null;

  // Conversation context memory
  const ctx = {
    lastEntry: null,
    lastTopic: null,
    suggestedEntryIds: []
  };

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
    requestAnimationFrame(() => { els.srStatus.textContent = text; });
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

  // Strip common Hebrew prefix letters (ה, ב, ל, מ, כ, ו, ש) for smarter matching
  function stripHePrefix(word) {
    if (word.length >= 4 && /^[הבלמכוש]/.test(word)) {
      return word.slice(1);
    }
    return word;
  }

  // Small edit-distance helper for typo tolerance (max distance 1-2)
  function isCloseWord(a, b) {
    if (a === b) return true;
    if (a.length < 4 || b.length < 4) return false;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, diffs = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      diffs++;
      if (diffs > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    return true;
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
        ctx.lastEntry = null;
        ctx.lastTopic = topic === 'הכל' ? null : topic;
        activeQuestion = null;
        awaitingNext = false;
        saveState();
        updateChrome();
        closeMobileDrawer();
        botReply(`עברנו לנושא: ${topic}.\nבא לך שאסכם לך את המושגים החשובים בו לניסוח בגרות, או שאתחיל בשאלה?`);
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
      makeChip('רמז', () => { addUserMessage('תן לי רמז'); showHint(); });
      makeChip('דלג לשאלה הבאה', () => {
        addUserMessage('דלג');
        botReply(`סבבה, הנה התשובה המדויקת:\n${getAnswerSummary(activeQuestion)}`, 'דילוג', '', '', () => {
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

    // Contextual follow-up chips right after an explanation!
    if (ctx.lastEntry) {
      makeChip('תן דוגמה לזה', () => sendUserPrompt('תן דוגמה'));
      makeChip('תסביר יותר פשוט', () => sendUserPrompt('תסביר יותר פשוט'));
      makeChip('טיפ לבגרות', () => sendUserPrompt('טיפ לבגרות'));
      makeChip('תבחן אותי על זה', () => {
        if (ctx.lastEntry.relatedTopic) {
          state.topic = ctx.lastEntry.relatedTopic;
          updateChrome();
        }
        addUserMessage('תבחן אותי על זה');
        askQuestionFromChat();
      }, true);
      return;
    }

    // Default free-chat suggestions
    makeChip('תבחן אותי', () => {
      addUserMessage('תבחן אותי');
      askQuestionFromChat();
    }, true);

    if (state.subject === 'civics') {
      makeChip('איך מנסחים תשובה בבגרות?', () => sendUserPrompt('איך עונים ומנסחים תשובה בבגרות?'));
      makeChip('מה במיקוד ומה ירד?', () => sendUserPrompt('מה במיקוד ומה ירד?'));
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
      renderQuickChips();
      if (typeof afterRender === 'function') afterRender(rendered);
    }, 320);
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

    if (!q) {
      if (state.subject === 'custom' && state.customQuestions.length === 0) {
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
      botReply('לא מצאתי שאלות בנושא הזה כרגע. נסי לבחור "הכל" מהתפריט.');
      return;
    }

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
  }

  function evaluateOpenAnswer(q, userInput) {
    const norm = normalizeText(userInput);
    const words = norm.split(' ').filter(Boolean);
    const strippedWords = words.map(stripHePrefix);
    const groups = Array.isArray(q.keywords) ? q.keywords : [];
    const matched = [];
    const missing = [];

    groups.forEach(group => {
      const variants = Array.isArray(group) ? group : [group];
      const hit = variants.some(v => {
        const nv = normalizeText(v);
        if (norm.includes(nv)) return true;
        const vWords = nv.split(' ').filter(Boolean);
        return vWords.every(vw =>
          words.some(w => isCloseWord(w, vw)) ||
          strippedWords.some(sw => isCloseWord(sw, stripHePrefix(vw)))
        );
      });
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
        msg += `\n\nטיפ לדיוק מלא בבגרות: כדאי לציין גם ${res.missing.join(', ')}.`;
      }
      msg += `\n\nניסוח מלא לבגרות:\n${q.modelAnswer}`;
      botReply(msg, 'בדיקה', 'ok');
    } else if (res.status === 'partial') {
      recordOutcome(q.id, 'partial');
      botReply(
        `⚠️ כמעט — תשובה חלקית (שמרתי לחזרה).\n\n` +
        `מה צדקת: ${res.matched.join(', ')}.\n` +
        `מה חסר כדי לא לאבד נקודות: ${res.missing.join(', ')}.\n\n` +
        `ניסוח מלא לבגרות:\n${q.modelAnswer}`,
        'בדיקה',
        'warn'
      );
    } else {
      recordOutcome(q.id, 'wrong');
      botReply(
        `❌ חסרים כאן המושגים המרכזיים (שמרתי לחזרה).\n\n` +
        `מילות מפתח חשובות: ${res.missing.join(', ')}.\n\n` +
        `ניסוח מלא לבגרות:\n${q.modelAnswer}`,
        'בדיקה',
        'err'
      );
    }
  }

  function getAnswerSummary(q) {
    return q.type === 'mcq' ? `${q.options[q.answerIndex]} — ${q.explanation}` : q.modelAnswer;
  }

  function showHint() {
    if (!activeQuestion || awaitingNext) {
      botReply('כרגע אין שאלה פתוחה. תגידי "תבחן אותי" אם בא לך שאלה חדשה!');
      return;
    }
    botReply(`💡 רמז: ${activeQuestion.hint || 'נסי לחשוב על המושג המרכזי בשאלה.'}`, 'רמז');
  }

  // Stop-words that appear across many civics/JS topics and should NOT cause cross-topic confusion
  const STOP_WORDS = new Set([
    'מה', 'זה', 'זו', 'זאת', 'הוא', 'היא', 'של', 'על', 'את', 'עם', 'אל', 'מן', 'בין', 'לעומת', 'מול',
    'איך', 'למה', 'מתי', 'איפה', 'איזה', 'איזו', 'תסביר', 'הסבר', 'הגדרה', 'ניסוח', 'דוגמה', 'דוגמא',
    'חוק', 'חוקי', 'חוקים', 'מדינה', 'מדינת', 'ישראל', 'בישראל', 'זכות', 'זכויות', 'עיקרון', 'עקרון',
    'עקרונות', 'רשות', 'רשויות', 'דמוקרטיה', 'דמוקרטי', 'דמוקרטית', 'דמוקרטיים', 'יהודי', 'יהודית',
    'יהודיים', 'שיטת', 'סוגי', 'היבט', 'נושא', 'פרק', 'בגרות', 'שאלה', 'מושג', 'תפקידי', 'תפקיד'
  ]);

  // Strict subject-scoped, stop-word-safe Knowledge Base search
  function findKnowledgeMatches(normText) {
    const rawTokens = normText.split(' ').filter(w => w.length >= 2);
    const meaningfulTokens = rawTokens
      .map(stripHePrefix)
      .filter(w => w.length >= 2 && !STOP_WORDS.has(w));

    // Stay strictly inside the currently selected subject (never mix Civics & JS!)
    const kb = getKnowledge().filter(entry => entry.subject === state.subject);

    const scored = kb.map(entry => {
      let score = 0;
      const titleNorm = normalizeText(entry.title);

      entry.triggers.forEach(tr => {
        const nt = normalizeText(tr);
        if (normText.includes(nt)) {
          // Exact phrase match gets strong priority (longer phrases beat shorter ones)
          score += nt.includes(' ') ? 16 : (nt.length >= 5 ? 10 : 7);
        } else if (meaningfulTokens.length > 0) {
          const trWords = nt
            .split(' ')
            .map(stripHePrefix)
            .filter(w => w.length >= 3 && !STOP_WORDS.has(w));

          trWords.forEach(tw => {
            if (meaningfulTokens.some(tk => tk === tw || isCloseWord(tk, tw))) {
              score += 3;
            }
          });
        }
      });

      meaningfulTokens.forEach(tk => {
        if (tk.length >= 3 && titleNorm.includes(tk)) score += 2;
      });

      // Small boost if user explicitly filtered a specific topic in the sidebar
      if (state.topic !== 'הכל' && entry.relatedTopic === state.topic && score > 0) {
        score += 2;
      }

      return { entry, score };
    }).filter(x => x.score >= 3).sort((a, b) => b.score - a.score);

    return scored;
  }

  function findWeakestTopic() {
    const bank = getBank();
    const mSet = new Set(state.mistakes);
    const counts = {};
    bank.forEach(q => {
      if (mSet.has(q.id)) counts[q.topic] = (counts[q.topic] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return sorted[0] || null;
  }

  // Main Conversational Router
  function handleConversationalMessage(raw) {
    const norm = normalizeText(raw);

    // 1. Contextual Follow-ups on the last explained concept!
    if (ctx.lastEntry) {
      if (/(דוגמה|דוגמא|תדגים|איך זה נראה באירוע)/.test(norm) && norm.length < 35) {
        botReply(
          `דוגמה ל"${ctx.lastEntry.title}":\n\n${ctx.lastEntry.example}`,
          'דוגמה ברמת בגרות',
          '',
          ctx.lastEntry.code || ''
        );
        return;
      }
      if (/(לא הבנתי|פשוט|במילים פשוטות|תפשט|בקצרה|אמל״ק|אמלק)/.test(norm) && norm.length < 40) {
        botReply(
          `במילים פשוטות על "${ctx.lastEntry.title}":\n\n${ctx.lastEntry.simple}`,
          'הסבר פשוט'
        );
        return;
      }
      if (/(טיפ|איך זוכרים|על מה מורידים|מה חשוב לזכור)/.test(norm) && norm.length < 40) {
        botReply(
          `🎯 טיפ חשוב על "${ctx.lastEntry.title}":\n\n${ctx.lastEntry.bagrutTip}`,
          'טיפ לבגרות'
        );
        return;
      }
      if (/(ניסוח|הגדרה מלאה|איך לכתוב בבגרות|תנסח)/.test(norm) && norm.length < 40) {
        botReply(
          `הנה הניסוח המלא והמדויק לבגרות:\n\n${ctx.lastEntry.definition}`,
          ctx.lastEntry.title
        );
        return;
      }
    }

    // 2. Natural Small Talk & Emotional Support
    if (/^(היי|הי|שלום|אהלן|יו|הלו|בוקר טוב|צהריים טובים|ערב טוב|לילה טוב)/.test(norm)) {
      ctx.lastEntry = null;
      botReply(
        'היי! איזה כיף שבאת 😊\nמה בא לך שנעשה עכשיו — לעבור על ניסוח של מושג, לבדוק מה במיקוד, או שאתחיל לזרוק לך שאלות?'
      );
      return;
    }

    if (/(מה קורה|מה נשמע|מה שלומך|איך הולך|מה איתך)/.test(norm)) {
      botReply(
        'אצלי הכל אש, מוכן לעזור לך להפציץ! 💪\nאיך את מרגישה עם החומר עכשיו? יש נושא שיושב עלייך ובא לך שנעשה בו סדר?'
      );
      return;
    }

    if (/(אין לי כוח|עייפה|קשה לי|נמאס לי|אין כוח|מתוסכלת|משעמם לי|בלחץ|לחוצה|מפחדת מהמבחן|לא זוכרת כלום)/.test(norm)) {
      botReply(
        'לגמרי מבין אותך, זה עמוס ולחוץ וזה טבעי לגמרי 💛\n' +
        'בואי לא ננסה לבלוע את כל החומר בבת אחת. נבחר רק **דבר קטן אחד** ל-3 דקות:\n' +
        '• רוצה שאזכיר לך מושג אחד קצר ב-3 שורות?\n' +
        '• או רק שאלה אמריקאית אחת קלילה כדי להיכנס לקצב?'
      );
      return;
    }

    if (/(מי אתה|מה אתה|איך קוראים לך|אתה ai|אתה בינה)/.test(norm)) {
      botReply(
        'אני בוט הלימודים האישי שלך! אני עובד 100% בחינם ישירות בדפדפן שלך (בלי AI חיצוני ובלי עלויות), ובתוך המוח שלי יושבים כל מושגי המיקוד באזרחות (תשפ״ז 34281) בניסוחי בגרות + יסודות JavaScript.'
      );
      return;
    }

    if (/^(תודה|תודה רבה|מעולה|אחלה|סבבה|תותח|יאללה|מושלם|מגניב|יופי)$/.test(norm)) {
      botReply('בכיף גדול! מה השלב הבא — עוד מושג, דוגמה, או "תבחן אותי"?');
      return;
    }

    // 3. Meta-Study Questions (Mikud, How to answer Bagrut, Study Plan, Weak spots)
    if (/(איך עונים|איך מנסחים|מבנה תשובה|שאלת אירוע|זיהוי הסבר)/.test(norm)) {
      ctx.lastEntry = null;
      botReply(
        'המבנה המנצח לשאלת אירוע בבגרות באזרחות (3 שלבים חובה — על כל אחד יש ניקוד!):\n\n' +
        '1. ציין: כותבים במפורש ובמדויק את שם המושג/הזכות/העיקרון (אם זו נגזרת — כותבים גם את זכות האב וגם את הנגזרת!).\n' +
        '2. הצג (הגדר): מגדירים את המושג במלואו ובצורה כללית (בלי קשר לאירוע עדיין) — עם כל מילות המפתח.\n' +
        '3. הסבר (קשר לאירוע): מחברים בין ההגדרה לבין הפרטים והציטוט מהאירוע ("באירוע מתואר ש... וזה מבטא את...").\n\n' +
        'רוצה שאתן לך שאלה פתוחה אחת כדי שתתרגלי את הניסוח הזה?',
        'איך עונים בבגרות (34281)'
      );
      return;
    }

    if (/(מיקוד|מה ירד|מה יש בבגרות|איזה נושאים|רשימת נושאים)/.test(norm)) {
      ctx.lastEntry = null;
      botReply(
        'הנה סיכום המיקוד הרשמי לתשפ״ז (שאלון 34281):\n\n' +
        '✅ בפנים:\n' +
        '• פרק 1: רקע היסטורי, מגילת העצמאות, לאומיות (אתנית ואזרחית), עמדות דתיות ולאומיות, מיעוטים (3 היבטים) והשסע הלאומי (דרכי התמודדות).\n' +
        '• פרק 2: מאפיינים יהודיים (שבות, הלאום, יסודות המשפט, עבודה ומנוחה, חג המצות, בתי דין רבניים, נאצים, סטטוס קוו ותפוצות), זכויות טבעיות (כח החשק), פוליטיות וקבוצתיות, ליברלית מול סוציאל-דמוקרטית, דמוקרטיה מתגוננת, מעצר מנהלי ו-8 העקרונות (כח משה, אר״י, עבריינות שלטונית ופקודה בלתי חוקית בעליל).\n' +
        '• פרק 3: חוקי יסוד (כבוד האדם, הלאום), כנסת (6 תפקידים), ממשלה (4 תפקידים + אחריות משותפת ומיניסטריאלית), ורשות שופטת (אי-תלות, בג״ץ, מהפכה חוקתית, ביקורת שיפוטית ואקטיביזם).\n\n' +
        '❌ ירדו מהמיקוד (אל תבזבזי עליהם זמן!):\n' +
        'זכויות חברתיות-כלכליות, חוק האזרחות, חוק יסוד חופש העיסוק, תהליך חקיקה ראשית, דמוקרטיה ישירה/עקיפה, עבריינות אידאולוגית/סרבנות וגלובליזציה.',
        'מיקוד בגרות תשפ״ז (34281)'
      );
      return;
    }

    if (/(איפה אני חלשה|מה כדאי לי ללמוד|ממה להתחיל|תוכנית לימוד|על מה לחזור)/.test(norm)) {
      const weak = findWeakestTopic();
      if (weak) {
        botReply(
          `לפי התרגול שלך עד עכשיו, הנושא עם הכי הרבה טעויות פתוחות הוא **"${weak[0]}"** (${weak[1]} שאלות).\n` +
          `הייתי ממליץ שנתחיל בלסגור את הטעויות שם — כתבי "טעויות" ונתקתק אותן!`
        );
      } else {
        botReply(
          'כדי להתחיל חכם באזרחות, אני ממליץ על הסדר הזה:\n' +
          '1. 8 העקרונות + כ״ח משה ואר״י (הכי חוזרים בבגרות)\n' +
          '2. זכויות כח החשק + הבחנה/אפליה/העדפה מתקנת\n' +
          '3. חוקי יסוד ו-3 הרשויות (בג״ץ, מהפכה חוקתית, אחריות משותפת/מיניסטריאלית)\n' +
          '4. מגילת העצמאות, לאומיות ומאפיינים יהודיים.\n\n' +
          'על איזה מהם בא לך שנתמקד עכשיו?'
        );
      }
      return;
    }

    if (/(מה אתה יודע|עזרה|מה אפשר לעשות|פקודות)/.test(norm)) {
      botReply(
        'הנה כל מה שאפשר לעשות איתי בשיחה:\n' +
        '• לבקש ניסוח מלא לבגרות של כל מושג (למשל: "מה זה אקטיביזם שיפוטי?", "תסביר על סטטוס קוו", "חוקי יסוד")\n' +
        '• אחרי הסבר — לכתוב "תן דוגמה", "תסביר יותר פשוט", "טיפ לבגרות" או "תבחן אותי על זה"\n' +
        '• לשאול "מה ההבדל בין X ל-Y?" או "מה במיקוד?" או "איך עונים בבגרות?"\n' +
        '• לתרגל: "תבחן אותי", "שאלה אמריקאית", "שאלה פתוחה", "טעויות", "סיכום"'
      );
      return;
    }

    // 4. Subject Switching
    if (/^(אזרחות|עבור לאזרחות|בואי אזרחות)$/.test(norm)) {
      switchSubject('civics');
      return;
    }
    if (/^(js|javascript|גאווהסקריפט|גאווה סקריפט|עבור לjs)$/.test(norm)) {
      switchSubject('js');
      return;
    }

    // 5. Summary / Stats
    if (/(סיכום מצב|סטטיסטיקה|ניקוד|כמה צדקתי|התקדמות)/.test(norm) || norm === 'סיכום') {
      const pct = state.answered > 0 ? Math.round((state.correct / state.answered) * 100) : 0;
      botReply(
        `המצב שלך עד עכשיו:\n` +
        `• ענית על ${state.answered} שאלות (${state.correct} נכונות · ${pct}%)\n` +
        `• רצף נוכחי: ${state.streak}\n` +
        `• טעויות שמורות לחזרה במקצוע זה: ${getSubjectMistakeCount()}`,
        'סיכום התקדמות'
      );
      return;
    }

    // 6. Mistakes mode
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

    // 7. Quiz Triggers (only if not asking "מה זה / תסביר / הבדל")
    const isExplanationAsk = /(מה זה|מהו|מהי|תסביר|הסבר|הגדרה|ניסוח|מה ההבדל|השווה|תסכם)/.test(norm);
    if (!isExplanationAsk && /(תבחן|בחינה|תן שאלה|שאלה חדשה|עוד שאלה|בואי נתרגל|אמריקאי|אמריקאית|פתוחה|הבא|הבנתי)/.test(norm)) {
      const pref = /(אמריקאי|אמריקאית)/.test(norm) ? 'mcq' : /(פתוחה)/.test(norm) ? 'open' : null;
      askQuestionFromChat(pref);
      return;
    }
    if (norm === 'כן' || norm === 'יאללה שאלה' || norm === 'בואי') {
      askQuestionFromChat();
      return;
    }

    // 8. Stop quiz
    if (/(עצור|די|מספיק|חזרה לשיחה)/.test(norm)) {
      activeQuestion = null;
      awaitingNext = false;
      botReply('עצרנו את התרגול. אפשר לשאול אותי כל שאלה על החומר או סתם לדבר.');
      return;
    }

    // 9. Knowledge Base Search (including comparisons between 2 concepts!)
    const matches = findKnowledgeMatches(norm);
    if (matches.length > 0) {
      const wantsCompare = /(הבדל|מול|לעומת|השווה|השוואה)/.test(norm);
      if (wantsCompare && matches.length >= 2 && matches[1].score >= 4) {
        const a = matches[0].entry;
        const b = matches[1].entry;
        ctx.lastEntry = a;
        botReply(
          `הנה ההשוואה המדויקת לבגרות:\n\n` +
          `1) ${a.title}:\n${a.simple}\n\n` +
          `2) ${b.title}:\n${b.simple}\n\n` +
          `רוצה שארחיב עם הניסוח המלא של אחד מהם או שאבחן אותך על זה?`,
          'השוואה בין מושגים'
        );
        return;
      }

      const best = matches[0].entry;
      ctx.lastEntry = best;
      const wantsSimple = /(פשוט|בקצרה|אמלק)/.test(norm);
      const wantsExample = /(דוגמה|דוגמא)/.test(norm);
      const wantsTip = /(טיפ|איך זוכרים)/.test(norm);

      let body = best.definition;
      let tag = `${best.title} · ניסוח לבגרות`;
      if (wantsSimple) {
        body = `${best.simple}\n\n(אם תרצי את הניסוח המלא לבגרות, כתבי "ניסוח מלא")`;
        tag = `${best.title} · הסבר פשוט`;
      } else if (wantsExample) {
        body = `${best.example}\n\n🎯 טיפ: ${best.bagrutTip}`;
        tag = `${best.title} · דוגמה`;
      } else if (wantsTip) {
        body = `${best.bagrutTip}`;
        tag = `${best.title} · טיפ לבגרות`;
      }

      botReply(body, tag, '', best.code || '');
      return;
    }

    // 10. Secondary search strictly inside current subject's questions/explanations
    const rawTokens = norm
      .split(' ')
      .map(stripHePrefix)
      .filter(w => w.length >= 3 && !STOP_WORDS.has(w));
    let subjectQs = getBank(state.subject);
    if (state.topic !== 'הכל') {
      const topicQs = subjectQs.filter(q => q.topic === state.topic);
      if (topicQs.length > 0) subjectQs = topicQs;
    }
    let bestQ = null;
    let bestQScore = 0;
    subjectQs.forEach(q => {
      const hay = normalizeText(`${q.topic} ${q.question} ${q.explanation || ''} ${q.modelAnswer || ''}`);
      let sc = 0;
      rawTokens.forEach(tk => { if (hay.includes(tk)) sc += 1; });
      if (sc > bestQScore) { bestQScore = sc; bestQ = q; }
    });

    if (bestQ && bestQScore >= 2) {
      botReply(
        `מצאתי נקודה קרובה מהחומר (${bestQ.topic}):\n\n${getAnswerSummary(bestQ)}\n\nזה מה שחיפשת, או שהתכוונת למשהו אחר?`,
        bestQ.topic,
        '',
        bestQ.code || ''
      );
      return;
    }

    // 11. Smart, Friendly Redirect (never a blunt "didn't understand")
    const suggestions = state.subject === 'js'
      ? ['let מול const', 'פונקציות חץ', 'map ו-filter', 'DOM ואירועים']
      : ['מגילת העצמאות', 'זכויות כח החשק', '8 העקרונות (כח משה ואר״י)', 'חוקי יסוד ובג״ץ'];

    botReply(
      `מעניין! על "${raw}" אין לי תשובה חופשית מלאה (כי אני עובד בלי AI חיצוני כדי להישאר 100% בחינם), אבל אני חזק מאוד בניסוחי הבגרות ובתרגול.\n\n` +
      `אולי התכוונת לאחד מאלה — פשוט תכתבי שם של מושג:\n• ${suggestions.join('\n• ')}\n\n` +
      `או כתבי "תבחן אותי" ונתחיל לתרגל!`
    );
  }

  function sendUserPrompt(text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    addUserMessage(clean);

    const norm = normalizeText(clean);

    if (activeQuestion && !awaitingNext) {
      if (['רמז', 'תן לי רמז', 'hint'].includes(norm)) { showHint(); return; }
      if (['דלג', 'הבא', 'שאלה הבאה'].includes(norm)) {
        botReply(`דילגנו! הנה הניסוח המדויק:\n${getAnswerSummary(activeQuestion)}`, 'דילוג', '', '', () => {
          askQuestionFromChat();
        });
        return;
      }
      if (/(עצור|די|חזרה לשיחה)/.test(norm)) {
        activeQuestion = null;
        awaitingNext = false;
        botReply('עצרנו את התרגול. שאלי אותי כל מה שבא לך!');
        return;
      }
      if (activeQuestion.type === 'open') {
        if (/^(מה זה|מהו|מהי|תסביר|מה ההבדל|איך עונים|מיקוד)/.test(norm)) {
          handleConversationalMessage(clean);
          return;
        }
        handleOpenAnswer(activeQuestion, clean);
        return;
      }
      if (/^(מה זה|מהו|מהי|תסביר|מה ההבדל|היי|אין לי כוח|מיקוד)/.test(norm)) {
        handleConversationalMessage(clean);
        return;
      }
      botReply('בשאלה אמריקאית לחצי על אחת האפשרויות למעלה (או כתבי "רמז" / "עצור" כדי לחזור לשיחה).');
      return;
    }

    handleConversationalMessage(clean);
  }

  function startFreshConversation() {
    if (typingTimer) { clearTimeout(typingTimer); typingTimer = null; }
    activeQuestion = null;
    awaitingNext = false;
    ctx.lastEntry = null;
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
      if (item.dataset.subject !== state.subject) switchSubject(item.dataset.subject);
      else closeMobileDrawer();
    });
  });

  els.openSidebarBtn.addEventListener('click', openMobileDrawer);
  els.closeSidebarBtn.addEventListener('click', closeMobileDrawer);
  els.drawerBackdrop.addEventListener('click', closeMobileDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.sidebar.classList.contains('is-open')) closeMobileDrawer();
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

  // Boot with clean greeting
  startFreshConversation();
})();
