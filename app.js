const STORAGE_KEYS = {
  users: 'stp_users',
  rooms: 'stp_rooms',
  quizzes: 'stp_quizzes',
  authToken: 'stp_auth_token',
  currentUser: 'stp_current_user'
};

const APP_NAME = 'StudyBuddy';

const qs = (selector, scope = document) => scope.querySelector(selector);
const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

const state = {
  users: [],
  rooms: [],
  quizzes: [],
  currentUserId: null,
  authToken: null,
  activeRoomId: null,
  quizSession: null,
  quizTimer: null,
  quizWarnings: 0,
  loginAttempts: 0,
  registerAttempts: 0,
  registerBiometric: false,
  registerOtp: null,
  registerOtpVerified: false,
  loginBiometric: false,
  loginOtp: null,
  loginOtpVerified: false
};

const motivationalLines = [
  'Keep your streak going! You are almost at a new record.',
  'Daily consistency beats last-minute cramming.',
  'Two focused sessions today will compound your gains.',
  'Your future self is cheering for this next study sprint.',
  'Momentum looks good. Finish one more task today.'
];

const aiReplies = [
  'Try a 25-minute focus sprint, then review the notes in your own words.',
  'Break the topic into three sub-concepts, then test yourself with a mini quiz.',
  'If this is confusing, try explaining it as if teaching a friend.',
  'Look for the definition, formula, and one real-world example before moving on.',
  'I can help you plan a study schedule if you share your exam date.'
];

function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function generateId(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now()}`;
}

function seedData() {
  if (state.users.length > 0) return;

  const teacherId = generateId('user');
  const studentId = generateId('user');

  const teacher = {
    id: teacherId,
    role: 'Teacher',
    name: 'Aditi Kapoor',
    phone: '+91 98765 43210',
    email: 'aditi.kapoor@studybuddy.test',
    parentPhone: '',
    groupCode: 'IND-101',
    attendanceLogs: [],
    scores: 0,
    streaks: 4,
    performanceGraphData: [30, 42, 55, 48, 60, 72, 68],
    biometricEnrolled: true,
    notifications: ['Daily report ready for your review.'],
    studyMinutes: 220
  };

  const student = {
    id: studentId,
    role: 'Student',
    name: 'Rohan Mehta',
    phone: '+91 90123 45678',
    email: 'rohan.mehta@studybuddy.test',
    parentPhone: '+91 91234 56789',
    groupCode: 'IND-101',
    attendanceLogs: [
      { time: new Date().toISOString(), type: 'Login', detail: 'Biometric verified' }
    ],
    scores: 78,
    streaks: 6,
    performanceGraphData: [40, 52, 65, 70, 78, 80, 84],
    biometricEnrolled: true,
    notifications: [],
    studyMinutes: 310
  };

  const roomId = generateId('room');
  const room = {
    id: roomId,
    name: 'Applied Mathematics',
    creatorId: teacherId,
    groupCode: 'IND-101',
    members: [teacherId, studentId],
    materials: [
      { title: 'Vector Calculus Notes', url: 'https://example.com/materials/vector-calculus' },
      { title: 'Practice Worksheet', url: 'https://example.com/materials/worksheet' }
    ],
    assignments: [
      {
        id: generateId('assign'),
        title: 'Gradient & Divergence Problems',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'Open',
        completedBy: []
      }
    ],
    onlineClasses: [
      {
        id: generateId('class'),
        videoLink: 'https://zoom.us/j/placeholder',
        startedAt: new Date().toISOString(),
        attendance: []
      }
    ]
  };

  const quiz = {
    id: generateId('quiz'),
    roomId,
    approved: true,
    questions: [
      {
        question: 'What is the gradient of a scalar field used for?',
        options: ['Measuring curl', 'Direction of steepest ascent', 'Surface area', 'Vector magnitude'],
        answerIndex: 1,
        explanation: 'The gradient points toward the steepest increase of the scalar field.'
      },
      {
        question: 'Which theorem connects divergence to flux across a surface?',
        options: ['Green\'s Theorem', 'Gauss\'s Theorem', 'Stokes\' Theorem', 'Mean Value Theorem'],
        answerIndex: 1,
        explanation: 'Gauss\'s (divergence) theorem relates divergence to surface flux.'
      }
    ],
    scores: []
  };

  state.users = [teacher, student];
  state.rooms = [room];
  state.quizzes = [quiz];

  saveData(STORAGE_KEYS.users, state.users);
  saveData(STORAGE_KEYS.rooms, state.rooms);
  saveData(STORAGE_KEYS.quizzes, state.quizzes);
}

function hydrateState() {
  state.users = loadData(STORAGE_KEYS.users, []);
  state.rooms = loadData(STORAGE_KEYS.rooms, []);
  state.quizzes = loadData(STORAGE_KEYS.quizzes, []);
  state.currentUserId = localStorage.getItem(STORAGE_KEYS.currentUser);
  state.authToken = localStorage.getItem(STORAGE_KEYS.authToken);
  seedData();
}

function setAuth(userId) {
  const token = generateId('token');
  state.authToken = token;
  state.currentUserId = userId;
  localStorage.setItem(STORAGE_KEYS.authToken, token);
  localStorage.setItem(STORAGE_KEYS.currentUser, userId);
}

function clearAuth() {
  state.authToken = null;
  state.currentUserId = null;
  localStorage.removeItem(STORAGE_KEYS.authToken);
  localStorage.removeItem(STORAGE_KEYS.currentUser);
}

function getCurrentUser() {
  return state.users.find(user => user.id === state.currentUserId);
}

function updateUser(updatedUser) {
  state.users = state.users.map(user => (user.id === updatedUser.id ? updatedUser : user));
  saveData(STORAGE_KEYS.users, state.users);
}

function updateRoom(updatedRoom) {
  state.rooms = state.rooms.map(room => (room.id === updatedRoom.id ? updatedRoom : room));
  saveData(STORAGE_KEYS.rooms, state.rooms);
}

function updateQuiz(updatedQuiz) {
  state.quizzes = state.quizzes.map(quiz => (quiz.id === updatedQuiz.id ? updatedQuiz : quiz));
  saveData(STORAGE_KEYS.quizzes, state.quizzes);
}

function showToast(message) {
  const toast = qs('#toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 2600);
}

function openModal(title, bodyHtml, options = {}) {
  qs('#modal-title').textContent = title;
  const modalBody = qs('#modal-body');
  modalBody.innerHTML = bodyHtml;
  const closeBtn = qs('#modal-close');
  closeBtn.style.display = options.hideClose ? 'none' : 'inline-flex';
  qs('#modal').classList.remove('hidden');
}

function closeModal() {
  qs('#modal-close').style.display = 'inline-flex';
  qs('#modal').classList.add('hidden');
}

function setScreen(screenId) {
  qsa('.screen').forEach(screen => screen.classList.remove('active'));
  qs(`#${screenId}`).classList.add('active');
}

function setAuthTab(tab) {
  qsa('.auth-tabs .tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.authTab === tab);
  });
  qsa('.auth-form').forEach(form => form.classList.remove('active'));
  qs(`#${tab}-form`).classList.add('active');

  if (tab === 'login') {
    state.loginAttempts = 0;
    state.loginBiometric = false;
    state.loginOtp = null;
    qs('#login-attempts').textContent = 'Attempts: 0 / 3';
    qs('#otp-box').classList.add('hidden');
    qs('#otp-display').textContent = 'OTP: ----';
    qs('#otp-input').value = '';
  }

  if (tab === 'register') {
    state.registerAttempts = 0;
    state.registerBiometric = false;
    state.registerOtp = null;
    state.registerOtpVerified = false;
    qs('#register-attempts').textContent = 'Attempts: 0 / 3';
    qs('#enroll-status').textContent = 'Not enrolled yet.';
    qs('#enroll-status').style.color = 'var(--accent)';
    qs('#register-form button.primary').disabled = false;
    qs('#register-otp-display').textContent = 'OTP: ----';
    qs('#register-otp-input').value = '';
  }
}

function setPage(page) {
  qsa('.tab-nav .tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });
  qsa('.page').forEach(section => section.classList.remove('active'));
  qs(`#page-${page}`).classList.add('active');
}

function logAttendance(user, type, detail = '') {
  const logEntry = { time: new Date().toISOString(), type, detail };
  user.attendanceLogs = [logEntry, ...(user.attendanceLogs || [])];
  updateUser(user);
}

function calculateAttendanceRate(user) {
  const logs = user.attendanceLogs || [];
  if (logs.length === 0) return 0;
  const lastSevenDays = logs.filter(log => {
    const logDate = new Date(log.time);
    return Date.now() - logDate.getTime() < 7 * 24 * 60 * 60 * 1000;
  });
  return Math.min(100, Math.round((lastSevenDays.length / 7) * 100));
}

function drawLineChart(canvas, data) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const padding = 20;
  const maxValue = Math.max(...data, 10);
  const stepX = (width - padding * 2) / (data.length - 1);

  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i += 1) {
    const y = padding + (height - padding * 2) * (i / 4);
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#4de0b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  data.forEach((value, index) => {
    const x = padding + stepX * index;
    const y = height - padding - (value / maxValue) * (height - padding * 2);
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  ctx.fillStyle = '#f2b05e';
  data.forEach((value, index) => {
    const x = padding + stepX * index;
    const y = height - padding - (value / maxValue) * (height - padding * 2);
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function renderDashboard(user) {
  const rooms = state.rooms.filter(room => room.members.includes(user.id));
  const isTeacher = user.role === 'Teacher';
  const teacherStudents = isTeacher
    ? Array.from(new Set(
      rooms
        .flatMap(room => room.members)
        .map(memberId => state.users.find(entry => entry.id === memberId))
        .filter(entry => entry?.role === 'Student')
        .map(entry => entry.id)
    )).map(id => state.users.find(entry => entry.id === id)).filter(Boolean)
    : [];

  qs('#dashboard-name').textContent = user.name.split(' ')[0];
  qs('#dashboard-nudge').textContent = isTeacher
    ? 'Monitor class performance and upcoming deadlines.'
    : motivationalLines[Math.floor(Math.random() * motivationalLines.length)];
  qs('#metric-attendance').textContent = `${calculateAttendanceRate(user)}%`;
  qs('#metric-bio').textContent = isTeacher
    ? 'Not Required'
    : (user.biometricEnrolled ? 'Enrolled' : 'Not Enrolled');

  if (isTeacher) {
    const classAvgScore = teacherStudents.length
      ? Math.round(teacherStudents.reduce((sum, student) => sum + (student.scores || 0), 0) / teacherStudents.length)
      : 0;
    qs('#metric-streak-label').textContent = 'Active Students';
    qs('#metric-streak').textContent = `${teacherStudents.length}`;
    qs('#metric-score-label').textContent = 'Class Avg Score';
    qs('#metric-score').textContent = `${classAvgScore}%`;
    qs('#score-breakdown').textContent = `Across ${teacherStudents.length} students`;
  } else {
    const userQuizScores = state.quizzes
      .flatMap(quiz => quiz.scores)
      .filter(score => score.userId === user.id)
      .map(score => score.score);
    const avgScore = userQuizScores.length
      ? Math.round(userQuizScores.reduce((sum, value) => sum + value, 0) / userQuizScores.length)
      : 0;
    qs('#metric-streak-label').textContent = 'Current Streak';
    qs('#metric-streak').textContent = `${user.streaks || 0} days`;
    qs('#metric-score-label').textContent = 'Overall Score';
    qs('#metric-score').textContent = user.scores || 0;
    qs('#score-breakdown').textContent = `Quiz average: ${avgScore}%`;
  }

  const reportBtn = qs('#generate-report');
  reportBtn.style.display = isTeacher ? 'inline-flex' : 'none';
  qs('#view-attendance').style.display = isTeacher ? 'none' : 'inline-flex';
  qs('#attendance-card').style.display = isTeacher ? 'none' : 'grid';
  qs('#motivation-card').style.display = isTeacher ? 'none' : 'grid';
  qs('#todo-title').textContent = isTeacher ? 'Pending Assignments' : 'To-Do Assignments';

  const dashboardRooms = qs('#dashboard-rooms');
  dashboardRooms.innerHTML = rooms.length
    ? rooms.map(room => `
        <div class="list-item">
          <div>
            <strong>${room.name}</strong>
            <small>Group code: ${room.groupCode}</small>
          </div>
          <button class="ghost" data-room-open="${room.id}">Open</button>
        </div>
      `).join('')
    : '<p class="helper">No rooms yet. Join with a group code.</p>';

  const upcoming = qs('#upcoming-list');
  const upcomingItems = rooms.flatMap(room =>
    room.assignments.map(assign => ({ room, assign }))
  ).filter(item => new Date(item.assign.dueDate) > new Date());
  upcoming.innerHTML = upcomingItems.length
    ? upcomingItems.map(item => `
        <div class="list-item">
          <div>
            <strong>${item.assign.title}</strong>
            <small>${item.room.name} · Due ${new Date(item.assign.dueDate).toLocaleDateString()}</small>
          </div>
          <span class="progress-pill">Pending</span>
        </div>
      `).join('')
    : '<p class="helper">No upcoming assignments.</p>';

  const todos = qs('#todo-list');
  if (isTeacher) {
    const pendingTeacherItems = rooms.flatMap(room =>
      room.assignments.map(assign => {
        const roomStudents = room.members.filter(memberId => state.users.find(entry => entry.id === memberId)?.role === 'Student');
        const submitted = assign.completedBy.filter(memberId => roomStudents.includes(memberId)).length;
        return { room, assign, total: roomStudents.length, submitted };
      })
    );
    todos.innerHTML = pendingTeacherItems.length
      ? pendingTeacherItems.map(item => `
          <div class="list-item">
            <div>
              <strong>${item.assign.title}</strong>
              <small>${item.room.name} · ${item.submitted}/${item.total} submitted</small>
            </div>
            <span class="progress-pill">Due ${new Date(item.assign.dueDate).toLocaleDateString()}</span>
          </div>
        `).join('')
      : '<p class="helper">No assignments to review.</p>';
  } else {
    const todoItems = rooms.flatMap(room =>
      room.assignments
        .filter(assign => !assign.completedBy.includes(user.id))
        .map(assign => ({ room, assign }))
    );
    todos.innerHTML = todoItems.length
      ? todoItems.map(item => `
          <div class="list-item">
            <div>
              <strong>${item.assign.title}</strong>
              <small>${item.room.name} · Due ${new Date(item.assign.dueDate).toLocaleDateString()}</small>
            </div>
            <button class="ghost" data-complete="${item.assign.id}" data-room="${item.room.id}">Mark Done</button>
          </div>
        `).join('')
      : '<p class="helper">All caught up. Great work.</p>';
  }

  const leaderboard = qs('#leaderboard');
  const leaders = [...state.users.filter(entry => entry.role === 'Student')]
    .sort((a, b) => (b.scores + b.streaks) - (a.scores + a.streaks))
    .slice(0, 5);
  leaderboard.innerHTML = leaders.map((leader, index) => `
      <div class="list-item">
        <div>
          <strong>${index + 1}. ${leader.name}</strong>
          <small>${leader.role}</small>
        </div>
        <span>${leader.scores} pts · ${leader.streaks} streak</span>
      </div>
    `).join('');

  const chartData = isTeacher
    ? (teacherStudents.length
      ? Array.from({ length: 7 }, (_, index) => {
        const values = teacherStudents.map(student => student.performanceGraphData?.[index]).filter(value => typeof value === 'number');
        if (!values.length) return 0;
        return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
      })
      : [20, 30, 25, 40, 45, 50, 55])
    : (user.performanceGraphData?.length ? user.performanceGraphData : [20, 30, 25, 40, 45, 50, 55]);
  drawLineChart(qs('#progress-chart'), chartData);
}

function renderRooms(user) {
  const roomsList = qs('#rooms-list');
  const rooms = state.rooms.filter(room => room.members.includes(user.id));

  roomsList.innerHTML = rooms.length
    ? rooms.map(room => `
        <div class="list-item">
          <div>
            <strong>${room.name}</strong>
            <small>Group code: ${room.groupCode}</small>
          </div>
          <button class="ghost" data-room-open="${room.id}">Open</button>
        </div>
      `).join('')
    : '<p class="helper">No rooms yet.</p>';

  const roomActions = qs('#room-actions');
  if (user.role === 'Teacher') {
    roomActions.innerHTML = `
      <h4>Create a Room</h4>
      <label>
        Room Name
        <input id="room-name" type="text" placeholder="e.g., Data Structures" />
      </label>
      <button class="primary" id="create-room">Create Room</button>
      <p class="helper">Share the auto-generated group code with students.</p>
    `;
  } else {
    roomActions.innerHTML = `
      <h4>Join with Code</h4>
      <label>
        Group Code
        <input id="join-code" type="text" placeholder="Enter group code" />
      </label>
      <button class="primary" id="join-room">Join Room</button>
      <p class="helper">Use the code provided by your teacher.</p>
    `;
  }

  qs('#room-detail').classList.add('hidden');
  qs('#room-detail').innerHTML = '';
}

function renderRoomDetail(roomId) {
  const user = getCurrentUser();
  const room = state.rooms.find(item => item.id === roomId);
  if (!room) return;

  state.activeRoomId = roomId;
  const detail = qs('#room-detail');
  detail.classList.remove('hidden');

  const assignmentsHtml = room.assignments.length
    ? room.assignments.map(assign => {
        const completed = assign.completedBy.includes(user.id);
        return `
          <div class="list-item">
            <div>
              <strong>${assign.title}</strong>
              <small>Due ${new Date(assign.dueDate).toLocaleDateString()}</small>
            </div>
            ${user.role === 'Teacher'
              ? `<span class="progress-pill">${assign.status}</span>`
              : `<button class="ghost" data-assignment-complete="${assign.id}">${completed ? 'Completed' : 'Mark Complete'}</button>`}
          </div>
        `;
      }).join('')
    : '<p class="helper">No assignments posted yet.</p>';

  const materialsHtml = room.materials.length
    ? room.materials.map((material, index) => {
        const materialId = material.id || `legacy_${index}`;
        const sourceText = material.url?.startsWith('data:')
          ? `Uploaded file${material.fileName ? ` · ${material.fileName}` : ''}`
          : material.url;
        return `
          <div class="list-item">
            <div>
              <strong>${material.title}</strong>
              <small>${sourceText}</small>
            </div>
            <div>
              <button class="ghost" data-open-material="${materialId}">Open</button>
              <button class="ghost" data-download-material="${materialId}">Download</button>
            </div>
          </div>
        `;
      }).join('')
    : '<p class="helper">No materials uploaded yet.</p>';

  const classesHtml = room.onlineClasses.length
    ? room.onlineClasses.map(session => `
        <div class="list-item">
          <div>
            <strong>Live Session</strong>
            <small>Link: ${session.videoLink}</small>
          </div>
          ${user.role === 'Teacher'
            ? '<span class="progress-pill">Live</span>'
            : `<button class="ghost" data-join-class="${session.id}">Join</button>`}
        </div>
      `).join('')
    : '<p class="helper">No classes scheduled.</p>';

  detail.innerHTML = `
    <div class="section">
      <h5>${room.name}</h5>
      <p class="helper">Group code: ${room.groupCode} · ${room.members.length} members</p>
    </div>
    <div class="section">
      <h5>Materials</h5>
      ${materialsHtml}
      ${user.role === 'Teacher' ? `
        <label>
          Material title
          <input id="material-title" type="text" placeholder="e.g., Week 4 Slides" />
        </label>
        <label>
          Material URL
          <input id="material-url" type="text" placeholder="https://" />
        </label>
        <label>
          Upload file (optional)
          <input id="material-file" type="file" />
        </label>
        <button class="primary" id="add-material">Upload Material</button>
      ` : ''}
    </div>
    <div class="section">
      <h5>Assignments</h5>
      ${assignmentsHtml}
      ${user.role === 'Teacher' ? `
        <label>
          Assignment title
          <input id="assignment-title" type="text" placeholder="e.g., Quiz prep worksheet" />
        </label>
        <label>
          Due date
          <input id="assignment-due" type="date" />
        </label>
        <button class="primary" id="add-assignment">Add Assignment</button>
      ` : ''}
    </div>
    <div class="section">
      <h5>Study Timer</h5>
      <div class="list-item">
        <div>
          <strong id="timer-display">00:00</strong>
          <small>Auto logs study time for performance analytics.</small>
        </div>
        <button class="ghost" id="toggle-timer">Start Study Session</button>
      </div>
    </div>
    <div class="section">
      <h5>Online Classes</h5>
      ${classesHtml}
      ${user.role === 'Teacher' ? `
        <label>
          Live Class Video Link
          <input id="class-link" type="text" placeholder="Paste Zoom or Meet link" />
        </label>
        <button class="primary" id="start-class">Start Session</button>
      ` : ''}
    </div>
  `;
}

function renderQuizStudio(user) {
  const studio = qs('#quiz-studio');

  if (user.role === 'Teacher') {
    const myRooms = state.rooms.filter(room => room.creatorId === user.id);
    const roomOptions = myRooms.map(room => `<option value="${room.id}">${room.name}</option>`).join('');

    studio.innerHTML = `
      <label>
        Select Room
        <select id="quiz-room-select">
          ${roomOptions || '<option value="">No rooms yet</option>'}
        </select>
      </label>
      <button class="primary" id="generate-quiz">AI Generate Questions</button>
      <div id="quiz-editor" class="list"></div>
    `;
  } else {
    const myQuizzes = state.quizzes.filter(quiz => {
      const room = state.rooms.find(item => item.id === quiz.roomId);
      return quiz.approved && room && room.members.includes(user.id);
    });

    studio.innerHTML = myQuizzes.length
      ? myQuizzes.map(quiz => {
          const room = state.rooms.find(item => item.id === quiz.roomId);
          return `
            <div class="list-item">
              <div>
                <strong>${room ? room.name : 'Room Quiz'}</strong>
                <small>${quiz.questions.length} questions · Approved</small>
              </div>
              <button class="ghost" data-start-quiz="${quiz.id}">Start</button>
            </div>
          `;
        }).join('')
      : '<p class="helper">No approved quizzes yet. Ask your teacher to publish.</p>';
  }
}

function renderQuizEditor(quiz) {
  const editor = qs('#quiz-editor');
  if (!editor) return;

  editor.innerHTML = quiz.questions.map((question, index) => `
    <div class="list-item" data-question-index="${index}">
      <div>
        <strong>Q${index + 1}</strong>
        <input type="text" class="question-input" value="${question.question}" />
        ${question.options.map((option, optIndex) => `
          <input type="text" class="option-input" data-option-index="${optIndex}" value="${option}" />
        `).join('')}
        <small>Correct option: ${question.options[question.answerIndex]}</small>
      </div>
    </div>
  `).join('') + `
    <button class="primary" id="approve-quiz">Approve Quiz</button>
  `;
}

function collectQuizEdits(quiz) {
  const editor = qs('#quiz-editor');
  if (!editor) return quiz;

  const questionItems = qsa('[data-question-index]', editor);
  questionItems.forEach(item => {
    const index = Number(item.dataset.questionIndex);
    const questionInput = qs('.question-input', item);
    const optionInputs = qsa('.option-input', item);
    if (!quiz.questions[index]) return;
    quiz.questions[index].question = questionInput.value.trim() || quiz.questions[index].question;
    quiz.questions[index].options = optionInputs.map(input => input.value.trim() || input.value);
  });

  return quiz;
}

function createSampleQuestions() {
  return [
    {
      question: 'Which data structure is best for LIFO order?',
      options: ['Queue', 'Stack', 'Linked List', 'Heap'],
      answerIndex: 1,
      explanation: 'Stacks use Last-In-First-Out ordering.'
    },
    {
      question: 'Which technique reduces time complexity by storing results?',
      options: ['Recursion', 'Memoization', 'Sorting', 'Iteration'],
      answerIndex: 1,
      explanation: 'Memoization caches results for reuse.'
    },
    {
      question: 'What is the goal of normalization in databases?',
      options: ['Speed up queries', 'Reduce redundancy', 'Increase storage', 'Improve visuals'],
      answerIndex: 1,
      explanation: 'Normalization removes redundancy to keep data consistent.'
    },
    {
      question: 'Which is a primary benefit of unit testing?',
      options: ['More colors', 'Quick feedback on bugs', 'Higher bandwidth', 'Shorter lectures'],
      answerIndex: 1,
      explanation: 'Unit tests catch regressions early.'
    }
  ];
}

function renderQuizPlayer(user) {
  const player = qs('#quiz-player');

  if (!state.quizSession) {
    player.innerHTML = '<p class="helper">Start a quiz to begin. Anti-cheat monitoring activates during the attempt.</p>';
    return;
  }

  const quiz = state.quizzes.find(item => item.id === state.quizSession.quizId);
  if (!quiz) return;

  const current = quiz.questions[state.quizSession.index];
  player.innerHTML = `
    <div>
      <div class="list-item">
        <div>
          <strong>Question ${state.quizSession.index + 1} / ${quiz.questions.length}</strong>
          <small>Timer: <span id="quiz-timer">${state.quizSession.remaining}s</span></small>
        </div>
        <span class="progress-pill">Anti-cheat ON</span>
      </div>
      <h4>${current.question}</h4>
      <form id="quiz-form" class="list">
        ${current.options.map((option, idx) => `
          <label class="list-item">
            <input type="radio" name="answer" value="${idx}" required />
            <span>${option}</span>
          </label>
        `).join('')}
        <button class="primary" type="submit">${state.quizSession.index === quiz.questions.length - 1 ? 'Submit Quiz' : 'Next Question'}</button>
      </form>
    </div>
  `;
}

function startQuiz(quizId) {
  const quiz = state.quizzes.find(item => item.id === quizId);
  if (!quiz) return;

  state.quizSession = {
    quizId,
    index: 0,
    answers: [],
    remaining: 300
  };
  state.quizWarnings = 0;
  addQuizGuards();
  renderQuizPlayer(getCurrentUser());
  startQuizTimer();
}

function startQuizTimer() {
  clearInterval(state.quizTimer);
  state.quizTimer = setInterval(() => {
    if (!state.quizSession) return;
    state.quizSession.remaining -= 1;
    const timerEl = qs('#quiz-timer');
    if (timerEl) timerEl.textContent = state.quizSession.remaining;
    if (state.quizSession.remaining <= 0) {
      finalizeQuiz();
    }
  }, 1000);
}

function finalizeQuiz() {
  clearInterval(state.quizTimer);
  const user = getCurrentUser();
  const quiz = state.quizzes.find(item => item.id === state.quizSession.quizId);
  if (!quiz) return;

  const answers = state.quizSession.answers;
  let score = 0;
  const explanationBlocks = [];
  quiz.questions.forEach((question, index) => {
    const isCorrect = answers[index] === question.answerIndex;
    if (isCorrect) {
      score += 1;
    } else {
      explanationBlocks.push(`<div class="list-item"><div><strong>${question.question}</strong><small>${question.explanation}</small></div></div>`);
    }
  });

  const scorePercent = Math.round((score / quiz.questions.length) * 100);
  quiz.scores = quiz.scores.filter(entry => entry.userId !== user.id);
  quiz.scores.push({ userId: user.id, score: scorePercent });
  updateQuiz(quiz);

  user.scores = Math.round((user.scores + scorePercent) / 2);
  user.streaks = scorePercent >= 60 ? user.streaks + 1 : 0;
  const performance = user.performanceGraphData || [];
  user.performanceGraphData = [...performance.slice(-6), scorePercent];
  updateUser(user);

  state.quizSession = null;
  removeQuizGuards();

  qs('#quiz-player').innerHTML = `
    <div class="list">
      <div class="list-item">
        <div>
          <strong>Quiz Completed</strong>
          <small>Score: ${scorePercent}%</small>
        </div>
        <span class="progress-pill">Streak ${user.streaks}</span>
      </div>
      <h4>AI Explanations for Mistakes</h4>
      ${explanationBlocks.length ? explanationBlocks.join('') : '<p class="helper">Perfect score! No explanations needed.</p>'}
    </div>
  `;

  showToast('Quiz submitted. Score updated.');
  renderDashboard(user);
  renderQuizStudio(user);
}

function addQuizGuards() {
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('beforeunload', handleBeforeUnload);
}

function removeQuizGuards() {
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  window.removeEventListener('beforeunload', handleBeforeUnload);
}

function handleVisibilityChange() {
  if (!state.quizSession) return;
  if (document.hidden) {
    state.quizWarnings += 1;
    showToast(`Warning ${state.quizWarnings}: Tab switch detected.`);
  }
}

function handleBeforeUnload(event) {
  if (!state.quizSession) return;
  event.preventDefault();
  event.returnValue = '';
}

function handleQuizSubmission(event) {
  event.preventDefault();
  if (!state.quizSession) return;
  const formData = new FormData(event.target);
  const answer = Number(formData.get('answer'));
  state.quizSession.answers.push(answer);

  const quiz = state.quizzes.find(item => item.id === state.quizSession.quizId);
  if (!quiz) return;

  if (state.quizSession.index < quiz.questions.length - 1) {
    state.quizSession.index += 1;
    renderQuizPlayer(getCurrentUser());
  } else {
    finalizeQuiz();
  }
}

function renderProfile(user) {
  const profileCard = qs('#profile-card');
  profileCard.innerHTML = `
    <h4>Account Details</h4>
    <div class="list-item">
      <div>
        <strong>${user.name}</strong>
        <small>${user.role}</small>
      </div>
      <span>${user.email}</span>
    </div>
    <div class="list-item">
      <div>
        <strong>Phone</strong>
        <small>${user.phone}</small>
      </div>
      <span>Group ${user.groupCode || '—'}</span>
    </div>
    <div class="list-item">
      <div>
        <strong>Biometric Enrolled</strong>
        <small>${user.role === 'Teacher' ? 'Not Required' : (user.biometricEnrolled ? 'Yes' : 'No')}</small>
      </div>
      <span>${user.role === 'Teacher' ? 'Optional' : (user.biometricEnrolled ? 'Active' : 'Required')}</span>
    </div>
    ${user.role === 'Student' ? `
      <div class="list-item">
        <div>
          <strong>Parent Phone</strong>
          <small>${user.parentPhone || 'Not provided'}</small>
        </div>
        <span>Alerts Enabled</span>
      </div>
    ` : ''}
    <div class="list-item">
      <div>
        <strong>Data Sharing</strong>
        <small>Opt-in enabled</small>
      </div>
      <span class="progress-pill">Privacy Protected</span>
    </div>
  `;

  const notificationCard = qs('#notification-card');
  const notices = user.notifications || [];
  notificationCard.innerHTML = `
    <h4>Notifications</h4>
    ${notices.length ? notices.map(note => `
      <div class="list-item">
        <div>
          <strong>Alert</strong>
          <small>${note}</small>
        </div>
      </div>
    `).join('') : '<p class="helper">No alerts yet.</p>'}
    <div class="list-item">
      <div>
        <strong>Data Privacy</strong>
        <small>No sensitive data stored in this prototype.</small>
      </div>
    </div>
  `;
}

function renderApp() {
  const user = getCurrentUser();
  if (!user) return;

  qs('#user-role').textContent = user.role;
  qs('#session-chip').textContent = `Session: ${user.role}`;
  const aiTab = qs('.tab-nav [data-page="ai"]');
  const aiPage = qs('#page-ai');
  if (user.role === 'Teacher') {
    aiTab.style.display = 'none';
    aiPage.style.display = 'none';
    setPage('dashboard');
  } else {
    aiTab.style.display = 'inline-flex';
    aiPage.style.display = 'block';
  }
  renderDashboard(user);
  renderRooms(user);
  renderQuizStudio(user);
  renderQuizPlayer(user);
  renderProfile(user);
}

function showAttendanceModal(user) {
  const logs = user.attendanceLogs || [];
  const logHtml = logs.length
    ? logs.map(log => `
        <div class="list-item">
          <div>
            <strong>${log.type}</strong>
            <small>${new Date(log.time).toLocaleString()}</small>
          </div>
          <span>${log.detail || 'Verified'}</span>
        </div>
      `).join('')
    : '<p class="helper">No attendance logs yet.</p>';

  openModal('Attendance Logs', `<div class="list">${logHtml}</div>`);
}

function generateDailyReport(user) {
  const rooms = state.rooms.filter(room => room.creatorId === user.id);
  const reportContent = [
    `${APP_NAME} Daily Report`,
    `Date: ${new Date().toLocaleDateString()}`,
    '',
    `Faculty: ${user.name}`,
    `Rooms: ${rooms.length}`,
    '',
    ...rooms.map(room => {
      const members = room.members.map(id => state.users.find(u => u.id === id)?.name || 'Student');
      const memberScores = room.members.map(id => state.users.find(u => u.id === id)?.scores || 0);
      const avgRoomScore = memberScores.length
        ? Math.round(memberScores.reduce((sum, value) => sum + value, 0) / memberScores.length)
        : 0;
      const attendanceCount = room.members.reduce((count, id) => {
        const member = state.users.find(u => u.id === id);
        return count + (member?.attendanceLogs?.length || 0);
      }, 0);
      const totalStudyMinutes = room.members.reduce((count, id) => {
        const member = state.users.find(u => u.id === id);
        return count + (member?.studyMinutes || 0);
      }, 0);
      return `Room: ${room.name}\nMembers: ${members.join(', ')}\nAssignments: ${room.assignments.length}\nAttendance logs: ${attendanceCount}\nAverage score: ${avgRoomScore}%\nStudy minutes (total): ${totalStudyMinutes}\n`;
    })
  ].join('\n');

  openModal('Daily Report Preview', `<pre>${reportContent}</pre><button class="primary" id="download-report">Download PDF</button>`);

  setTimeout(() => {
    const downloadBtn = qs('#download-report');
    if (!downloadBtn) return;
    downloadBtn.addEventListener('click', () => {
      const blob = new Blob([reportContent], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'studybuddy-daily-report.pdf';
      link.click();
      URL.revokeObjectURL(url);
    });
  }, 0);
}

function setupAuthHandlers() {
  qsa('.auth-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => setAuthTab(btn.dataset.authTab));
  });

  qs('#register-role').addEventListener('change', event => {
    const isStudent = event.target.value === 'Student';
    qsa('.student-only').forEach(label => {
      label.style.display = isStudent ? 'flex' : 'none';
    });
    qs('#register-biometric-box').style.display = isStudent ? 'grid' : 'none';
    state.registerBiometric = false;
    state.registerAttempts = 0;
    qs('#register-attempts').textContent = 'Attempts: 0 / 3';
    qs('#enroll-status').textContent = isStudent ? 'Not enrolled yet.' : 'Not required for teachers.';
    qs('#enroll-status').style.color = 'var(--muted)';
  });

  qs('#login-role').addEventListener('change', event => {
    const isStudent = event.target.value === 'Student';
    qs('#login-biometric-box').style.display = isStudent ? 'grid' : 'none';
    qs('#otp-box').classList.add('hidden');
    if (!isStudent) {
      state.loginAttempts = 0;
      state.loginBiometric = false;
      qs('#login-attempts').textContent = 'Attempts: 0 / 3';
      qs('#otp-display').textContent = 'OTP: ----';
      qs('#otp-input').value = '';
    }
  });

  qsa('[data-biometric]').forEach(button => {
    button.addEventListener('click', () => {
      if (state.registerAttempts >= 3) {
        showToast('Registration locked. Please retry later.');
        return;
      }
      const success = Math.random() > 0.3;
      if (success) {
        state.registerBiometric = true;
        qs('#enroll-status').textContent = 'Biometric enrollment successful.';
        qs('#enroll-status').style.color = 'var(--accent)';
        qs('#register-attempts').textContent = `Attempts: ${state.registerAttempts} / 3`;
      } else {
        state.registerAttempts += 1;
        qs('#register-attempts').textContent = `Attempts: ${state.registerAttempts} / 3`;
        qs('#enroll-status').textContent = 'Enrollment failed. Try again.';
        qs('#enroll-status').style.color = 'var(--accent-2)';
        if (state.registerAttempts >= 3) {
          qs('#register-form button.primary').disabled = true;
          showToast('Biometric enrollment failed 3 times. Registration denied.');
        }
      }
    });
  });

  qs('#login-biometric').addEventListener('click', () => {
    if (state.loginAttempts >= 3) return;
    const success = Math.random() > 0.3;
    if (success) {
      state.loginBiometric = true;
      qs('#login-attempts').textContent = 'Biometric verified.';
      showToast('Biometric verified.');
    } else {
      state.loginAttempts += 1;
      qs('#login-attempts').textContent = `Attempts: ${state.loginAttempts} / 3`;
      if (state.loginAttempts >= 3) {
        qs('#otp-box').classList.remove('hidden');
        showToast('Biometric failed. OTP required.');
      }
    }
  });

  qs('#send-otp').addEventListener('click', () => {
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    state.loginOtp = otp;
    qs('#otp-display').textContent = `OTP: ${otp}`;
    showToast('OTP sent (simulated).');
  });

  qs('#register-send-otp').addEventListener('click', () => {
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    state.registerOtp = otp;
    state.registerOtpVerified = false;
    qs('#register-otp-display').textContent = `OTP: ${otp}`;
    showToast('Registration OTP sent (simulated).');
  });

  qs('#register-otp-input').addEventListener('input', event => {
    const value = event.target.value.trim();
    if (value.length === 4 && value === state.registerOtp) {
      state.registerOtpVerified = true;
      showToast('OTP verified. You can complete registration.');
    }
  });

  qs('#login-form').addEventListener('submit', event => {
    event.preventDefault();
    const role = qs('#login-role').value;
    const identifier = qs('#login-identifier').value.trim();
    const user = state.users.find(entry => entry.role === role && (entry.email === identifier || entry.phone === identifier));
    if (!user) {
      showToast('No matching user found.');
      return;
    }

    if (role === 'Teacher') {
      logAttendance(user, 'Login', 'Teacher login');
      setAuth(user.id);
      setScreen('app-shell');
      renderApp();
      return;
    }

    const otpInput = qs('#otp-input').value.trim();
    if (!state.loginBiometric) {
      if (state.loginAttempts < 3) {
        showToast('Please complete biometric verification.');
        return;
      }
      if (otpInput !== state.loginOtp) {
        showToast('OTP verification failed.');
        return;
      }
      state.loginOtpVerified = true;
      if (user.role === 'Student') {
        const message = 'Your child used OTP for login.';
        user.notifications = [message, ...(user.notifications || [])];
        updateUser(user);
        showToast('Parent alert sent (simulated).');
      }
      logAttendance(user, 'Login', 'OTP verified');
    } else {
      logAttendance(user, 'Login', 'Biometric verified');
    }

    setAuth(user.id);
    setScreen('app-shell');
    renderApp();
  });

  qs('#register-form').addEventListener('submit', event => {
    event.preventDefault();
    const role = qs('#register-role').value;
    const name = qs('#register-name').value.trim();
    const email = qs('#register-email').value.trim();
    const phone = qs('#register-phone').value.trim();
    const parentPhone = qs('#register-parent').value.trim();
    const groupCode = qs('#register-group').value.trim();

    if (!state.registerOtpVerified) {
      showToast('OTP verification required.');
      return;
    }

    if (role === 'Student') {
      if (!state.registerBiometric) {
        showToast('Biometric enrollment required.');
        return;
      }
      if (state.registerAttempts >= 3) {
        showToast('Registration locked. Please retry later.');
        return;
      }
    }

    if (role === 'Student' && !parentPhone) {
      showToast('Parent phone is required for students.');
      return;
    }

    const newUser = {
      id: generateId('user'),
      role,
      name,
      phone,
      email,
      parentPhone: role === 'Student' ? parentPhone : '',
      groupCode,
      attendanceLogs: [],
      scores: 0,
      streaks: 0,
      performanceGraphData: [15, 18, 20, 22, 25, 27, 30],
      biometricEnrolled: role === 'Student',
      notifications: [`Welcome to ${APP_NAME}!`],
      studyMinutes: 0
    };

    state.users.push(newUser);
    saveData(STORAGE_KEYS.users, state.users);

    if (groupCode) {
      const matchingRoom = state.rooms.find(room => room.groupCode === groupCode);
      if (matchingRoom) {
        matchingRoom.members.push(newUser.id);
        updateRoom(matchingRoom);
      }
    }

    showToast('Welcome email sent (simulated).');
    setAuth(newUser.id);
    logAttendance(newUser, 'Login', 'Biometric verified');
    setScreen('app-shell');
    renderApp();
  });
}

function setupNavigation() {
  qsa('.tab-nav .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setPage(btn.dataset.page);
    });
  });

  qs('#logout-btn').addEventListener('click', () => {
    clearAuth();
    setScreen('auth-screen');
    showToast('Logged out successfully.');
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function getMaterialById(room, materialId) {
  return room.materials.find((material, index) => material.id === materialId || `legacy_${index}` === materialId);
}

function isPdfMaterial(material) {
  if (!material) return false;
  if (material.mimeType && material.mimeType.toLowerCase().includes('pdf')) return true;
  if (material.fileName && material.fileName.toLowerCase().endsWith('.pdf')) return true;
  if (material.url && material.url.startsWith('data:application/pdf')) return true;
  if (material.url && material.url.toLowerCase().includes('.pdf')) return true;
  return false;
}

function triggerMaterialDownload(material) {
  if (!material?.url) {
    showToast('No downloadable source found for this material.');
    return;
  }
  const link = document.createElement('a');
  link.href = material.url;
  link.download = material.fileName || `${material.title || 'material'}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function openMaterialForUser(user, material) {
  if (!material?.url) {
    showToast('Material source is not available.');
    return;
  }

  if (isPdfMaterial(material)) {
    const isStudent = user.role === 'Student';
    if (isStudent) {
      ensureStudyTimerRunning();
    }

    const modalContent = `
      <div class="pdf-viewer-shell">
        <iframe class="pdf-frame" src="${material.url}" title="${material.title}"></iframe>
        <div class="pdf-actions">
          <button class="ghost" id="download-pdf-inline">Download PDF</button>
          ${isStudent ? '<button class="primary" id="finish-pdf-study">Finish PDF and Go to Quiz</button>' : ''}
        </div>
      </div>
    `;
    openModal(material.title, modalContent, { hideClose: isStudent });

    setTimeout(() => {
      const inlineDownload = qs('#download-pdf-inline');
      if (inlineDownload) {
        inlineDownload.addEventListener('click', () => triggerMaterialDownload(material));
      }
      const finishBtn = qs('#finish-pdf-study');
      if (finishBtn) {
        finishBtn.addEventListener('click', () => {
          closeModal();
          endStudyTimer({ showSummary: false, goToQuiz: true });
        });
      }
    }, 0);
    return;
  }

  window.open(material.url, '_blank', 'noopener,noreferrer');
  showToast('Material opened in a new tab.');
}

function handleRoomInteractions(event) {
  const user = getCurrentUser();
  if (!user) return;

  if (event.target.matches('[data-room-open]')) {
    const roomId = event.target.dataset.roomOpen;
    renderRoomDetail(roomId);
  }

  if (event.target.id === 'create-room') {
    const name = qs('#room-name').value.trim();
    if (!name) {
      showToast('Room name required.');
      return;
    }
    const newRoom = {
      id: generateId('room'),
      name,
      creatorId: user.id,
      groupCode: `STP-${Math.floor(1000 + Math.random() * 9000)}`,
      members: [user.id],
      materials: [],
      assignments: [],
      onlineClasses: []
    };
    state.rooms.push(newRoom);
    saveData(STORAGE_KEYS.rooms, state.rooms);
    user.groupCode = newRoom.groupCode;
    updateUser(user);
    renderRooms(user);
    showToast('Room created. Share the group code.');
  }

  if (event.target.id === 'join-room') {
    const code = qs('#join-code').value.trim();
    const room = state.rooms.find(item => item.groupCode === code);
    if (!room) {
      showToast('Invalid group code.');
      return;
    }
    if (!room.members.includes(user.id)) {
      room.members.push(user.id);
      updateRoom(room);
    }
    user.groupCode = room.groupCode;
    updateUser(user);
    renderRooms(user);
    showToast('Joined room successfully.');
  }

  if (event.target.id === 'add-material') {
    const room = state.rooms.find(item => item.id === state.activeRoomId);
    const title = qs('#material-title').value.trim();
    const url = qs('#material-url').value.trim();
    const fileInput = qs('#material-file');
    const file = fileInput?.files?.[0];

    if (!title && !url && !file) {
      showToast('Material title and URL or file required.');
      return;
    }

    if (file) {
      readFileAsDataUrl(file)
        .then(dataUrl => {
          room.materials.push({
            id: generateId('material'),
            title: title || file.name,
            url: dataUrl,
            mimeType: file.type || '',
            fileName: file.name
          });
          updateRoom(room);
          renderRoomDetail(room.id);
          showToast('Material uploaded successfully.');
        })
        .catch(() => showToast('Failed to process the selected file.'));
      return;
    }

    room.materials.push({
      id: generateId('material'),
      title: title || 'Reference Material',
      url,
      mimeType: url.toLowerCase().includes('.pdf') ? 'application/pdf' : 'link',
      fileName: title || 'material'
    });
    updateRoom(room);
    renderRoomDetail(room.id);
    showToast('Material link added.');
  }

  if (event.target.id === 'add-assignment') {
    const room = state.rooms.find(item => item.id === state.activeRoomId);
    const title = qs('#assignment-title').value.trim();
    const dueDate = qs('#assignment-due').value;
    if (!title || !dueDate) {
      showToast('Assignment title and due date required.');
      return;
    }
    room.assignments.push({
      id: generateId('assign'),
      title,
      dueDate: new Date(dueDate).toISOString(),
      status: 'Open',
      completedBy: []
    });
    updateRoom(room);
    renderRoomDetail(room.id);
  }

  if (event.target.matches('[data-assignment-complete]')) {
    const room = state.rooms.find(item => item.id === state.activeRoomId);
    const assignId = event.target.dataset.assignmentComplete;
    const assignment = room.assignments.find(item => item.id === assignId);
    if (!assignment.completedBy.includes(user.id)) {
      assignment.completedBy.push(user.id);
    }
    updateRoom(room);
    renderRoomDetail(room.id);
    renderDashboard(user);
  }

  if (event.target.matches('[data-complete]')) {
    const room = state.rooms.find(item => item.id === event.target.dataset.room);
    const assignId = event.target.dataset.complete;
    const assignment = room.assignments.find(item => item.id === assignId);
    if (!assignment.completedBy.includes(user.id)) {
      assignment.completedBy.push(user.id);
    }
    updateRoom(room);
    renderDashboard(user);
  }

  if (event.target.id === 'toggle-timer') {
    toggleStudyTimer(event.target);
  }

  if (event.target.matches('[data-open-material]')) {
    const room = state.rooms.find(item => item.id === state.activeRoomId);
    if (!room) return;
    const materialId = event.target.dataset.openMaterial;
    const material = getMaterialById(room, materialId);
    if (!material) {
      showToast('Material not found.');
      return;
    }
    openMaterialForUser(user, material);
  }

  if (event.target.matches('[data-download-material]')) {
    const room = state.rooms.find(item => item.id === state.activeRoomId);
    if (!room) return;
    const materialId = event.target.dataset.downloadMaterial;
    const material = getMaterialById(room, materialId);
    if (!material) {
      showToast('Material not found.');
      return;
    }
    triggerMaterialDownload(material);
  }

  if (event.target.id === 'start-class') {
    const room = state.rooms.find(item => item.id === state.activeRoomId);
    const link = qs('#class-link').value.trim();
    if (!link) {
      showToast('Video link required.');
      return;
    }
    room.onlineClasses.push({
      id: generateId('class'),
      videoLink: link,
      startedAt: new Date().toISOString(),
      attendance: []
    });
    updateRoom(room);
    renderRoomDetail(room.id);
    showToast('Class session started.');
  }

  if (event.target.matches('[data-join-class]')) {
    const room = state.rooms.find(item => item.id === state.activeRoomId);
    const classId = event.target.dataset.joinClass;
    const session = room.onlineClasses.find(item => item.id === classId);
    handleBiometricGate(user, () => {
      session.attendance.push({ userId: user.id, joinedAt: new Date().toISOString() });
      updateRoom(room);
      logAttendance(user, 'Class Join', 'Biometric/OTP verified');
      showToast('Attendance logged. Joining class now.');
      openModal('Post-class Quiz', '<p>Ready for a quick recap quiz?</p><button class=\"primary\" id=\"post-class-quiz\">Start Quiz</button>');
      setTimeout(() => {
        const quizBtn = qs('#post-class-quiz');
        if (quizBtn) {
          quizBtn.addEventListener('click', () => {
            closeModal();
            setPage('quizzes');
          });
        }
      }, 0);
    });
  }
}

let studyTimerInterval = null;
let studyTimerStart = null;

function startStudyTimer(button) {
  if (studyTimerInterval) return;
  studyTimerStart = Date.now();
  if (button) button.textContent = 'End Study Session';
  studyTimerInterval = setInterval(() => {
    const elapsed = Date.now() - studyTimerStart;
    const minutes = Math.floor(elapsed / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);
    const timerDisplay = qs('#timer-display');
    if (timerDisplay) {
      timerDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
  }, 1000);
}

function endStudyTimer(options = {}) {
  const { showSummary = true, goToQuiz = false } = options;
  const user = getCurrentUser();
  if (!user) return;
  if (!studyTimerInterval) {
    if (goToQuiz) setPage('quizzes');
    return;
  }

  clearInterval(studyTimerInterval);
  studyTimerInterval = null;
  const elapsedMs = Date.now() - studyTimerStart;
  const minutes = Math.max(1, Math.round(elapsedMs / 60000));
  user.studyMinutes += minutes;
  user.performanceGraphData = [...(user.performanceGraphData || []).slice(-6), Math.min(100, user.studyMinutes % 100)];
  updateUser(user);
  showToast(`Study session logged: ${minutes} minutes.`);
  const timerButton = qs('#toggle-timer');
  if (timerButton) timerButton.textContent = 'Start Study Session';
  const timerDisplay = qs('#timer-display');
  if (timerDisplay) timerDisplay.textContent = '00:00';

  if (showSummary) {
    openModal('Study Session Complete', '<p>Would you like to take a quick quiz now?</p><button class="primary" id="go-to-quiz">Go to Quiz</button>');
    setTimeout(() => {
      const goBtn = qs('#go-to-quiz');
      if (goBtn) {
        goBtn.addEventListener('click', () => {
          closeModal();
          setPage('quizzes');
        });
      }
    }, 0);
    return;
  }

  if (goToQuiz) {
    setPage('quizzes');
  }
}

function ensureStudyTimerRunning() {
  if (studyTimerInterval) return;
  startStudyTimer(qs('#toggle-timer'));
}

function toggleStudyTimer(button) {
  const user = getCurrentUser();
  if (!user) return;

  if (studyTimerInterval) {
    endStudyTimer({ showSummary: true, goToQuiz: false });
  } else {
    startStudyTimer(button);
  }
}

function handleBiometricGate(user, onSuccess) {
  if (user.role === 'Teacher') {
    onSuccess();
    return;
  }
  let attempts = 0;
  let otp = null;

  openModal('Biometric Verification', `
    <p>Biometric verification required. You have 3 attempts.</p>
    <button class="primary" id="bio-verify">Verify Biometric</button>
    <div id="bio-status" class="helper"></div>
    <div id="bio-otp" class="hidden">
      <div class="otp-actions">
        <button class="ghost" id="bio-send-otp">Send OTP</button>
        <span id="bio-otp-display">OTP: ----</span>
      </div>
      <label>
        Enter OTP
        <input id="bio-otp-input" type="text" maxlength="4" />
      </label>
    </div>
  `);

  setTimeout(() => {
    const verifyBtn = qs('#bio-verify');
    const status = qs('#bio-status');
    const otpBox = qs('#bio-otp');

    verifyBtn.addEventListener('click', () => {
      const success = Math.random() > 0.3;
      if (success) {
        status.textContent = 'Biometric verified.';
        closeModal();
        onSuccess();
      } else {
        attempts += 1;
        status.textContent = `Attempt ${attempts} failed.`;
        if (attempts >= 3) {
          otpBox.classList.remove('hidden');
          status.textContent = 'Biometric failed. OTP required.';
        }
      }
    });

    qs('#bio-send-otp').addEventListener('click', () => {
      otp = Math.floor(1000 + Math.random() * 9000).toString();
      qs('#bio-otp-display').textContent = `OTP: ${otp}`;
    });

    qs('#bio-otp-input').addEventListener('change', event => {
      if (event.target.value.trim() === otp) {
        closeModal();
        if (user.role === 'Student') {
          const message = 'Parent alert: OTP used for class attendance.';
          user.notifications = [message, ...(user.notifications || [])];
          updateUser(user);
        }
        onSuccess();
      }
    });
  }, 0);
}

function handleQuizInteractions(event) {
  const user = getCurrentUser();
  if (!user) return;

  if (event.target.id === 'generate-quiz') {
    const roomId = qs('#quiz-room-select').value;
    if (!roomId) {
      showToast('Select a room first.');
      return;
    }
    const quiz = {
      id: generateId('quiz'),
      roomId,
      approved: false,
      questions: createSampleQuestions(),
      scores: []
    };
    state.quizzes.push(quiz);
    saveData(STORAGE_KEYS.quizzes, state.quizzes);
    renderQuizEditor(quiz);
    showToast('AI questions generated (simulated).');
  }

  if (event.target.id === 'approve-quiz') {
    let latestQuiz = state.quizzes[state.quizzes.length - 1];
    if (!latestQuiz) return;
    latestQuiz = collectQuizEdits(latestQuiz);
    latestQuiz.approved = true;
    updateQuiz(latestQuiz);
    showToast('Quiz approved and published.');
    renderQuizStudio(user);
  }

  if (event.target.matches('[data-start-quiz]')) {
    startQuiz(event.target.dataset.startQuiz);
    renderQuizPlayer(user);
  }
}

function handleDashboardInteractions(event) {
  const user = getCurrentUser();
  if (!user) return;

  if (event.target.id === 'view-attendance') {
    showAttendanceModal(user);
  }

  if (event.target.id === 'generate-report') {
    if (user.role !== 'Teacher') {
      showToast('Reports are available for teachers only.');
      return;
    }
    generateDailyReport(user);
  }

}

function setupGlobalHandlers() {
  qs('#modal-close').addEventListener('click', closeModal);
  qs('#page-rooms').addEventListener('click', handleRoomInteractions);
  qs('#page-quizzes').addEventListener('click', handleQuizInteractions);
  qs('#page-dashboard').addEventListener('click', handleDashboardInteractions);
  qs('#quiz-player').addEventListener('submit', event => {
    if (event.target && event.target.id === 'quiz-form') {
      handleQuizSubmission(event);
    }
  });
  qs('#dashboard-rooms').addEventListener('click', handleRoomInteractions);
  qs('#rooms-list').addEventListener('click', handleRoomInteractions);
}

function setupChat() {
  const chatWindow = qs('#chat-window');
  const chatForm = qs('#chat-form');

  chatForm.addEventListener('submit', event => {
    event.preventDefault();
    const input = qs('#chat-input');
    const message = input.value.trim();
    if (!message) return;

    chatWindow.innerHTML += `<div class="chat-bubble user">${message}</div>`;
    input.value = '';

    const reply = aiReplies[Math.floor(Math.random() * aiReplies.length)];
    setTimeout(() => {
      chatWindow.innerHTML += `<div class="chat-bubble">${reply}</div>`;
      chatWindow.scrollTop = chatWindow.scrollHeight;
    }, 500);
  });
}

function init() {
  hydrateState();
  setupAuthHandlers();
  setupNavigation();
  setupGlobalHandlers();
  setupChat();

  if (state.authToken && state.currentUserId) {
    setScreen('app-shell');
    renderApp();
  } else {
    setScreen('auth-screen');
  }
}

init();
