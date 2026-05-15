const STORAGE_KEY = 'todo-reminder-tasks-v1';
const form = document.getElementById('todo-form');
const list = document.getElementById('todo-list');
const reminderBox = document.getElementById('reminder-box');
const identity = document.getElementById('identity');

let tasks = loadTasks();

fetch('/api/me')
  .then((r) => r.json())
  .then((user) => {
    identity.textContent = `Signed in as: ${user.claims.name} (${user.claims.email}) [${user.mode}]`;
  })
  .catch(() => {
    identity.textContent = 'Unable to read user identity header.';
  });

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('title').value.trim();
  const dueAt = document.getElementById('dueAt').value;
  if (!title || !dueAt) return;

  tasks.push({ id: crypto.randomUUID(), title, dueAt, done: false });
  persist();
  form.reset();
  render();
});

function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function render() {
  const outstanding = tasks.filter((t) => !t.done).sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
  list.innerHTML = '';

  for (const task of outstanding) {
    const li = document.createElement('li');
    li.innerHTML = `
      <span><strong>${task.title}</strong><br><small>Due: ${new Date(task.dueAt).toLocaleString()}</small></span>
      <span>
        <button class="done" data-id="${task.id}" data-action="done">Done</button>
        <button class="delete" data-id="${task.id}" data-action="delete">Delete</button>
      </span>
    `;
    list.appendChild(li);
  }

  updateReminder(outstanding);
}

list.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  const { id, action } = btn.dataset;
  if (action === 'done') {
    tasks = tasks.map((t) => (t.id === id ? { ...t, done: true } : t));
  }
  if (action === 'delete') {
    tasks = tasks.filter((t) => t.id !== id);
  }

  persist();
  render();
});

function updateReminder(outstanding) {
  const now = Date.now();
  const overdue = outstanding.filter((t) => new Date(t.dueAt).getTime() < now);

  if (overdue.length > 0) {
    reminderBox.hidden = false;
    reminderBox.innerHTML = `<strong>⏰ Reminder:</strong> You have ${overdue.length} overdue task(s).`;

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Todo reminder', {
        body: `You have ${overdue.length} overdue task(s).`
      });
    }
  } else {
    reminderBox.hidden = true;
  }
}

if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

render();
setInterval(render, 60000);
