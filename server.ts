import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { LiveQuizRoomManager } from './server/liveQuizRooms.ts';
import { QrAttendanceManager } from './server/qrAttendance.ts';
import { BatchDatabaseManager } from './server/batchDatabase.ts';
import { WorkspaceStore as EditingProjectStore } from './server/editingProjectStore.ts';
import type { AppNotification as EditingProjectNotification } from './src/editingProject/types/index.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const liveQuizRooms = new LiveQuizRoomManager();
const qrAttendance = new QrAttendanceManager();
const batchDb = new BatchDatabaseManager();
const editingProjectStore = new EditingProjectStore();
const wss = new WebSocketServer({ noServer: true });
const editingProjectWss = new WebSocketServer({ noServer: true });

function broadcastEditingProject(payload: {
  type: string;
  data?: unknown;
  notification?: EditingProjectNotification;
}) {
  const message = JSON.stringify(payload);
  editingProjectWss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

function broadcastEditingProjectSync(notifications: EditingProjectNotification[] = []) {
  broadcastEditingProject({ type: 'workspace:sync', data: editingProjectStore.getState() });
  for (const notification of notifications) {
    broadcastEditingProject({ type: 'notification:push', notification });
  }
}

app.use(express.json({ limit: '10mb' }));

// In-memory data store seeded for backend endpoints
let exams = [
  { id: 1, day: 1, classCode: '302', time: '8:00 am', title: 'Math Exam', grade: 'Grade 12', status: 'Confirmed', students: 19, theme: 'periwinkle' },
  { id: 2, day: 1, classCode: '303', time: '9:00 am', title: 'Physics Exam', grade: 'Grade 10', status: 'Confirmed', students: 18, theme: 'peach' },
  { id: 3, day: 3, classCode: '304', time: '8:00 am', title: 'Art Exam', grade: 'Grade 9', status: 'Confirmed', students: 20, theme: 'coral' },
  { id: 4, day: 3, classCode: '302', time: '9:00 am', title: 'Math Exam', grade: 'Grade 12', status: 'Confirmed', students: 19, theme: 'periwinkle' },
];

let assignments = [
  {
    id: 'ASG-01',
    classCode: 'Class 302',
    subject: 'Mathematics · Grade 12',
    title: 'Problem Set 4: Implicit Differentiation & Related Rates',
    dueDate: 'Fri, 13 Feb · 11:59 pm',
    status: 'Active',
    submitted: 21,
    total: 24,
    theme: 'periwinkle',
    submissions: [
      { id: 'SUB-1', initials: 'JW', name: 'James Wilson', time: 'Submitted 2h ago', status: 'Graded', score: 92, color: 'bg-[#C4F0DC] text-[#146C43]' },
      { id: 'SUB-2', initials: 'SA', name: 'Sarah Anderson', time: 'Submitted 4h ago', status: 'Graded', score: 96, color: 'bg-[#D6D4FF] text-[#3F3B99]' },
    ],
  },
];

// Backend API Endpoints (Ready to connect to PostgreSQL, SQLite, or Firebase)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'Servolution API', time: new Date().toISOString() });
});

// Exams
app.get('/api/exams', (_req: Request, res: Response) => {
  res.json(exams);
});

app.post('/api/exams', (req: Request, res: Response) => {
  const newExam = { id: Date.now(), ...req.body };
  exams.push(newExam);
  res.status(201).json(newExam);
});

// Assignments
app.get('/api/assignments', (_req: Request, res: Response) => {
  res.json(assignments);
});

app.post('/api/assignments', (req: Request, res: Response) => {
  const newAsg = { id: 'ASG-' + Date.now(), submitted: 0, submissions: [], ...req.body };
  assignments.push(newAsg);
  res.status(201).json(newAsg);
});

// LiveQuiz Room Lookup
app.get('/api/livequiz/room/:code', (req: Request, res: Response) => {
  const summary = liveQuizRooms.getRoomSummary(String(req.params.code || ''));
  if (!summary) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }
  res.json(summary);
});

// QR Attendance Session & Check-In Endpoints
app.post('/api/attendance/qr-session', (req: Request, res: Response) => {
  const session = qrAttendance.createSession(req.body || {});
  res.status(201).json(session);
});

app.post('/api/attendance/qr-session/:id/rotate', (req: Request, res: Response) => {
  const result = qrAttendance.rotateSessionKey(String(req.params.id || ''));
  if (!result.ok) {
    res.status(404).json({ error: result.error });
    return;
  }
  res.json({ key: result.key });
});

app.get('/api/attendance/qr-session/:id', (req: Request, res: Response) => {
  const key = typeof req.query.k === 'string' ? req.query.k : '';
  const result = qrAttendance.verifySessionForScan(String(req.params.id || ''), key);
  if (!result.ok) {
    res.status(result.statusCode).json({ error: result.error });
    return;
  }
  res.json({
    session: result.session,
    checkIns: result.checkIns,
    scanGrant: result.scanGrant,
  });
});

app.post('/api/attendance/qr-checkin', (req: Request, res: Response) => {
  const { sessionId, crewName, scanGrant } = req.body || {};
  const result = qrAttendance.recordCheckIn(
    String(sessionId || ''),
    String(crewName || ''),
    typeof scanGrant === 'string' ? scanGrant : ''
  );
  if (!result.ok) {
    res.status(result.statusCode).json({ error: result.error });
    return;
  }

  if (!result.alreadyCheckedIn) {
    const packet = JSON.stringify({
      type: 'attendance:checkin',
      payload: result.record,
    });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(packet);
      }
    }
  }

  res.status(result.alreadyCheckedIn ? 200 : 201).json({
    alreadyCheckedIn: result.alreadyCheckedIn,
    record: result.record,
    session: result.session,
  });
});

app.get('/api/attendance/checkins', (req: Request, res: Response) => {
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;
  res.json(qrAttendance.getCheckIns(sessionId));
});

// Unified Batch & Year Database Endpoints
app.get('/api/batches', (_req: Request, res: Response) => {
  res.json(batchDb.getStore());
});

app.put('/api/batches/store', (req: Request, res: Response) => {
  const saved = batchDb.replaceStore(req.body || { activeBatchId: '', batches: [] });
  res.json(saved);
});

app.put('/api/batches/active', (req: Request, res: Response) => {
  const batchId = String(req.body?.batchId || '');
  const result = batchDb.setActiveBatch(batchId);
  if (!result.ok) {
    res.status(404).json({ error: result.error });
    return;
  }
  res.json(result);
});

app.put('/api/batches/:id', (req: Request, res: Response) => {
  const batchId = String(req.params.id || '');
  const payload = req.body || {};
  if (!batchId) {
    res.status(400).json({ error: 'Batch ID required' });
    return;
  }
  const saved = batchDb.upsertBatch({ ...payload, id: batchId });
  res.json(saved);
});

app.delete('/api/batches/:id', (req: Request, res: Response) => {
  const batchId = String(req.params.id || '');
  const result = batchDb.deleteBatch(batchId);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json(result.store);
});

// Editing Project Workspace API Endpoints
app.get('/api/editing-project/workspace', (_req: Request, res: Response) => {
  const autoNotifications = editingProjectStore.enforceAutoStopTimers();
  if (autoNotifications.length > 0) {
    broadcastEditingProjectSync(autoNotifications);
  }
  res.json(editingProjectStore.getState());
});

app.post('/api/editing-project/work-items', (req: Request, res: Response) => {
  const { item, triggeredNotifications, error } = editingProjectStore.createWorkItem(req.body);
  if (error || !item) {
    res.status(403).json({ error: error || 'Tidak memiliki izin untuk membuat pekerjaan ini.' });
    return;
  }
  broadcastEditingProjectSync(triggeredNotifications);
  res.status(201).json({ item, triggeredNotifications, state: editingProjectStore.getState() });
});

app.patch('/api/editing-project/work-items/:id', (req: Request, res: Response) => {
  const { item, triggeredNotifications } = editingProjectStore.updateWorkItem(req.params.id, req.body);
  if (!item) {
    res.status(404).json({ error: 'Item pekerjaan tidak ditemukan' });
    return;
  }
  broadcastEditingProjectSync(triggeredNotifications);
  res.json({ item, triggeredNotifications, state: editingProjectStore.getState() });
});

app.post('/api/editing-project/work-items/:id/workflow', (req: Request, res: Response) => {
  const { item, triggeredNotifications, error } = editingProjectStore.transitionProjectWorkflow(
    req.params.id,
    req.body
  );
  if (error || !item) {
    res.status(400).json({ error: error || 'Gagal memproses alur project.' });
    return;
  }
  broadcastEditingProjectSync(triggeredNotifications);
  res.json({ item, triggeredNotifications, state: editingProjectStore.getState() });
});

app.delete('/api/editing-project/work-items/:id', (req: Request, res: Response) => {
  const ok = editingProjectStore.deleteWorkItem(req.params.id);
  if (!ok) {
    res.status(404).json({ error: 'Item pekerjaan tidak ditemukan' });
    return;
  }
  broadcastEditingProjectSync();
  res.json({ ok: true, state: editingProjectStore.getState() });
});

app.post('/api/editing-project/timers/start', (req: Request, res: Response) => {
  const autoNotifications = editingProjectStore.enforceAutoStopTimers();
  const { workItemId, crewId, note, autoStopAt, timezoneOffsetMinutes } = req.body as {
    workItemId: string;
    crewId: string;
    note?: string;
    autoStopAt?: string;
    timezoneOffsetMinutes?: number;
  };
  const timer = editingProjectStore.startTimer(workItemId, crewId, note, {
    autoStopAt,
    timezoneOffsetMinutes,
  });
  if (!timer) {
    res.status(404).json({ error: 'Pekerjaan tidak ditemukan' });
    return;
  }
  broadcastEditingProjectSync(autoNotifications);
  res.status(201).json({ timer, state: editingProjectStore.getState() });
});

app.post('/api/editing-project/timers/:id/stop', (req: Request, res: Response) => {
  const { endedAt, autoStopped } = (req.body || {}) as {
    endedAt?: string;
    autoStopped?: boolean;
  };
  const result = editingProjectStore.stopTimer(req.params.id, { endedAt, autoStopped });
  if (!result) {
    res.status(404).json({ error: 'Timer aktif tidak ditemukan' });
    return;
  }
  broadcastEditingProjectSync(result.notification ? [result.notification] : []);
  res.json({ ...result, state: editingProjectStore.getState() });
});

app.post('/api/editing-project/time-logs/manual', (req: Request, res: Response) => {
  const { log, error } = editingProjectStore.addManualTimeLog(req.body);
  if (error || !log) {
    res.status(400).json({ error: error || 'Gagal mencatat log manual.' });
    return;
  }
  broadcastEditingProjectSync();
  res.status(201).json({ log, state: editingProjectStore.getState() });
});

app.patch('/api/editing-project/crew/:id/capacity', (req: Request, res: Response) => {
  const { maxWeeklyHours } = req.body as { maxWeeklyHours: number };
  const { crew, overloadNotif } = editingProjectStore.updateCrewCapacity(
    req.params.id,
    Number(maxWeeklyHours)
  );
  if (!crew) {
    res.status(404).json({ error: 'Anggota kru tidak ditemukan' });
    return;
  }
  broadcastEditingProjectSync(overloadNotif ? [overloadNotif] : []);
  res.json({ crew, overloadNotif, state: editingProjectStore.getState() });
});

app.post('/api/editing-project/crew', (req: Request, res: Response) => {
  const { name, role, accessRole, division, maxWeeklyHours, email } = (req.body || {}) as {
    name?: string;
    role?: string;
    accessRole?: 'admin_project' | 'video_manager' | 'tech_manager' | 'crew';
    division?: 'Shooting' | 'Editing' | 'Installasi' | 'Operasional';
    maxWeeklyHours?: number;
    email?: string;
  };
  if (!name || !name.trim()) {
    res.status(400).json({ error: 'Nama crew wajib diisi' });
    return;
  }
  const crew = editingProjectStore.createCrewMember({
    name,
    role: role || 'Production Crew',
    accessRole: accessRole || 'crew',
    division: division || 'Editing',
    maxWeeklyHours: maxWeeklyHours ? Number(maxWeeklyHours) : 40,
    email,
  });
  broadcastEditingProjectSync();
  res.status(201).json({ crew, state: editingProjectStore.getState() });
});

app.patch('/api/editing-project/crew/:crewId', (req: Request, res: Response) => {
  const { crew, overloadNotif } = editingProjectStore.updateCrewMember(
    req.params.crewId,
    req.body || {}
  );
  if (!crew) {
    res.status(404).json({ error: 'Anggota kru tidak ditemukan' });
    return;
  }
  broadcastEditingProjectSync(overloadNotif ? [overloadNotif] : []);
  res.json({ crew, overloadNotif, state: editingProjectStore.getState() });
});

app.delete('/api/editing-project/crew/:crewId', (req: Request, res: Response) => {
  const result = editingProjectStore.deleteCrewMember(req.params.crewId);
  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Gagal menghapus crew' });
    return;
  }
  broadcastEditingProjectSync();
  res.json({ ok: true, state: editingProjectStore.getState() });
});

app.patch('/api/editing-project/dashboard-config/:crewId', (req: Request, res: Response) => {
  const config = editingProjectStore.updateDashboardConfig(req.params.crewId, req.body);
  broadcastEditingProjectSync();
  res.json({ config, state: editingProjectStore.getState() });
});

app.patch('/api/editing-project/notifications/:id/read', (req: Request, res: Response) => {
  editingProjectStore.markNotificationRead(req.params.id);
  broadcastEditingProjectSync();
  res.json({ ok: true, state: editingProjectStore.getState() });
});

app.post('/api/editing-project/notifications/read-all', (_req: Request, res: Response) => {
  editingProjectStore.markAllNotificationsRead();
  broadcastEditingProjectSync();
  res.json({ ok: true, state: editingProjectStore.getState() });
});

app.post('/api/editing-project/notifications/push', (req: Request, res: Response) => {
  const notif = editingProjectStore.pushNotification(req.body);
  broadcastEditingProjectSync([notif]);
  res.status(201).json({ notification: notif, state: editingProjectStore.getState() });
});

app.patch('/api/editing-project/reports/settings', (req: Request, res: Response) => {
  const settings = editingProjectStore.updateAutoReportSettings(req.body);
  broadcastEditingProjectSync();
  res.json({ settings, state: editingProjectStore.getState() });
});

app.post('/api/editing-project/reports/generate', (req: Request, res: Response) => {
  const { monthKey, autoGenerated } = (req.body || {}) as {
    monthKey?: string;
    autoGenerated?: boolean;
  };
  const { report, notification } = editingProjectStore.generateMonthlyReport(
    monthKey || '2026-11',
    Boolean(autoGenerated)
  );
  broadcastEditingProjectSync([notification]);
  res.status(201).json({ report, notification, state: editingProjectStore.getState() });
});

// Healthcheck endpoint for Cloud Run readiness
app.get('/healthz', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

// Vite Middleware for Fullstack Dev / Static Dist Serving for Production
async function startServer() {
  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const shouldServeStatic =
    process.env.NODE_ENV === 'production' || fs.existsSync(distIndex);

  if (!shouldServeStatic) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(distIndex)) {
        res.sendFile(distIndex);
      } else {
        res.status(200).send('OK');
      }
    });
  }

  const httpServer = http.createServer(app);

  wss.on('connection', (ws) => {
    ws.on('message', (data) => {
      liveQuizRooms.handleMessage(ws, data.toString());
    });
    ws.on('close', () => {
      liveQuizRooms.handleDisconnect(ws);
    });
  });

  editingProjectWss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'workspace:sync', data: editingProjectStore.getState() }));
  });

  httpServer.on('upgrade', (request, socket, head) => {
    const requestUrl = request.url || '';
    const pathname = requestUrl.split('?')[0];
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (pathname === '/ws/editing-project') {
      editingProjectWss.handleUpgrade(request, socket, head, (ws) => {
        editingProjectWss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  // Background enforcement: auto-stop Editing project timers at 16:30
  setInterval(() => {
    const autoNotifications = editingProjectStore.enforceAutoStopTimers();
    if (autoNotifications.length > 0) {
      broadcastEditingProjectSync(autoNotifications);
    }
  }, 15_000);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
