// Page behavior lives here. Course material is in course-data.js.
const course = window.SECURITY_COURSE_DATA;
const domain1 = course.domains.find((domain) => domain.id === '1');
const domain1Lessons = course.domain1Lessons;
const STORAGE_KEY = 'securityAcademyProgress';
const newProgress = () => ({ completedLessons: [], quizScores: [], notes: '', activityDates: [], assessments: {}, knowledgeChecks: {} });
let progress = loadProgress();
let activeQuestions = [];
let activeQuestionIndex = 0;
let selectedAnswers = [];
let answerLocked = false;
let toastTimer;

function getRequiredElement(selector, root = document) {
  const element = root.querySelector(selector);
  if (!element) throw new Error(`Security+ Academy is missing the required page element: ${selector}`);
  return element;
}

function getRequiredElements(selector, root = document) {
  const elements = [...root.querySelectorAll(selector)];
  if (elements.length === 0) throw new Error(`Security+ Academy could not find page elements matching: ${selector}`);
  return elements;
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...newProgress(), ...saved, assessments: saved?.assessments || {}, knowledgeChecks: saved?.knowledgeChecks || {} };
  } catch (error) {
    return newProgress();
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  updateDashboard();
}

function showMessage(message) {
  const toast = getRequiredElement('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function setActiveNavigation(section) {
  const labels = { home: 'Dashboard', courses: 'My Course', practice: 'Practice', notes: 'My Notes' };
  getRequiredElement('#breadcrumb-current').textContent = labels[section] || 'My Course';
  getRequiredElements('.nav-link').forEach((link) => {
    const active = link.dataset.section === section;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  getRequiredElement('.sidebar').classList.remove('open');
  getRequiredElement('#menu-button').setAttribute('aria-expanded', 'false');
}

function calculateStreak(dateList) {
  const activeDays = new Set(dateList);
  const today = new Date();
  const key = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!activeDays.has(key(cursor))) cursor.setDate(cursor.getDate() - 1);
  let days = 0;
  while (activeDays.has(key(cursor))) { days += 1; cursor.setDate(cursor.getDate() - 1); }
  return days;
}

function updateDashboard() {
  const completed = domain1Lessons.filter((lesson) => progress.completedLessons.includes(lesson.id)).length;
  const objectiveCount = course.domains.reduce((total, domain) => total + domain.objectives.length, 0);
  const percent = Math.round((completed / objectiveCount) * 100);
  getRequiredElement('#progress-percent').textContent = `${percent}%`;
  getRequiredElement('#progress-bar').style.width = `${percent}%`;
  getRequiredElement('#completed-count').textContent = completed;
  getRequiredElement('#lesson-total').textContent = `/ ${domain1Lessons.length}`;
  getRequiredElement('#quiz-attempt-count').textContent = progress.quizScores.length;
  const streak = calculateStreak(progress.activityDates || []);
  getRequiredElement('#streak-count').textContent = streak;
  getRequiredElement('#streak-text').textContent = `${streak} day streak`;
  const domainPercent = Math.round((completed / domain1Lessons.length) * 100);
  getRequiredElement('#module-progress-count').textContent = `${completed} of ${domain1Lessons.length} lessons`;
  getRequiredElement('#module-progress-bar').style.width = `${domainPercent}%`;
  const nextLesson = domain1Lessons.find((lesson) => !progress.completedLessons.includes(lesson.id));
  const continueTarget = getRequiredElement('#continue-lesson');
  continueTarget.innerHTML = nextLesson
    ? `<div class="lesson-card"><div class="lesson-symbol" aria-hidden="true">◈</div><div class="lesson-copy"><span class="lesson-tag">DOMAIN 1 · GENERAL SECURITY CONCEPTS · OBJECTIVE ${nextLesson.objective}</span><h3>${nextLesson.title}</h3><p>${nextLesson.subtitle}</p><div class="lesson-meta"><span>Recommended next lesson</span><span>${completed} of ${domain1Lessons.length} complete</span></div></div><a class="round-arrow" href="#lesson/${nextLesson.id}" aria-label="Open ${nextLesson.title} lesson" data-go="lesson/${nextLesson.id}">→</a></div>`
    : `<div class="lesson-card"><div class="lesson-symbol" aria-hidden="true">✓</div><div class="lesson-copy"><span class="lesson-tag">DOMAIN 1 · ALL AVAILABLE LESSONS COMPLETE</span><h3>Review your learning</h3><p>Revisit a lesson or take the Domain 1 assessment.</p><div class="lesson-meta"><span>${completed} of ${domain1Lessons.length} complete</span></div></div><a class="round-arrow" href="#review/1" aria-label="Review Domain 1">→</a></div>`;
  getRequiredElement('#dashboard-plan').innerHTML = domain1Lessons.slice(0, 3).map((lesson, index) => {
    const done = progress.completedLessons.includes(lesson.id);
    return `<a href="#lesson/${lesson.id}" class="plan-item" data-go="lesson/${lesson.id}"><span class="plan-check ${done ? 'done' : index === 0 ? 'current' : ''}">${done ? '✓' : index === 0 ? '▶' : index + 1}</span><span><strong>${lesson.title}</strong><small>Domain 1 · Objective ${lesson.objective}</small></span><span class="plan-status ${done ? 'completed' : 'in-progress'}">${done ? 'DONE' : 'OPEN'}</span></a>`;
  }).join('') + '<a href="#practice" class="plan-item" data-go="practice"><span class="plan-check">?</span><span><strong>Try a knowledge check</strong><small>Domain 1 · choose a level</small></span><span class="plan-chevron">›</span></a>';
  getRequiredElement('#domain-progress-list').innerHTML = course.domains.map((domain) => {
    const done = domain.id === '1' ? completed : 0;
    const total = domain.id === '1' ? domain1Lessons.length : domain.objectives.length;
    const value = domain.id === '1' ? `${done} of ${total} lessons` : `${total} objectives mapped`;
    const width = domain.id === '1' ? Math.round((done / total) * 100) : 0;
    return `<a class="domain-progress-item" href="#domain/${domain.id}" aria-label="Domain ${domain.id}: ${domain.title}, ${value}"><span class="domain-progress-number">${domain.id}</span><span class="domain-progress-copy"><strong>${domain.title}</strong><small>${value}</small></span><span class="mini-track" aria-hidden="true"><span style="width:${width}%"></span></span></a>`;
  }).join('');
  const activity = [
    ...(progress.quizScores || []).map((entry) => ({ date: entry.date, title: `${entry.type === 'assessment' ? 'Domain 1 assessment' : `${entry.level} practice`} · ${entry.score}/${entry.total}`, detail: entry.date ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(entry.date)) : 'Saved quiz result' })),
    ...(progress.activityDates || []).map((date) => ({ date: `${date}T12:00:00`, title: 'Study activity recorded', detail: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`)) }))
  ].filter((item) => item.date).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);
  getRequiredElement('#recent-activity').innerHTML = activity.length
    ? activity.map((item) => `<div class="activity-item"><span class="activity-dot" aria-hidden="true"></span><div><strong>${item.title}</strong><small>${item.detail}</small></div></div>`).join('')
    : '<div class="empty-activity">Your study activity will appear here after you complete a lesson or save a quiz result.</div>';
}

function showDashboard() {
  getRequiredElement('#dashboard-view').hidden = false;
  getRequiredElement('#app-view').hidden = true;
  setActiveNavigation('home');
}

function showCourses() {
  const target = getRequiredElement('#app-view');
  getRequiredElement('#dashboard-view').hidden = true;
  target.hidden = false;
  setActiveNavigation('courses');
  target.innerHTML = `<div class="page-heading"><p class="eyebrow">COMPLETE SY0-701 COURSE MAP</p><h1>My Course</h1><p>Security+ is organized into five domains. Domain 1 is ready to study; the remaining domains are mapped to their official exam objectives.</p></div><div class="domain-list">${course.domains.map((domain) => {
    const ready = domain.status === 'ready';
    const done = ready ? domain1Lessons.filter((lesson) => progress.completedLessons.includes(lesson.id)).length : 0;
    return `<article class="domain-card"><div class="domain-number">${domain.id}</div><div class="domain-copy"><span class="lesson-tag">${domain.weight} OF THE EXAM · ${domain.objectives.length} OBJECTIVES</span><h2>${domain.title}</h2><p>${domain.intro}</p><div class="domain-meta">${ready ? `${done} of ${domain1Lessons.length} lessons complete` : `${domain.objectives.length} objective lessons mapped`}</div></div><a class="primary-button" href="#domain/${domain.id}">${ready ? 'Open domain' : 'View objectives'} →</a></article>`;
  }).join('')}</div>`;
}

function showDomain(domainId) {
  const domain = course.domains.find((item) => item.id === domainId);
  if (!domain) return showCourses();
  const target = getRequiredElement('#app-view');
  getRequiredElement('#dashboard-view').hidden = true;
  target.hidden = false;
  setActiveNavigation('courses');
  if (domainId !== '1') {
    target.innerHTML = `<a class="back-link" href="#courses">← All domains</a><div class="page-heading"><p class="eyebrow">DOMAIN ${domain.id} · ${domain.weight} OF THE EXAM · COURSE MAP</p><h1>${domain.title}</h1><p>${domain.intro}</p></div><div class="lesson-list">${domain.objectives.map((objective) => `<article class="lesson-list-card"><div class="lesson-number">${objective.id}</div><div class="lesson-list-copy"><span class="lesson-tag">EXAM OBJECTIVE</span><h2>${objective.title}</h2><p>Planned lesson: plain-language introduction, examples, key terms, knowledge checks, and scenario practice.</p></div></article>`).join('')}</div><div class="callout"><strong>Course map</strong><p>This domain’s objective structure is ready. Its full beginner lessons will be developed after Domain 1.</p></div>`;
    return;
  }
  const completed = domain1Lessons.filter((lesson) => progress.completedLessons.includes(lesson.id)).length;
  target.innerHTML = `<div class="page-heading"><p class="eyebrow">DOMAIN 1 · 12% OF THE EXAM · 4 OBJECTIVES</p><h1>General Security Concepts</h1><p>${domain.intro}</p></div><article class="domain-intro"><h2>Begin here</h2><p>This course starts with everyday examples before introducing security vocabulary. You do not need to know networking or cybersecurity first. Each lesson moves from beginner ideas to practical decisions and then to exam-style scenarios.</p><div class="module-progress"><span>DOMAIN 1 PROGRESS</span><div class="mini-track"><span style="width:${Math.round((completed / domain1Lessons.length) * 100)}%"></span></div><strong>${completed} of ${domain1Lessons.length} lessons</strong></div></article><div class="page-heading objective-heading"><p class="eyebrow">LEARN BY EXAM OBJECTIVE</p><h2>Lessons</h2></div><div class="lesson-list">${domain1Lessons.map((lesson, index) => {
    const done = progress.completedLessons.includes(lesson.id);
    return `<article class="lesson-list-card"><div class="lesson-number ${done ? 'is-done' : ''}">${done ? '✓' : `0${index + 1}`}</div><div class="lesson-list-copy"><span class="lesson-tag">OBJECTIVE ${lesson.objective}</span><h2>${lesson.title}</h2><p>${lesson.subtitle}</p></div><a class="primary-button" href="#lesson/${lesson.id}">${done ? 'Review lesson' : 'Start lesson'} →</a></article>`;
  }).join('')}</div><div class="callout"><strong>After the lessons</strong><p>Review the key ideas, practice at three difficulty levels, then take the Domain 1 assessment.</p><a class="text-link" href="#review/1">Open Domain 1 review →</a></div>`;
}

function renderKnowledgeCheck(check, index) {
  return `<aside class="knowledge-check"><p class="eyebrow">${check.level} KNOWLEDGE CHECK</p><h3>${check.q}</h3><div class="answer-list">${check.answers.map(([text], answerIndex) => `<button class="answer-option inline-check-button" type="button" data-inline-check="${index}" data-choice="${answerIndex}"><span class="answer-letter">${String.fromCharCode(65 + answerIndex)}</span>${text}</button>`).join('')}</div><div class="inline-feedback" id="inline-feedback-${index}" hidden></div></aside>`;
}

function showLesson(lessonId) {
  const lesson = domain1Lessons.find((item) => item.id === lessonId) || domain1Lessons[0];
  const lessonIndex = domain1Lessons.findIndex((item) => item.id === lesson.id);
  const previousLesson = domain1Lessons[lessonIndex - 1];
  const nextLesson = domain1Lessons[lessonIndex + 1];
  const target = getRequiredElement('#app-view');
  const isDone = progress.completedLessons.includes(lesson.id);
  getRequiredElement('#dashboard-view').hidden = true;
  target.hidden = false;
  setActiveNavigation('courses');
  const sections = lesson.sections.map((section, index) => {
    const checkIndex = index < lesson.checks.length ? index : -1;
    return `<section><h2>${section.heading}</h2><p>${section.body}</p><div class="example-box"><strong>Why this matters</strong><p>${section.why}</p><strong>Real-world example</strong><p>${section.example}</p></div>${checkIndex >= 0 ? renderKnowledgeCheck(lesson.checks[checkIndex], checkIndex) : ''}</section>`;
  }).join('');
  target.innerHTML = `<a class="back-link" href="#domain/1">← Domain 1 lessons</a><div class="page-heading lesson-page-heading"><p class="eyebrow">DOMAIN 1 · OBJECTIVE ${lesson.objective} · BEGINNER → EXAM LEVEL</p><h1>${lesson.title}</h1><p>${lesson.subtitle}</p></div><article class="lesson-content"><div class="lesson-introduction"><strong>Start with an everyday idea</strong><p>${lesson.introduction}</p></div>${sections}<section class="terms-list"><h2>Words to remember</h2><dl>${lesson.terms.map(([term, definition]) => `<dt>${term}</dt><dd>${definition}</dd>`).join('')}</dl></section><div class="takeaway"><strong>Lesson recap</strong><p>${lesson.checks.map((check) => check.level).join(' → ')}: start with the idea, practice using it, then apply it to a scenario.</p></div><nav class="lesson-sequence" aria-label="Lesson navigation">${previousLesson ? `<a class="outline-button" href="#lesson/${previousLesson.id}">← ${previousLesson.title}</a>` : '<span></span>'}${nextLesson ? `<a class="outline-button" href="#lesson/${nextLesson.id}">${nextLesson.title} →</a>` : '<a class="outline-button" href="#review/1">Domain 1 review →</a>'}</nav><div class="lesson-actions"><a class="outline-button" href="#practice">Practice Domain 1 →</a><button class="primary-button" id="complete-lesson" type="button" ${isDone ? 'disabled' : ''}>${isDone ? 'Lesson completed ✓' : 'Mark lesson complete ✓'}</button></div></article>`;
  getRequiredElements('.inline-check-button', target).forEach((button) => button.addEventListener('click', () => answerInlineCheck(lesson, Number(button.dataset.inlineCheck), Number(button.dataset.choice))));
  getRequiredElement('#complete-lesson').addEventListener('click', () => {
    if (!progress.completedLessons.includes(lesson.id)) progress.completedLessons.push(lesson.id);
    recordStudyDay();
    saveProgress();
    showLesson(lesson.id);
    showMessage('Lesson completion saved.');
  });
}

function recordStudyDay() {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (!progress.activityDates.includes(today)) progress.activityDates.push(today);
}

function answerInlineCheck(lesson, checkIndex, selectedIndex) {
  const check = lesson.checks[checkIndex];
  const panel = getRequiredElement(`#inline-feedback-${checkIndex}`);
  const answers = getRequiredElements(`[data-inline-check="${checkIndex}"]`, getRequiredElement('#app-view'));
  answers.forEach((button, index) => {
    button.disabled = true;
    if (check.answers[index][1]) button.classList.add('correct');
    else if (index === selectedIndex) button.classList.add('incorrect');
  });
  panel.className = `inline-feedback ${check.answers[selectedIndex][1] ? 'right' : 'wrong'}`;
  panel.innerHTML = `<strong>${check.answers[selectedIndex][1] ? 'Correct.' : 'Let’s review.'}</strong>${check.answers.map(([text, correct, why]) => `<p><b>${correct ? 'Correct answer' : 'Why not ' + text}:</b> ${why}</p>`).join('')}`;
  panel.hidden = false;
  progress.knowledgeChecks[`${lesson.id}:${checkIndex}`] = { selectedIndex, correct: check.answers[selectedIndex][1] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function showReview() {
  const target = getRequiredElement('#app-view');
  getRequiredElement('#dashboard-view').hidden = true;
  target.hidden = false;
  setActiveNavigation('courses');
  target.innerHTML = `<a class="back-link" href="#domain/1">← Domain 1</a><div class="page-heading"><p class="eyebrow">REVIEW BEFORE THE ASSESSMENT</p><h1>Domain 1 review</h1><p>Bring the four objectives together. Use the summary to choose the right concept, then practice at the level that feels useful.</p></div><div class="review-list">${domain1Lessons.map((lesson) => `<article class="callout"><span class="lesson-tag">OBJECTIVE ${lesson.objective}</span><h2>${lesson.title}</h2><p>${lesson.sections.map((section) => section.heading).join(' · ')}</p><a class="text-link" href="#lesson/${lesson.id}">Review this lesson →</a></article>`).join('')}</div><article class="domain-intro"><h2>Choose your practice level</h2><p>Each question explains the correct choice and why the alternatives do not fit. You can repeat a level as often as you like.</p><div class="practice-levels"><a class="primary-button" href="#practice/beginner">Beginner practice →</a><a class="primary-button" href="#practice/intermediate">Intermediate practice →</a><a class="primary-button" href="#practice/exam">Exam scenarios →</a></div><a class="text-link" href="#assessment/1">Take the Domain 1 assessment →</a></article>`;
}

function showPractice(level = '') {
  const target = getRequiredElement('#app-view');
  getRequiredElement('#dashboard-view').hidden = true;
  target.hidden = false;
  setActiveNavigation('practice');
  if (!level || !course.domain1Practice[level]) {
    target.innerHTML = `<div class="page-heading"><p class="eyebrow">DOMAIN 1 · PRACTICE</p><h1>Choose a practice level</h1><p>Start with plain-language recall, build to applying an idea, or try exam-style scenarios.</p></div><div class="practice-levels">${[['beginner','Beginner','Learn the core ideas with everyday language.'],['intermediate','Intermediate','Choose tools and controls for a practical situation.'],['exam','Exam level','Read a scenario and identify the best answer.']].map(([id,title,description]) => `<a class="level-card" href="#practice/${id}"><span class="lesson-tag">DOMAIN 1</span><h2>${title}</h2><p>${description}</p><span class="text-link">Start practice →</span></a>`).join('')}</div><a class="back-link" href="#assessment/1">Ready? Take the Domain 1 assessment →</a>`;
    return;
  }
  startQuestionSet(course.domain1Practice[level], { type:'practice', title:`${level[0].toUpperCase()}${level.slice(1)} practice`, level });
}

function showAssessment(domainId) {
  if (domainId !== '1') return showDomain(domainId);
  const target = getRequiredElement('#app-view');
  getRequiredElement('#dashboard-view').hidden = true;
  target.hidden = false;
  setActiveNavigation('practice');
  startQuestionSet(course.domain1Assessment, { type:'assessment', title:'Domain 1 assessment', level:'assessment' });
}

function startQuestionSet(questions, details) {
  activeQuestions = questions;
  activeQuestionIndex = 0;
  selectedAnswers = [];
  answerLocked = false;
  activeQuizDetails = details;
  showQuestion();
}

let activeQuizDetails = { type:'practice', title:'Practice', level:'beginner' };

function showQuestion() {
  const target = getRequiredElement('#app-view');
  const question = activeQuestions[activeQuestionIndex];
  const lastScore = progress.quizScores.filter((entry) => entry.level === activeQuizDetails.level).at(-1);
  const feedbackId = `answer-feedback-${activeQuestionIndex}`;
  target.innerHTML = `<div class="page-heading"><p class="eyebrow">DOMAIN 1 · ${activeQuizDetails.level.toUpperCase()}</p><h1>${activeQuizDetails.title}</h1><p>Choose an answer to see feedback explaining why each option fits or does not fit.</p></div>${lastScore ? `<p class="last-score">Your last score at this level: <strong>${lastScore.score} / ${lastScore.total}</strong></p>` : ''}<article class="quiz-card"><div class="quiz-progress"><span>QUESTION ${activeQuestionIndex + 1} OF ${activeQuestions.length} · OBJECTIVE ${question.objective}</span><div class="mini-track"><span style="width:${((activeQuestionIndex + 1) / activeQuestions.length) * 100}%"></span></div></div><h2>${question.q}</h2><div class="answer-list">${question.answers.map(([text], answerIndex) => `<button class="answer-option" data-quiz-answer="${answerIndex}" type="button"><span class="answer-letter">${String.fromCharCode(65 + answerIndex)}</span>${text}</button>`).join('')}</div><div id="${feedbackId}" class="answer-feedback" hidden></div><button id="next-question" class="primary-button" type="button" disabled>${activeQuestionIndex === activeQuestions.length - 1 ? 'See your result' : 'Next question'} →</button></article>`;
  getRequiredElements('.answer-option', target).forEach((button) => button.addEventListener('click', () => chooseAnswer(Number(button.dataset.quizAnswer))));
  getRequiredElement('#next-question', target).addEventListener('click', advanceQuestion);
}

function chooseAnswer(selectedIndex) {
  if (answerLocked) return;
  answerLocked = true;
  selectedAnswers.push(selectedIndex);
  const question = activeQuestions[activeQuestionIndex];
  getRequiredElements('.answer-option', getRequiredElement('#app-view')).forEach((button, index) => {
    button.disabled = true;
    if (question.answers[index][1]) button.classList.add('correct');
    else if (index === selectedIndex) button.classList.add('incorrect');
  });
  const feedback = getRequiredElement(`#answer-feedback-${activeQuestionIndex}`);
  feedback.className = `answer-feedback ${question.answers[selectedIndex][1] ? 'right' : 'wrong'}`;
  feedback.innerHTML = `<strong>${question.answers[selectedIndex][1] ? 'Correct.' : 'Not quite—review the reasoning.'}</strong>${question.answers.map(([text, correct, explanation]) => `<p><b>${correct ? 'Correct answer' : 'Why not ' + text}:</b> ${explanation}</p>`).join('')}`;
  feedback.hidden = false;
  getRequiredElement('#next-question').disabled = false;
}

function advanceQuestion() {
  if (activeQuestionIndex < activeQuestions.length - 1) {
    activeQuestionIndex += 1;
    answerLocked = false;
    showQuestion();
    return;
  }
  const score = selectedAnswers.filter((answer, index) => activeQuestions[index].answers[answer][1]).length;
  const result = { score, total:activeQuestions.length, level:activeQuizDetails.level, type:activeQuizDetails.type, date:new Date().toISOString() };
  progress.quizScores.push(result);
  if (activeQuizDetails.type === 'assessment') progress.assessments['1'] = result;
  saveProgress();
  showResult(result);
}

function showResult(result) {
  const target = getRequiredElement('#app-view');
  target.innerHTML = `<article class="result-card"><span class="result-icon">${result.score >= Math.ceil(result.total * 0.8) ? '✦' : '✓'}</span><p class="eyebrow">${result.type === 'assessment' ? 'DOMAIN ASSESSMENT COMPLETE' : 'PRACTICE COMPLETE'}</p><h1>You scored ${result.score} out of ${result.total}</h1><p>${result.score >= Math.ceil(result.total * 0.8) ? 'Strong work. Keep reviewing the ideas you want to make automatic.' : 'A useful first attempt. Review the explanations and lessons, then try again.'}</p><button class="primary-button" id="retry-quiz" type="button">Try again →</button> <a class="outline-button" href="#review/1">Review Domain 1</a></article>`;
  getRequiredElement('#retry-quiz').addEventListener('click', () => activeQuizDetails.type === 'assessment' ? showAssessment('1') : showPractice(activeQuizDetails.level));
}

function showNotes() {
  const target = getRequiredElement('#app-view');
  getRequiredElement('#dashboard-view').hidden = true;
  target.hidden = false;
  setActiveNavigation('notes');
  target.innerHTML = `<div class="page-heading"><p class="eyebrow">YOUR PERSONAL STUDY SPACE</p><h1>My Notes</h1><p>Write down definitions, questions, or reminders. Your notes stay in this browser.</p></div><article class="notes-card"><label for="notes-text">Study notes</label><textarea id="notes-text" placeholder="Write a note in your own words…">${escapeHTML(progress.notes)}</textarea><p id="notes-status" class="notes-status">Saved on this device as you type.</p></article>`;
  getRequiredElement('#notes-text').addEventListener('input', (event) => {
    progress.notes = event.target.value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    getRequiredElement('#notes-status').textContent = 'Saved just now.';
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[character]));
}

function renderRoute() {
  const [route, id, level] = location.hash.slice(1).split('/');
  if (!route || route === 'home') showDashboard();
  else if (route === 'courses') showCourses();
  else if (route === 'domain') showDomain(id);
  else if (route === 'lesson') showLesson(id);
  else if (route === 'review') showReview();
  else if (route === 'assessment') showAssessment(id);
  else if (route === 'practice') showPractice(id);
  else if (route === 'notes') showNotes();
  else showDashboard();
}

getRequiredElement('#menu-button').addEventListener('click', (event) => {
  const sidebar = getRequiredElement('#sidebar');
  const isOpen = sidebar.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(isOpen));
});
getRequiredElements('.nav-link').forEach((link) => link.addEventListener('click', (event) => {
  event.preventDefault();
  location.hash = link.dataset.section;
}));
document.addEventListener('click', (event) => {
  const link = event.target.closest('[data-go]');
  if (link) { event.preventDefault(); location.hash = link.dataset.go; }
});
getRequiredElement('#streak-button').addEventListener('click', () => showMessage('Complete a lesson to record your study day.'));
getRequiredElement('.profile-button').addEventListener('click', () => showMessage('Progress is saved in this browser on this device.'));
getRequiredElement('#continue-button').addEventListener('click', (event) => {
  event.preventDefault();
  const next = domain1Lessons.find((lesson) => !progress.completedLessons.includes(lesson.id));
  location.hash = next ? `lesson/${next.id}` : 'domain/1';
});
window.addEventListener('hashchange', renderRoute);
getRequiredElement('#today-label').textContent = new Intl.DateTimeFormat('en-US', { weekday:'long', month:'long', day:'numeric' }).format(new Date()).toUpperCase();
updateDashboard();
renderRoute();
